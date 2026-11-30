import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  Complaint,
  VALID_STATUS_TRANSITIONS,
} from '../models/Complaint.js';
import { getNextComplaintId } from '../models/Counter.js';
import { Department } from '../models/Department.js';
import { Staff } from '../models/Staff.js';
import { recordAuditLog } from './auditService.js';
import { createNotification } from './notificationService.js';

function haversineMeters([lng1, lat1], [lng2, lat2]) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export async function detectPotentialDuplicates({ category, coordinates, isDemo = false }) {
  if (!coordinates || coordinates.length !== 2) return [];

  const nearby = await Complaint.find({
    category,
    isDemo,
    status: { $nin: ['Rejected', 'Duplicate', 'Closed'] },
    location: {
      $near: {
        $geometry: { type: 'Point', coordinates },
        $maxDistance: env.workflow.duplicateRadiusMeters,
      },
    },
  })
    .select('_id complaintId location')
    .limit(5);

  return nearby.map((doc) => ({
    complaint: doc._id,
    complaintId: doc.complaintId,
    distanceMeters: doc.location?.coordinates
      ? haversineMeters(coordinates, doc.location.coordinates)
      : 0,
    flaggedAt: new Date(),
  }));
}

export async function createComplaint({ user, data, ipAddress = '' }) {
  const complaintId = await getNextComplaintId();
  const isDemo = Boolean(user.isDemo);

  const defaultDept = await Department.findOne({
    supportedCategories: data.category,
    isActive: true,
  }).sort({ isDemo: 1 });

  const potentialDuplicates = data.coordinates
    ? await detectPotentialDuplicates({
        category: data.category,
        coordinates: data.coordinates,
        isDemo,
      })
    : [];

  const complaintDoc = {
    complaintId,
    category: data.category,
    issueType: data.issueType,
    title: data.title,
    description: data.description,
    language: data.language || user.preferredLanguage || 'en-IN',
    reportedBy: user._id,
    addressText: data.addressText,
    ward: data.ward || '',
    photoUrls: data.photoUrls || [],
    status: 'Submitted',
    priority: data.priority || (data.issueType === 'OPEN_MANHOLE' ? 'Critical' : 'Medium'),
    department: defaultDept?._id || null,
    facilityRef: data.facilityRef || null,
    potentialDuplicates,
    aiSummary: data.aiSummary
      ? {
          ...data.aiSummary,
          extractedAt: new Date(),
        }
      : { provider: 'manual', summaryText: '' },
    voiceMetadata: data.voiceMetadata
      ? {
          ...data.voiceMetadata,
          confirmedAt: new Date(),
        }
      : { inputMode: 'manual', confirmedByUser: true, confirmedAt: new Date() },
    statusHistory: [
      {
        status: 'Submitted',
        changedBy: user._id,
        changedByRole: user.role,
        note: 'Complaint submitted by citizen',
        timestamp: new Date(),
      },
    ],
    isDemo,
  };

  if (data.coordinates && data.coordinates.length === 2) {
    complaintDoc.location = {
      type: 'Point',
      coordinates: data.coordinates,
    };
  }

  const complaint = await Complaint.create(complaintDoc);

  await recordAuditLog({
    actor: user,
    action: 'COMPLAINT_CREATED',
    targetType: 'Complaint',
    targetId: complaint.complaintId,
    newState: {
      status: complaint.status,
      category: complaint.category,
      issueType: complaint.issueType,
      isDemo: complaint.isDemo,
    },
    ipAddress,
  });

  return complaint.populate([
    { path: 'department', select: 'code name helplineNumber' },
    { path: 'assignee', select: 'employeeId name roleTitle' },
  ]);
}

