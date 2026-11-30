import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    actorName: {
      type: String,
      required: true,
    },
    actorRole: {
      type: String,
      required: true,
    },
    action: {
      type: String,
      required: true,
      index: true,
    },
    targetType: {
      type: String,
      required: true,
      index: true,
    },
    targetId: {
      type: String,
      required: true,
      index: true,
    },
    previousState: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    newState: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    reason: {
      type: String,
      default: '',
    },
    ipAddress: {
      type: String,
      default: '',
    },
    createdAt: {
      type: Date,
      default: Date.now,
      immutable: true,
      index: true,
    },
  },
  { versionKey: false }
);

const rejectImmutableMutation = function rejectImmutableMutation(next) {
  next(new Error('AuditLog records are immutable and cannot be modified or deleted'));
};

auditLogSchema.pre('updateOne', rejectImmutableMutation);
auditLogSchema.pre('updateMany', rejectImmutableMutation);
auditLogSchema.pre('findOneAndUpdate', rejectImmutableMutation);
auditLogSchema.pre('deleteOne', rejectImmutableMutation);
auditLogSchema.pre('deleteMany', rejectImmutableMutation);
auditLogSchema.pre('findOneAndDelete', rejectImmutableMutation);

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
