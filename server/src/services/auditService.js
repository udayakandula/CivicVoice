import { AuditLog } from '../models/AuditLog.js';

export async function recordAuditLog({
  actor,
  action,
  targetType,
  targetId,
  previousState = null,
  newState = null,
  reason = '',
  ipAddress = '',
}) {
  return AuditLog.create({
    actor: actor._id,
    actorName: actor.name,
    actorRole: actor.role,
    action,
    targetType,
    targetId: String(targetId),
    previousState,
    newState,
    reason,
    ipAddress,
  });
}
