import mongoose from 'mongoose';

const stopSchema = new mongoose.Schema(
  {
    stopCode: { type: String, required: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    order: { type: Number, required: true, min: 1 },
    scheduledOffsetMinutes: { type: Number, required: true, min: 0 },
    timings: { type: [String], default: [] },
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
  },
  { _id: false }
);

const transportRouteSchema = new mongoose.Schema(
  {
    routeNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    routeName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    operator: {
      type: String,
      required: true,
      trim: true,
    },
    serviceType: {
      type: String,
      default: 'City Ordinary / Metro Express',
    },
    origin: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    destination: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    frequencyMinutes: {
      type: Number,
      required: true,
      min: 1,
    },
    firstBus: {
      type: String,
      required: true,
    },
    lastBus: {
      type: String,
      required: true,
    },
    fareRange: {
      type: String,
      default: '₹10 - ₹45',
    },
    stops: {
      type: [stopSchema],
      default: [],
    },
    scheduleNotes: {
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

transportRouteSchema.index({ 'stops.location': '2dsphere' });
transportRouteSchema.index({ 'stops.name': 1 });

export const TransportRoute = mongoose.model('TransportRoute', transportRouteSchema);
