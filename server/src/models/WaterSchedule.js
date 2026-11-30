import mongoose from 'mongoose';

const waterScheduleSchema = new mongoose.Schema(
  {
    wardCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    areaName: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    zone: {
      type: String,
      required: true,
      trim: true,
    },
    supplyDays: {
      type: [String],
      required: true,
      default: [],
    },
    startTime: {
      type: String,
      required: true,
    },
    endTime: {
      type: String,
      required: true,
    },
    pressureLevel: {
      type: String,
      enum: ['Normal', 'Moderate', 'Low'],
      default: 'Normal',
    },
    tankerHelpline: {
      type: String,
      default: '155313',
    },
    notes: {
      type: String,
      default: '',
    },
    verifiedSource: {
      type: String,
      required: true,
      trim: true,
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

export const WaterSchedule = mongoose.model('WaterSchedule', waterScheduleSchema);
