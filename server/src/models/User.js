import mongoose from 'mongoose';

export const USER_ROLES = ['citizen', 'staff', 'dept_admin', 'super_admin'];
export const SUPPORTED_LANGUAGES = ['en-IN', 'te-IN', 'hi-IN'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: 'citizen',
      index: true,
    },
    preferredLanguage: {
      type: String,
      enum: SUPPORTED_LANGUAGES,
      default: 'en-IN',
    },
    ward: {
      type: String,
      trim: true,
      default: '',
    },
    locality: {
      type: String,
      trim: true,
      default: '',
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
    },
    isDemo: {
      type: Boolean,
      default: false,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

userSchema.methods.toAuthJSON = function toAuthJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    phone: this.phone || '',
    role: this.role,
    preferredLanguage: this.preferredLanguage,
    ward: this.ward || '',
    locality: this.locality || '',
    department: this.department || null,
    isDemo: Boolean(this.isDemo),
    createdAt: this.createdAt,
  };
};

export const User = mongoose.model('User', userSchema);
