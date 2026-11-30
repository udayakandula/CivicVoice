import { Router } from 'express';
import {
  assignAdminComplaint,
  createStaff,
  getAnalytics,
  listAdminComplaints,
  listAuditLogs,
  listStaff,
  updateAdminComplaint,
  updateStaff,
} from '../controllers/adminController.js';
import { ADMIN_ROLES, authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  adminUpdateComplaintSchema,
  assignComplaintSchema,
  staffSchema,
} from '../validators/adminValidator.js';

const router = Router();

router.use(authenticate, requireRole(ADMIN_ROLES));

router.get('/complaints', listAdminComplaints);
router.patch('/complaints/:id', validate(adminUpdateComplaintSchema), updateAdminComplaint);
router.patch('/complaints/:id/assign', validate(assignComplaintSchema), assignAdminComplaint);
router.get('/analytics', getAnalytics);
router.get('/audit-logs', listAuditLogs);
router.get('/staff', listStaff);
router.post('/staff', requireRole('super_admin', 'dept_admin'), validate(staffSchema), createStaff);
router.patch('/staff/:id', requireRole('super_admin', 'dept_admin'), updateStaff);

export default router;
