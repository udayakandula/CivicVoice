import { z } from 'zod';
import {
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
} from '../models/Complaint.js';
import { SERVICE_CATEGORIES } from '../models/Department.js';
import { FACILITY_STATUSES, FACILITY_TYPES } from '../models/Facility.js';
import { coordinatesSchema } from './complaintValidator.js';

export const adminUpdateComplaintSchema = z.object({
  status: z.enum(COMPLAINT_STATUSES).optional(),
  priority: z.enum(COMPLAINT_PRIORITIES).optional(),
  note: z.string().trim().max(500).optional().default(''),
  rejectionReason: z.string().trim().max(500).optional(),
  duplicateOfId: z.string().trim().optional(),
  resolutionNotes: z.string().trim().max(1000).optional(),
  resolutionEvidenceUrls: z.array(z.string().trim()).max(3).optional(),
});

export const assignComplaintSchema = z.object({
  departmentId: z.string().trim().min(1, 'Department is required'),
  staffId: z.string().trim().optional().nullable(),
  note: z.string().trim().max(400).optional().default(''),
  priority: z.enum(COMPLAINT_PRIORITIES).optional(),
});

export const departmentSchema = z.object({
  code: z.string().trim().min(2).max(30).toUpperCase(),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(600).optional().default(''),
  supportedCategories: z.array(z.enum(SERVICE_CATEGORIES)).min(1),
  contactEmail: z.string().trim().email().or(z.literal('')).optional().default(''),
  helplineNumber: z.string().trim().max(30).optional().default(''),
  slaHours: z.coerce.number().int().min(1).max(720).optional().default(48),
  isActive: z.boolean().optional().default(true),
});

export const staffSchema = z.object({
  employeeId: z.string().trim().min(2).max(30).toUpperCase(),
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  phone: z.string().trim().max(25).optional().default(''),
  department: z.string().trim().min(1),
  roleTitle: z.string().trim().min(2).max(100),
  assignedZone: z.string().trim().max(100).optional().default(''),
  isActive: z.boolean().optional().default(true),
  createUserAccount: z.boolean().optional().default(false),
  password: z.string().min(8).max(128).optional(),
  accountRole: z.enum(['staff', 'dept_admin']).optional().default('staff'),
});

export const facilitySchema = z.object({
  name: z.string().trim().min(2).max(140),
  type: z.enum(FACILITY_TYPES),
  description: z.string().trim().max(600).optional().default(''),
  addressText: z.string().trim().min(3).max(300),
  ward: z.string().trim().max(80).optional().default(''),
  coordinates: coordinatesSchema,
  openingHours: z.string().trim().max(120).optional().default('06:00 AM - 10:00 PM'),
  accessibilityFeatures: z.array(z.string().trim().max(60)).optional().default([]),
  amenities: z.array(z.string().trim().max(60)).optional().default([]),
  operationalStatus: z.enum(FACILITY_STATUSES).optional().default('Operational'),
  verifiedSource: z.string().trim().min(2).max(160),
});

export const transportRouteSchema = z.object({
  routeNumber: z.string().trim().min(1).max(30).toUpperCase(),
  routeName: z.string().trim().min(2).max(140),
  operator: z.string().trim().min(2).max(120),
  serviceType: z.string().trim().max(80).optional().default('City Ordinary'),
  origin: z.string().trim().min(2).max(120),
  destination: z.string().trim().min(2).max(120),
  frequencyMinutes: z.coerce.number().int().min(1).max(360),
  firstBus: z.string().trim().min(2).max(30),
  lastBus: z.string().trim().min(2).max(30),
  fareRange: z.string().trim().max(60).optional().default('₹10 - ₹45'),
  scheduleNotes: z.string().trim().max(400).optional().default(''),
  verifiedSource: z.string().trim().min(2).max(160),
  isActive: z.boolean().optional().default(true),
  stops: z
    .array(
      z.object({
        stopCode: z.string().trim().min(1).max(30).toUpperCase(),
        name: z.string().trim().min(2).max(120),
        order: z.coerce.number().int().min(1),
        scheduledOffsetMinutes: z.coerce.number().int().min(0),
        timings: z.array(z.string().trim()).optional().default([]),
        coordinates: coordinatesSchema,
      })
    )
    .min(2, 'A transport route requires at least 2 verified stops'),
});

export const waterScheduleSchema = z.object({
  wardCode: z.string().trim().min(1).max(40).toUpperCase(),
  areaName: z.string().trim().min(2).max(120),
  zone: z.string().trim().min(2).max(120),
  supplyDays: z.array(z.string().trim()).min(1),
  startTime: z.string().trim().min(2).max(30),
  endTime: z.string().trim().min(2).max(30),
  pressureLevel: z.enum(['Normal', 'Moderate', 'Low']).optional().default('Normal'),
  tankerHelpline: z.string().trim().max(30).optional().default('155313'),
  notes: z.string().trim().max(400).optional().default(''),
  verifiedSource: z.string().trim().min(2).max(160),
  isActive: z.boolean().optional().default(true),
});
