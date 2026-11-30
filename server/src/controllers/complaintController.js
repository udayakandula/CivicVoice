import { ADMIN_ROLES } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { Complaint } from '../models/Complaint.js';
import {
  createComplaint,
  reopenComplaintByCitizen,
} from '../services/complaintService.js';

function sanitizePublicComplaint(doc) {
  const coords = doc.location?.coordinates || null;
  return {
    id: doc._id.toString(),
    complaintId: doc.complaintId,
    category: doc.category,
    issueType: doc.issueType,
    title: doc.title,
    status: doc.status,
    priority: doc.priority,
    addressText: doc.addressText,
    ward: doc.ward || '',
    coordinates: coords,
    isDemo: Boolean(doc.isDemo),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function serializeAuthorizedComplaint(doc) {
  return {
    id: doc._id.toString(),
    complaintId: doc.complaintId,
    category: doc.category,
    issueType: doc.issueType,
    title: doc.title,
    description: doc.description,
    language: doc.language,
    reportedBy: doc.reportedBy?._id
      ? {
          id: doc.reportedBy._id.toString(),
          name: doc.reportedBy.name,
        }
      : doc.reportedBy?.toString?.() || null,
    addressText: doc.addressText,
    ward: doc.ward || '',
    coordinates: doc.location?.coordinates || null,
    photoUrls: doc.photoUrls || [],
    status: doc.status,
    priority: doc.priority,
    department: doc.department || null,
    assignee: doc.assignee || null,
    facilityRef: doc.facilityRef || null,
    aiSummary: doc.aiSummary || null,
    voiceMetadata: doc.voiceMetadata || null,
    potentialDuplicates: doc.potentialDuplicates || [],
    duplicateOf: doc.duplicateOf || null,
    rejectionReason: doc.rejectionReason || '',
    resolutionNotes: doc.resolutionNotes || '',
    resolutionEvidenceUrls: doc.resolutionEvidenceUrls || [],
    reopenCount: doc.reopenCount || 0,
    reopenHistory: doc.reopenHistory || [],
    statusHistory: doc.statusHistory || [],
    isDemo: Boolean(doc.isDemo),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export { sanitizePublicComplaint, serializeAuthorizedComplaint };

export async function submitComplaint(req, res, next) {
  try {
    const complaint = await createComplaint({
      user: req.user,
      data: req.body,
      ipAddress: req.ip,
    });

    return res.status(201).json({
      success: true,
      data: {
        complaint: serializeAuthorizedComplaint(complaint),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getMyComplaints(req, res, next) {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
    const filter = { reportedBy: req.user._id };

    if (req.query.status) filter.status = req.query.status;
    if (req.query.category) filter.category = req.query.category;
    if (req.query.search) {
      const q = req.query.search.trim();
      filter.$or = [
        { complaintId: { $regex: q, $options: 'i' } },
        { title: { $regex: q, $options: 'i' } },
        { addressText: { $regex: q, $options: 'i' } },
      ];
    }

    const [items, total] = await Promise.all([
      Complaint.find(filter)
        .populate('department', 'code name helplineNumber')
        .populate('assignee', 'employeeId name roleTitle')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Complaint.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      data: {
        complaints: items.map(serializeAuthorizedComplaint),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit) || 1,
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getNearbyPublicComplaints(req, res, next) {
  try {
    const { lat, lng, radiusMeters, category, includeDemo } = req.query;
    const filter = {
      status: { $nin: ['Rejected', 'Duplicate'] },
    };

    if (!includeDemo) {
      filter.isDemo = false;
    }
    if (category) {
      filter.category = category;
    }

    if (typeof lat === 'number' && typeof lng === 'number') {
      filter.location = {
        $near: {
          $geometry: { type: 'Point', coordinates: [lng, lat] },
          $maxDistance: radiusMeters || 5000,
        },
      };
    } else {
      filter['location.coordinates.0'] = { $exists: true };
    }

    const items = await Complaint.find(filter)
      .select('complaintId category issueType title status priority addressText ward location isDemo createdAt updatedAt')
      .sort({ createdAt: -1 })
      .limit(50);

    return res.json({
      success: true,
      data: {
        complaints: items.map(sanitizePublicComplaint),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getComplaintById(req, res, next) {
  try {
    const param = req.params.id.trim();
    const query = param.match(/^[0-9a-fA-F]{24}$/)
      ? { $or: [{ _id: param }, { complaintId: param.toUpperCase() }] }
      : { complaintId: param.toUpperCase() };

    const complaint = await Complaint.findOne(query)
      .populate('department', 'code name helplineNumber')
      .populate('assignee', 'employeeId name roleTitle assignedZone')
      .populate('duplicateOf', 'complaintId title status')
      .populate('reportedBy', 'name');

    if (!complaint) {
      return next(new AppError(404, 'COMPLAINT_NOT_FOUND', `Complaint ${param} was not found`));
    }

    const isOwner = complaint.reportedBy?._id?.equals(req.user._id);
    const isAdmin = ADMIN_ROLES.includes(req.user.role);

    if (!isOwner && !isAdmin) {
      return next(
        new AppError(403, 'FORBIDDEN', 'You do not have permission to view this complaint')
      );
    }

    return res.json({
      success: true,
      data: {
        complaint: serializeAuthorizedComplaint(complaint),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function reopenComplaint(req, res, next) {
  try {
    const param = req.params.id.trim();
    const query = param.match(/^[0-9a-fA-F]{24}$/)
      ? { $or: [{ _id: param }, { complaintId: param.toUpperCase() }] }
      : { complaintId: param.toUpperCase() };

    const complaint = await Complaint.findOne(query);
    if (!complaint) {
      return next(new AppError(404, 'COMPLAINT_NOT_FOUND', `Complaint ${param} was not found`));
    }

    const updated = await reopenComplaintByCitizen({
      complaint,
      user: req.user,
      reason: req.body.reason,
      ipAddress: req.ip,
    });

    return res.json({
      success: true,
      data: {
        complaint: serializeAuthorizedComplaint(updated),
      },
    });
  } catch (err) {
    return next(err);
  }
}