export async function updateComplaintByAdmin({
  complaint,
  updates,
  actor,
  ipAddress = '',
}) {
  const previousState = {
    status: complaint.status,
    priority: complaint.priority,
    duplicateOf: complaint.duplicateOf,
  };

  let statusChanged = false;

  if (updates.status && updates.status !== complaint.status) {
    const allowed = VALID_STATUS_TRANSITIONS[complaint.status] || [];
    if (!allowed.includes(updates.status)) {
      throw new AppError(
        400,
        'INVALID_STATUS_TRANSITION',
        `Cannot transition complaint from "${complaint.status}" to "${updates.status}". Allowed transitions: ${allowed.join(', ') || 'none'}`
      );
    }

    if (updates.status === 'Rejected' && (!updates.rejectionReason || updates.rejectionReason.trim().length < 5)) {
      throw new AppError(
        400,
        'REJECTION_REASON_REQUIRED',
        'A clear rejection reason (at least 5 characters) is required when rejecting a complaint'
      );
    }

    if (updates.status === 'Duplicate') {
      if (!updates.duplicateOfId) {
        throw new AppError(
          400,
          'DUPLICATE_TARGET_REQUIRED',
          'Please specify the original complaint ID when marking a complaint as Duplicate'
        );
      }
      const primary = await Complaint.findOne({
        $or: [
          { complaintId: updates.duplicateOfId },
          ...(updates.duplicateOfId.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: updates.duplicateOfId }] : []),
        ],
      });
      if (!primary || primary._id.equals(complaint._id)) {
        throw new AppError(400, 'INVALID_DUPLICATE_TARGET', 'Original complaint reference is invalid');
      }
      complaint.duplicateOf = primary._id;
    }

    if (updates.rejectionReason) {
      complaint.rejectionReason = updates.rejectionReason;
    }

    complaint.status = updates.status;
    statusChanged = true;

    complaint.statusHistory.push({
      status: updates.status,
      changedBy: actor._id,
      changedByRole: actor.role,
      note:
        updates.note ||
        (updates.status === 'Rejected'
          ? `Rejected: ${updates.rejectionReason}`
          : updates.resolutionNotes || `Status updated to ${updates.status}`),
      timestamp: new Date(),
    });
  }

  if (updates.priority) {
    complaint.priority = updates.priority;
  }
  if (updates.resolutionNotes !== undefined) {
    complaint.resolutionNotes = updates.resolutionNotes;
  }
  if (updates.resolutionEvidenceUrls) {
    complaint.resolutionEvidenceUrls = updates.resolutionEvidenceUrls;
  }

  await complaint.save();

  await recordAuditLog({
    actor,
    action: updates.status === 'Duplicate' ? 'DUPLICATE_FLAGGED' : 'STATUS_UPDATED',
    targetType: 'Complaint',
    targetId: complaint.complaintId,
    previousState,
    newState: {
      status: complaint.status,
      priority: complaint.priority,
      duplicateOf: complaint.duplicateOf,
      resolutionNotes: complaint.resolutionNotes,
    },
    reason: updates.note || updates.rejectionReason || '',
    ipAddress,
  });

  if (statusChanged) {
    await createNotification({
      recipient: complaint.reportedBy,
      complaint: complaint._id,
      complaintId: complaint.complaintId,
      title: `Complaint ${complaint.complaintId} is now ${complaint.status}`,
      message:
        updates.note ||
        updates.rejectionReason ||
        updates.resolutionNotes ||
        `Your complaint status has been updated to ${complaint.status}.`,
      type: 'STATUS_CHANGE',
      isDemo: complaint.isDemo,
    });
  }

  return complaint.populate([
    { path: 'department', select: 'code name helplineNumber' },
    { path: 'assignee', select: 'employeeId name roleTitle assignedZone' },
    { path: 'duplicateOf', select: 'complaintId title status' },
  ]);
}

