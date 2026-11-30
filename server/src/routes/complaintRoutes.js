import { Router } from 'express';
import {
  getComplaintById,
  getMyComplaints,
  getNearbyPublicComplaints,
  reopenComplaint,
  submitComplaint,
} from '../controllers/complaintController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createComplaintSchema,
  nearbyComplaintsQuerySchema,
  reopenComplaintSchema,
} from '../validators/complaintValidator.js';

const router = Router();

router.get('/nearby', validate(nearbyComplaintsQuerySchema, 'query'), getNearbyPublicComplaints);
router.post('/', authenticate, validate(createComplaintSchema), submitComplaint);
router.get('/my', authenticate, getMyComplaints);
router.get('/:id', authenticate, getComplaintById);
router.post('/:id/reopen', authenticate, validate(reopenComplaintSchema), reopenComplaint);

export default router;
