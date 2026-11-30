import mongoose from 'mongoose';

export const FACILITY_TYPES = [
  'PUBLIC_TOILET',
  'PARK',
  'WATER_KIOSK',
  'HEALTH_CENTER',
  'COMMUNITY_HALL',
];

export const FACILITY_STATUSES = ['Operational', 'Maintenance', 'Closed'];

const facilitySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    type: {
      type: String,
      enum: FACILITY_TYPES,
      required: true,
      index: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 600,
    },
    addressText: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    ward: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
        required: true,
      },
      coordinates: {
        type: [Number],
        required: true,
      },
    },
    openingHours: {
      type: String,
      default: '06:00 AM - 10:00 PM',
    },
    accessibilityFeatures: {
      type: [String],
      default: [],
    },
    amenities: {
      type: [String],
      default: [],
    },
    operationalStatus: {
      type: String,
      enum: FACILITY_STATUSES,
      default: 'Operational',
      index: true,
    },
    verifiedSource: {
      type: String,
      required: true,
      trim: true,
    },
    isVerified: {
      type: Boolean,
      default: true,
    },
    isDemo: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

facilitySchema.index({ location: '2dsphere' });

export const Facility = mongoose.model('Facility', facilitySchema);
