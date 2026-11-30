import mongoose from 'mongoose';

export const SERVICE_CATEGORIES = [
  'ROAD',
  'WATER',
  'SANITATION',
  'STREETLIGHT',
  'TRANSPORT',
  'FACILITY',
];

const departmentSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 600,
    },
    supportedCategories: {
      type: [String],
      enum: SERVICE_CATEGORIES,
      default: [],
    },
    contactEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    helplineNumber: {
      type: String,
      trim: true,
      default: '',
    },
    slaHours: {
      type: Number,
      default: 48,
      min: 1,
      max: 720,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    isDemo: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

export const Department = mongoose.model('Department', departmentSchema);
