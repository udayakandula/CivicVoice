import { AppError } from '../middleware/errorHandler.js';
import { Notification } from '../models/Notification.js';
import { getStorageStatus, storeValidatedImage } from '../services/storage/storageService.js';

export async function listMyNotifications(req, res, next) {
  try {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ recipient: req.user._id })
        .sort({ createdAt: -1 })
        .limit(40),
      Notification.countDocuments({ recipient: req.user._id, read: false }),
    ]);

    return res.json({
      success: true,
      data: { notifications, unreadCount },
    });
  } catch (err) {
    return next(err);
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    const notification = await Notification.findOne({
      _id: req.params.id,
      recipient: req.user._id,
    });

    if (!notification) {
      return next(new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Notification not found'));
    }

    if (!notification.read) {
      notification.read = true;
      notification.readAt = new Date();
      await notification.save();
    }

    return res.json({
      success: true,
      data: { notification },
    });
  } catch (err) {
    return next(err);
  }
}

export async function markAllNotificationsRead(req, res, next) {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, read: false },
      { $set: { read: true, readAt: new Date() } }
    );
    return res.json({
      success: true,
      data: { message: 'All notifications marked as read' },
    });
  } catch (err) {
    return next(err);
  }
}

export async function uploadComplaintImage(req, res, next) {
  try {
    if (!req.file) {
      return next(new AppError(400, 'MISSING_FILE', 'Please attach an image file'));
    }
    const stored = await storeValidatedImage(req.file);
    return res.status(201).json({
      success: true,
      data: stored,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getUploadCapabilities(_req, res) {
  return res.json({
    success: true,
    data: getStorageStatus(),
  });
}
