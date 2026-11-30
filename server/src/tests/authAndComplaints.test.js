import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { AuditLog } from '../models/AuditLog.js';
import { Complaint } from '../models/Complaint.js';
import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { DEMO_ACCOUNTS, seedDemoDatabase } from '../seed/seedData.js';
import {
  clearTestDb,
  extractCookiesAndCsrf,
  setupTestDb,
  teardownTestDb,
} from './testSetup.js';

const app = createApp();

describe('Authentication, RBAC, Complaint Lifecycle & Workflow', () => {
  beforeAll(async () => {
    await setupTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
    await seedDemoDatabase();
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  it('registers a citizen in HttpOnly cookie, enforces citizen role even if admin requested, and sets isDemo=false', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Sita Devi',
      email: 'sita@example.com',
      phone: '+91-9876543210',
      password: 'StrongPassword@123',
      preferredLanguage: 'te-IN',
      role: 'super_admin', // should be ignored by validation / controller
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.role).toBe('citizen');
    expect(res.body.data.user.isDemo).toBe(false);

    const setCookieHeader = res.headers['set-cookie'].join(';');
    expect(setCookieHeader).toContain('cv_token=');
    expect(setCookieHeader).toContain('HttpOnly');

    const dbUser = await User.findOne({ email: 'sita@example.com' }).select('+passwordHash');
    expect(dbUser.passwordHash).not.toBe('StrongPassword@123');
  });

  it('blocks unauthorized users and citizens from admin routes and enforces CSRF on state changes', async () => {
    // Unauthenticated access
    const unauth = await request(app).get('/api/admin/complaints');
    expect(unauth.status).toBe(401);

    // Citizen register & attempt admin endpoint
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Ravi Teja',
      email: 'ravi@example.com',
      password: 'Password@1234',
    });
    const { cookieHeader, csrf } = extractCookiesAndCsrf(reg);

    const adminAttempt = await request(app)
      .get('/api/admin/complaints')
      .set('Cookie', cookieHeader);
    expect(adminAttempt.status).toBe(403);

    // Missing CSRF header on authenticated POST fails with 403
    const missingCsrf = await request(app)
      .post('/api/complaints')
      .set('Cookie', cookieHeader)
      .send({
        category: 'ROAD',
        issueType: 'ROAD_POTHOLE',
        title: 'Pothole test',
        description: 'Large pothole near gate',
        addressText: 'Kukatpally main gate',
      });
    expect(missingCsrf.status).toBe(403);
    expect(missingCsrf.body.error.code).toBe('CSRF_INVALID');

    // Valid CSRF succeeds
    const validPost = await request(app)
      .post('/api/complaints')
      .set('Cookie', cookieHeader)
      .set('x-csrf-token', csrf)
      .send({
        category: 'ROAD',
        issueType: 'ROAD_POTHOLE',
        title: 'Pothole near Kukatpally gate',
        description: 'Large pothole blocking left lane',
        addressText: 'Kukatpally Housing Board gate',
        coordinates: [78.4071, 17.4948],
      });
    expect(validPost.status).toBe(201);
    expect(validPost.body.data.complaint.complaintId).toMatch(/^CV-\d{4}-\d{5}$/);
    expect(validPost.body.data.complaint.isDemo).toBe(false);
  });

  it('rejects unconfirmed voice complaints and invalid coordinates', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Anita',
      email: 'anita@example.com',
      password: 'Password@1234',
    });
    const { cookieHeader, csrf } = extractCookiesAndCsrf(reg);

    const unconfirmed = await request(app)
      .post('/api/complaints')
      .set('Cookie', cookieHeader)
      .set('x-csrf-token', csrf)
      .send({
        category: 'ROAD',
        issueType: 'ROAD_POTHOLE',
        title: 'Voice pothole',
        description: 'Pothole outside school',
        addressText: 'Madhapur School Road',
        voiceMetadata: {
          inputMode: 'voice',
          transcript: 'There is a pothole outside school',
          confirmedByUser: false,
        },
      });
    expect(unconfirmed.status).toBe(400);

    const badCoords = await request(app)
      .post('/api/complaints')
      .set('Cookie', cookieHeader)
      .set('x-csrf-token', csrf)
      .send({
        category: 'ROAD',
        issueType: 'ROAD_POTHOLE',
        title: 'Bad coordinates test',
        description: 'Invalid lat lng coordinates',
        addressText: 'Test road',
        coordinates: [250, 95],
      });
    expect(badCoords.status).toBe(400);
  });

  it('detects potential nearby duplicate without silently merging, enforces status transitions, records audit log, and notifies citizen', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Kiran',
      email: 'kiran@example.com',
      password: 'Password@1234',
    });
    const citizenAuth = extractCookiesAndCsrf(reg);

    const first = await request(app)
      .post('/api/complaints')
      .set('Cookie', citizenAuth.cookieHeader)
      .set('x-csrf-token', citizenAuth.csrf)
      .send({
        category: 'ROAD',
        issueType: 'ROAD_POTHOLE',
        title: 'Pothole on Road 12',
        description: 'Deep pothole in front of bank',
        addressText: 'Banjara Hills Road No 12',
        coordinates: [78.4398, 17.4126],
      });
    expect(first.status).toBe(201);

    // Second report ~50m away should be created independently AND flagged as potential duplicate
    const second = await request(app)
      .post('/api/complaints')
      .set('Cookie', citizenAuth.cookieHeader)
      .set('x-csrf-token', citizenAuth.csrf)
      .send({
        category: 'ROAD',
        issueType: 'ROAD_POTHOLE',
        title: 'Same road pothole hazard',
        description: 'Water-filled pothole on Road 12 near ATM',
        addressText: 'Banjara Hills Road No 12 ATM',
        coordinates: [78.4401, 17.4127],
      });
    expect(second.status).toBe(201);
    expect(second.body.data.complaint.potentialDuplicates.length).toBeGreaterThanOrEqual(1);
    expect(second.body.data.complaint.potentialDuplicates[0].complaintId).toBe(
      first.body.data.complaint.complaintId
    );

    // Admin signs in
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: DEMO_ACCOUNTS.superAdmin.email,
      password: DEMO_ACCOUNTS.superAdmin.password,
    });
    const adminAuth = extractCookiesAndCsrf(adminLogin);

    // Invalid jump Submitted -> Resolved should be rejected
    const invalidTransition = await request(app)
      .patch(`/api/admin/complaints/${first.body.data.complaint.complaintId}`)
      .set('Cookie', adminAuth.cookieHeader)
      .set('x-csrf-token', adminAuth.csrf)
      .send({ status: 'Resolved' });
    expect(invalidTransition.status).toBe(400);
    expect(invalidTransition.body.error.code).toBe('INVALID_STATUS_TRANSITION');

    // Fetch departments & staff
    const deptsRes = await request(app).get('/api/departments');
    const roadsDept = deptsRes.body.data.departments.find((d) => d.code === 'ROADS');
    const staffRes = await request(app)
      .get(`/api/admin/staff?department=${roadsDept._id}`)
      .set('Cookie', adminAuth.cookieHeader);
    const roadStaff = staffRes.body.data.staff[0];

    // Assign complaint
    const assigned = await request(app)
      .patch(`/api/admin/complaints/${first.body.data.complaint.complaintId}/assign`)
      .set('Cookie', adminAuth.cookieHeader)
      .set('x-csrf-token', adminAuth.csrf)
      .send({
        departmentId: roadsDept._id,
        staffId: roadStaff._id,
        priority: 'High',
        note: 'Inspect immediately',
      });
    expect(assigned.status).toBe(200);
    expect(assigned.body.data.complaint.status).toBe('Assigned');

    // Progress -> Resolved
    await request(app)
      .patch(`/api/admin/complaints/${first.body.data.complaint.complaintId}`)
      .set('Cookie', adminAuth.cookieHeader)
      .set('x-csrf-token', adminAuth.csrf)
      .send({ status: 'In Progress', note: 'Crew on site' });

    const resolved = await request(app)
      .patch(`/api/admin/complaints/${first.body.data.complaint.complaintId}`)
      .set('Cookie', adminAuth.cookieHeader)
      .set('x-csrf-token', adminAuth.csrf)
      .send({
        status: 'Resolved',
        resolutionNotes: 'Pothole filled and compacted',
      });
    expect(resolved.status).toBe(200);
    expect(resolved.body.data.complaint.status).toBe('Resolved');

    // Citizen sees notifications & can reopen
    const notifRes = await request(app)
      .get('/api/notifications')
      .set('Cookie', citizenAuth.cookieHeader);
    expect(notifRes.status).toBe(200);
    expect(notifRes.body.data.unreadCount).toBeGreaterThanOrEqual(2);

    const reopenRes = await request(app)
      .post(`/api/complaints/${first.body.data.complaint.complaintId}/reopen`)
      .set('Cookie', citizenAuth.cookieHeader)
      .set('x-csrf-token', citizenAuth.csrf)
      .send({ reason: 'Asphalt sank again after rain last night' });
    expect(reopenRes.status).toBe(200);
    expect(reopenRes.body.data.complaint.status).toBe('Reopened');
    expect(reopenRes.body.data.complaint.reopenCount).toBe(1);

    // AuditLog immutability verified
    const logs = await AuditLog.find({ targetId: first.body.data.complaint.complaintId });
    expect(logs.length).toBeGreaterThanOrEqual(5);
    await expect(
      AuditLog.updateOne({ _id: logs[0]._id }, { $set: { reason: 'tampered' } })
    ).rejects.toThrow(/immutable/i);

    const notifCount = await Notification.countDocuments({});
    expect(notifCount).toBeGreaterThanOrEqual(2);
    const totalComplaints = await Complaint.countDocuments({ isDemo: false });
    expect(totalComplaints).toBe(2);
  });

  it('prevents citizens from viewing another citizen complaint and excludes private PII from nearby endpoint', async () => {
    const user1 = await request(app).post('/api/auth/register').send({
      name: 'User One',
      email: 'user1@example.com',
      phone: '+91-9111111111',
      password: 'Password@1234',
    });
    const auth1 = extractCookiesAndCsrf(user1);

    const created = await request(app)
      .post('/api/complaints')
      .set('Cookie', auth1.cookieHeader)
      .set('x-csrf-token', auth1.csrf)
      .send({
        category: 'SANITATION',
        issueType: 'GARBAGE_COLLECTION',
        title: 'Garbage pile near home',
        description: 'Garbage uncollected for 3 days',
        addressText: 'Lane 4, Somajiguda',
        coordinates: [78.459, 17.425],
      });

    const user2 = await request(app).post('/api/auth/register').send({
      name: 'User Two',
      email: 'user2@example.com',
      password: 'Password@1234',
    });
    const auth2 = extractCookiesAndCsrf(user2);

    const forbidden = await request(app)
      .get(`/api/complaints/${created.body.data.complaint.complaintId}`)
      .set('Cookie', auth2.cookieHeader);
    expect(forbidden.status).toBe(403);

    const nearby = await request(app).get('/api/complaints/nearby?includeDemo=false');
    expect(nearby.status).toBe(200);
    const serialized = JSON.stringify(nearby.body.data.complaints);
    expect(serialized).not.toContain('9111111111');
    expect(serialized).not.toContain('user1@example.com');
  });
});