export async function assignComplaintByAdmin({
  complaint,
  departmentId,
  staffId,
  priority,
  note = '',
  actor,
  ipAddress = '',
}) {
  const department = await Department.findById(departmentId);
  if (!department) {
    throw new AppError(404, 'DEPARTMENT_NOT_FOUND', 'Selected department not found');
  }

  let staff = null;
  if (staffId) {
    staff = await Staff.findById(staffId);
    if (!staff) {
      throw new AppError(404, 'STAFF_NOT_FOUND', 'Selected staff member not found');
    }
    if (!staff.department.equals(department._id)) {
      throw new AppError(
        400,
        'STAFF_DEPARTMENT_MISMATCH',
        'Selected staff member does not belong to the chosen department'
      );
    }
  }

  const previousState = {
    department: complaint.department,
    assignee: complaint.assignee,
    status: complaint.status,
    priority: complaint.priority,
  };

  complaint.department = department._id;
  complaint.assignee = staff ? staff._id : null;
  if (priority) {
    complaint.priority = priority;
  }

  const shouldMoveToAssigned = ['Submitted', 'Under Review', 'Reopened'].includes(complaint.status);
  if (shouldMoveToAssigned) {
    complaint.status = 'Assigned';
    complaint.statusHistory.push({
      status: 'Assigned',
      changedBy: actor._id,
      changedByRole: actor.role,
      note:
        note ||
        `Assigned to ${department.name}${staff ? ` (${staff.name})` : ''}`,
      timestamp: new Date(),
    });
  } else {
    complaint.statusHistory.push({
      status: complaint.status,
      changedBy: actor._id,
      changedByRole: actor.role,
      note:
        note ||
        `Reassigned to ${department.name}${staff ? ` (${staff.name})` : ''}`,
      timestamp: new Date(),
    });
  }

  await complaint.save();

  await recordAuditLog({
    actor,
    action: 'COMPLAINT_ASSIGNED',
    targetType: 'Complaint',
    targetId: complaint.complaintId,
    previousState,
    newState: {
      department: department.code,
      assignee: staff ? staff.employeeId : null,
      status: complaint.status,
      priority: complaint.priority,
    },
    reason: note,
    ipAddress,
  });

  await createNotification({
    recipient: complaint.reportedBy,
    complaint: complaint._id,
    complaintId: complaint.complaintId,
    title: `Complaint ${complaint.complaintId} assigned to ${department.name}`,
    message: staff
      ? `Assigned to ${staff.name} (${staff.roleTitle}) in ${department.name}.`
      : `Assigned to ${department.name} for field review.`,
    type: 'ASSIGNMENT',
    isDemo: complaint.isDemo,
  });

  return complaint.populate([
    { path: 'department', select: 'code name helplineNumber' },
    { path: 'assignee', select: 'employeeId name roleTitle assignedZone' },
  ]);
}

export async function reopenComplaintByCitizen({ complaint, user, reason, ipAddress = '' }) {
  if (!complaint.reportedBy.equals(user._id)) {
    throw new AppError(403, 'FORBIDDEN', 'You can only reopen complaints that you submitted');
  }

  if (!['Resolved', 'Closed', 'Rejected'].includes(complaint.status)) {
    throw new AppError(
      400,
      'REOPEN_NOT_ALLOWED',
      `Only Resolved, Closed, or Rejected complaints can be reopened (current status: ${complaint.status})`
    );
  }

  if (complaint.reopenCount >= env.workflow.maxReopenCount) {
    throw new AppError(
      400,
      'REOPEN_LIMIT_REACHED',
      `Maximum reopen limit (${env.workflow.maxReopenCount}) reached for this complaint`
    );
  }

  const ageDays = (Date.now() - new Date(complaint.updatedAt).getTime()) / (1000 * 60 * 60 * 24);
  if (ageDays > env.workflow.reopenWindowDays) {
    throw new AppError(
      400,
      'REOPEN_WINDOW_EXPIRED',
      `Complaints can only be reopened within ${env.workflow.reopenWindowDays} days of resolution`
    );
  }

  const previousStatus = complaint.status;
  complaint.status = 'Reopened';
  complaint.reopenCount += 1;
  complaint.reopenHistory.push({
    reason,
    reopenedAt: new Date(),
    reopenedBy: user._id,
  });
  complaint.statusHistory.push({
    status: 'Reopened',
    changedBy: user._id,
    changedByRole: user.role,
    note: `Reopened by citizen: ${reason}`,
    timestamp: new Date(),
  });

  await complaint.save();

  await recordAuditLog({
    actor: user,
    action: 'COMPLAINT_REOPENED',
    targetType: 'Complaint',
    targetId: complaint.complaintId,
    previousState: { status: previousStatus },
    newState: { status: 'Reopened', reopenCount: complaint.reopenCount },
    reason,
    ipAddress,
  });

  return complaint.populate([
    { path: 'department', select: 'code name helplineNumber' },
    { path: 'assignee', select: 'employeeId name roleTitle' },
  ]);
}
