import mongoose from 'mongoose';

const counterSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 },
  },
  { versionKey: false }
);

export const Counter = mongoose.model('Counter', counterSchema);

export async function getNextComplaintId(year = new Date().getFullYear()) {
  const key = `complaint_${year}`;
  const updated = await Counter.findOneAndUpdate(
    { _id: key },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  const padded = String(updated.seq).padStart(5, '0');
  return `CV-${year}-${padded}`;
}
