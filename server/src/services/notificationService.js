import { Notification } from '../models/Notification.js';

export async function createNotification({
  recipient,
  complaint = null,
  complaintId = '',
  title,
  message,
  type = 'STATUS_CHANGE',
  isDemo = false,
}) {
  return Notification.create({
    recipient,
    complaint,
    complaintId,
    title,
    message,
    type,
    isDemo,
  });
}
