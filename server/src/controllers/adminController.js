import { AppError } from '../middleware/errorHandler.js';
import { AuditLog } from '../models/AuditLog.js';
import { Complaint } from '../models/Complaint.js';
import { Department } from '../models/Department.js';
import { Staff } from '../models/Staff.js';
import { getComplaintAnalytics } from '../services/analyticsService.js';
import { recordAuditLog } from '../services/auditService.js';
import {
  assignComplaintByAdmin,
  updateComplaintByAdmin,
} from '../services/complaintService.js';
import { serializeAuthorizedComplaint } from './complaintController.js';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';

export async function listAdminComplaints(req, res, next) {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
    const filter = {};

    if (req.query.includeDemo === 'false') {
      filter.isDemo = false;
    } else if (req.query.demoOnly === 'true') {
      filter.isDemo = true;
    }

    if (req.query.status) filter.status = req.query.status;
    if (req.query.category) filter.category = req.query.category;
    if (req.query.priority) filter.priority = req.query.priority;
    if (req.query.department) filter.department = req.query.department;

    if (req.query.fromDate || req.query.toDate) {
      filter.createdAt = {};
      if (req.query.fromDate) {
        const from = new Date(req.query.fromDate);
        if (!Number.isNaN(from.getTime())) filter.createdAt.$gte = from;
      }
      if (req.query.toDate) {
        const to = new Date(req.query.toDate);
        if (!Number.isNaN(to.getTime())) {
          to.setHours(23, 59, 59, 999);
          filter.createdAt.$lte = to;
        }
      }
    }

    if (req.query.search) {
      const q = req.query.search.trim();
      filter.$or = [
        { complaintId: { $regex: q, $options: 'i' } },
        { title: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
        { addressText: { $regex: q, $options: 'i' } },
        { ward: { $regex: q, $options: 'i' } },
      ];
    }

    // Scope dept_admin to their assigned department if set
    if (req.user.role === 'dept_admin' && req.user.department) {
      filter.department = req.user.department;
    }

    const [items, total] = await Promise.all([
      Complaint.find(filter)
        .populate('department', 'code name helplineNumber')
        .populate('assignee', 'employeeId name roleTitle assignedZone')
        .populate('reportedBy', 'name ward locality')
        .populate('duplicateOf', 'complaintId title status')
        .sort({ isDemo: 1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Complaint.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      data: {
        complaints: items.map((doc) => ({
          ...serializeAuthorizedComplaint(doc),
          reporterRegion: doc.reportedBy?.ward || doc.reportedBy?.locality || doc.ward || '',
        })),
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

export async function updateAdminComplaint(req, res, next) {
  try {
    const param = req.params.id.trim();
    const query = param.match(/^[0-9a-fA-F]{24}$/)
      ? { $or: [{ _id: param }, { complaintId: param.toUpperCase() }] }
      : { complaintId: param.toUpperCase() };

    const complaint = await Complaint.findOne(query);
    if (!complaint) {
      return next(new AppError(404, 'COMPLAINT_NOT_FOUND', `Complaint ${param} not found`));
    }

    const updated = await updateComplaintByAdmin({
      complaint,
      updates: req.body,
      actor: req.user,
      ipAddress: req.ip,
    });

    return res.json({
      success: true,
      data: { complaint: serializeAuthorizedComplaint(updated) },
    });
  } catch (err) {
    return next(err);
  }
}

export async function assignAdminComplaint(req, res, next) {
  try {
    const param = req.params.id.trim();
    const query = param.match(/^[0-9a-fA-F]{24}$/)
      ? { $or: [{ _id: param }, { complaintId: param.toUpperCase() }] }
      : { complaintId: param.toUpperCase() };

    const complaint = await Complaint.findOne(query);
    if (!complaint) {
      return next(new AppError(404, 'COMPLAINT_NOT_FOUND', `Complaint ${param} not found`));
    }

    const updated = await assignComplaintByAdmin({
      complaint,
      departmentId: req.body.departmentId,
      staffId: req.body.staffId || null,
      priority: req.body.priority,
      note: req.body.note,
      actor: req.user,
      ipAddress: req.ip,
    });

    return res.json({
      success: true,
      data: { complaint: serializeAuthorizedComplaint(updated) },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getAnalytics(req, res, next) {
  try {
    const includeDemo = req.query.includeDemo !== 'false';
    const departmentId =
      req.user.role === 'dept_admin' && req.user.department
        ? req.user.department
        : req.query.department || null;

    const analytics = await getComplaintAnalytics({ includeDemo, departmentId });
    return res.json({
      success: true,
      data: { analytics },
    });
  } catch (err) {
    return next(err);
  }
}

export async function listAuditLogs(req, res, next) {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 30));
    const filter = {};
    if (req.query.targetId) filter.targetId = req.query.targetId;
    if (req.query.action) filter.action = req.query.action;

    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      AuditLog.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      data: {
        logs,
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function listStaff(req, res, next) {
  try {
    const filter = {};
    if (req.query.department) filter.department = req.query.department;
    const staff = await Staff.find(filter)
      .populate('department', 'code name')
      .sort({ isDemo: 1, name: 1 });

    return res.json({
      success: true,
      data: { staff },
    });
  } catch (err) {
    return next(err);
  }
}

export async function createStaff(req, res, next) {
  try {
    const dept = await Department.findById(req.body.department);
    if (!dept) {
      return next(new AppError(404, 'DEPARTMENT_NOT_FOUND', 'Selected department not found'));
    }

    let linkedUser = null;
    if (req.body.createUserAccount) {
      if (!req.body.password) {
        return next(new AppError(400, 'PASSWORD_REQUIRED', 'Password is required when creating a portal account'));
      }
      const existingUser = await User.findOne({ email: req.body.email.toLowerCase() });
      if (existingUser) {
        return next(new AppError(409, 'EMAIL_IN_USE', 'A user account with this email already exists'));
      }
      const passwordHash = await bcrypt.hash(req.body.password, 10);
      linkedUser = await User.create({
        name: req.body.name,
        email: req.body.email.toLowerCase(),
        phone: req.body.phone || '',
        passwordHash,
        role: req.body.accountRole || 'staff',
        department: dept._id,
        isDemo: false,
      });
    }

    const staff = await Staff.create({
      user: linkedUser?._id || null,
      employeeId: req.body.employeeId,
      name: req.body.name,
      email: req.body.email.toLowerCase(),
      phone: req.body.phone || '',
      department: dept._id,
      roleTitle: req.body.roleTitle,
      assignedZone: req.body.assignedZone || '',
      isActive: req.body.isActive !== false,
      isDemo: false,
    });

    await recordAuditLog({
      actor: req.user,
      action: 'STAFF_CREATED',
      targetType: 'Staff',
      targetId: staff.employeeId,
      newState: { name: staff.name, department: dept.code, roleTitle: staff.roleTitle },
      ipAddress: req.ip,
    });

    const populated = await staff.populate('department', 'code name');
    return res.status(201).json({
      success: true,
      data: { staff: populated },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateStaff(req, res, next) {
  try {
    const staff = await Staff.findById(req.params.id);
    if (!staff) {
      return next(new AppError(404, 'STAFF_NOT_FOUND', 'Staff member not found'));
    }

    const previousState = {
      department: staff.department,
      roleTitle: staff.roleTitle,
      isActive: staff.isActive,
    };

    const allowed = ['name', 'email', 'phone', 'department', 'roleTitle', 'assignedZone', 'isActive'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) staff[key] = req.body[key];
    }
    await staff.save();

    await recordAuditLog({
      actor: req.user,
      action: 'STAFF_UPDATED',
      targetType: 'Staff',
      targetId: staff.employeeId,
      previousState,
      newState: {
        department: staff.department,
        roleTitle: staff.roleTitle,
        isActive: staff.isActive,
      },
      ipAddress: req.ip,
    });

    const populated = await staff.populate('department', 'code name');
    return res.json({
      success: true,
      data: { staff: populated },
    });
  } catch (err) {
    return next(err);
  }
}
