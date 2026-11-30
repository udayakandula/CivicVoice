import mongoose from 'mongoose';
import { SERVICE_CATEGORIES } from './Department.js';
import { SUPPORTED_LANGUAGES } from './User.js';

export const COMPLAINT_STATUSES = [
  'Submitted',
  'Under Review',
  'Assigned',
  'In Progress',
  'Resolved',
  'Closed',
  'Rejected',
  'Duplicate',
  'Reopened',
];

export const COMPLAINT_ISSUE_TYPES = [
  'ROAD_POTHOLE',
  'ROAD_DAMAGE',
  'OPEN_MANHOLE',
  'WATER_LEAKAGE',
  'WATER_SHORTAGE',
  'TANKER_REQUEST',
  'GARBAGE_COLLECTION',
  'OVERFLOWING_BIN',
  'PUBLIC_CLEANLINESS',
  'STREETLIGHT_FAILURE',
  'DARK_AREA',
  'FACILITY_DAMAGE',
  'TRANSPORT_ISSUE',
  'OTHER',
];

export const COMPLAINT_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export const VALID_STATUS_TRANSITIONS = {
  Submitted: ['Under Review', 'Assigned', 'Rejected', 'Duplicate'],
  'Under Review': ['Assigned', 'In Progress', 'Rejected', 'Duplicate'],
  Assigned: ['In Progress', 'Under Review', 'Resolved', 'Rejected', 'Duplicate'],
  'In Progress': ['Resolved', 'Assigned', 'Under Review', 'Rejected'],
  Resolved: ['Closed', 'Reopened'],
  Closed: ['Reopened'],
  Rejected: ['Reopened'],
  Duplicate: ['Under Review'],
  Reopened: ['Under Review', 'Assigned', 'In Progress', 'Rejected'],
};

const statusHistoryEntrySchema = new mongoose.Schema(
  {
    status: { type: String, enum: COMPLAINT_STATUSES, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    changedByRole: { type: String, required: true },
    note: { type: String, default: '', maxlength: 500 },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const complaintSchema = new mongoose.Schema(
  {
    complaintId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    category: {
      type: String,
      enum: SERVICE_CATEGORIES,
      required: true,
      index: true,
    },
    issueType: {
      type: String,
      enum: COMPLAINT_ISSUE_TYPES,
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000,
    },
    language: {
      type: String,
      enum: SUPPORTED_LANGUAGES,
      default: 'en-IN',
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
      },
      coordinates: {
        type: [Number],
        validate: {
          validator(coords) {
            if (!coords || coords.length === 0) return true;
            if (coords.length !== 2) return false;
            const [lng, lat] = coords;
            return (
              Number.isFinite(lng) &&
              Number.isFinite(lat) &&
              lng >= -180 &&
              lng <= 180 &&
              lat >= -90 &&
              lat <= 90
            );
          },
          message: 'Coordinates must be valid [longitude, latitude] numbers',
        },
      },
    },
    addressText: {
      type: String,
      required: true,
      trim: true,
      maxlength: 400,
    },
    ward: {
      type: String,
      trim: true,
      default: '',
    },
    photoUrls: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: COMPLAINT_STATUSES,
      default: 'Submitted',
      index: true,
    },
    priority: {
      type: String,
      enum: COMPLAINT_PRIORITIES,
      default: 'Medium',
      index: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
      index: true,
    },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Staff',
      default: null,
      index: true,
    },
    facilityRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Facility',
      default: null,
    },
    aiSummary: {
      intent: { type: String, default: '' },
      confidence: { type: Number, default: null },
      provider: { type: String, default: 'manual' },
      summaryText: { type: String, default: '' },
      extractedAt: { type: Date, default: null },
    },
    voiceMetadata: {
      inputMode: { type: String, enum: ['voice', 'text', 'manual'], default: 'manual' },
      transcript: { type: String, default: '' },
      confidence: { type: Number, default: null },
      confirmedByUser: { type: Boolean, default: true },
      confirmedAt: { type: Date, default: Date.now },
    },
    potentialDuplicates: [
      {
        complaint: { type: mongoose.Schema.Types.ObjectId, ref: 'Complaint' },
        complaintId: { type: String },
        distanceMeters: { type: Number },
        flaggedAt: { type: Date, default: Date.now },
      },
    ],
    duplicateOf: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      default: null,
    },
    rejectionReason: {
      type: String,
      default: '',
      maxlength: 500,
    },
    resolutionNotes: {
      type: String,
      default: '',
      maxlength: 1000,
    },
    resolutionEvidenceUrls: {
      type: [String],
      default: [],
    },
    reopenCount: {
      type: Number,
      default: 0,
    },
    reopenHistory: [
      {
        reason: { type: String, required: true },
        reopenedAt: { type: Date, default: Date.now },
        reopenedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      },
    ],
    statusHistory: {
      type: [statusHistoryEntrySchema],
      default: [],
    },
    isDemo: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

complaintSchema.index({ location: '2dsphere' }, { sparse: true });
complaintSchema.index({ createdAt: -1 });
complaintSchema.index({ category: 1, status: 1, createdAt: -1 });

export const Complaint = mongoose.model('Complaint', complaintSchema);
