import { Router } from 'express';
import {
  createDepartment,
  createFacility,
  createTransportRoute,
  createWaterSchedule,
  deleteDepartment,
  deleteFacility,
  deleteTransportRoute,
  deleteWaterSchedule,
  listDepartments,
  listFacilities,
  listTransportRoutes,
  listTransportStops,
  listWaterSchedules,
  updateDepartment,
  updateFacility,
} from '../controllers/serviceController.js';
import {
  getUploadCapabilities,
  listMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  uploadComplaintImage,
} from '../controllers/notificationAndUploadController.js';
import { ADMIN_ROLES, authenticate, requireRole } from '../middleware/auth.js';
import { imageUploadMiddleware } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  departmentSchema,
  facilitySchema,
  transportRouteSchema,
  waterScheduleSchema,
} from '../validators/adminValidator.js';

export const departmentRouter = Router();
departmentRouter.get('/', listDepartments);
departmentRouter.post(
  '/',
  authenticate,
  requireRole('super_admin'),
  validate(departmentSchema),
  createDepartment
);
departmentRouter.patch(
  '/:id',
  authenticate,
  requireRole('super_admin', 'dept_admin'),
  updateDepartment
);
departmentRouter.delete(
  '/:id',
  authenticate,
  requireRole('super_admin'),
  deleteDepartment
);

export const facilityRouter = Router();
facilityRouter.get('/', listFacilities);
facilityRouter.post(
  '/',
  authenticate,
  requireRole(ADMIN_ROLES),
  validate(facilitySchema),
  createFacility
);
facilityRouter.patch(
  '/:id',
  authenticate,
  requireRole(ADMIN_ROLES),
  updateFacility
);
facilityRouter.delete(
  '/:id',
  authenticate,
  requireRole('super_admin', 'dept_admin'),
  deleteFacility
);

export const transportRouter = Router();
transportRouter.get('/routes', listTransportRoutes);
transportRouter.get('/stops', listTransportStops);
transportRouter.post(
  '/routes',
  authenticate,
  requireRole(ADMIN_ROLES),
  validate(transportRouteSchema),
  createTransportRoute
);
transportRouter.delete(
  '/routes/:id',
  authenticate,
  requireRole('super_admin', 'dept_admin'),
  deleteTransportRoute
);

export const waterRouter = Router();
waterRouter.get('/schedules', listWaterSchedules);
waterRouter.post(
  '/schedules',
  authenticate,
  requireRole(ADMIN_ROLES),
  validate(waterScheduleSchema),
  createWaterSchedule
);
waterRouter.delete(
  '/schedules/:id',
  authenticate,
  requireRole('super_admin', 'dept_admin'),
  deleteWaterSchedule
);

export const notificationRouter = Router();
notificationRouter.use(authenticate);
notificationRouter.get('/', listMyNotifications);
notificationRouter.patch('/read-all', markAllNotificationsRead);
notificationRouter.patch('/:id/read', markNotificationRead);

export const uploadRouter = Router();
uploadRouter.get('/capabilities', getUploadCapabilities);
uploadRouter.post(
  '/',
  authenticate,
  imageUploadMiddleware.single('image'),
  uploadComplaintImage
);
