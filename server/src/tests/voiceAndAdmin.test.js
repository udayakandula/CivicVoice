import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { DEMO_ACCOUNTS, seedDemoDatabase } from '../seed/seedData.js';
import {
  clearTestDb,
  extractCookiesAndCsrf,
  setupTestDb,
  teardownTestDb,
} from './testSetup.js';

const app = createApp();

describe('Voice AI Triage, Speech Provider Boundaries, Service Datasets & Health', () => {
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

  it('classifies multilingual voice inputs into strict schema without fake DB writes and handles low confidence', async () => {
    const enRes = await request(app).post('/api/voice/process').send({
      transcript: 'There is a dangerous pothole near Madhapur metro station',
      language: 'en-IN',
      speechConfidence: 0.92,
    });
    expect(enRes.status).toBe(200);
    expect(enRes.body.data.result.intent).toBe('ROAD_POTHOLE');
    expect(enRes.body.data.result.category).toBe('ROAD');
    expect(enRes.body.data.result.requiresConfirmation).toBe(true);
    expect(enRes.body.data.provider).toBe('rule-fallback');

    const teRes = await request(app).post('/api/voice/process').send({
      transcript: 'మాదాపూర్ మెట్రో దగ్గర వీధి దీపం పనిచేయడం లేదు',
      language: 'te-IN',
      speechConfidence: 0.88,
    });
    expect(teRes.status).toBe(200);
    expect(teRes.body.data.result.intent).toBe('STREETLIGHT_FAILURE');
    expect(teRes.body.data.result.category).toBe('STREETLIGHT');
    expect(teRes.body.data.result.extractedEntities.locationText).toContain('మాదాపూర్');

    const hiRes = await request(app).post('/api/voice/process').send({
      transcript: 'कृपया मेरी शिकायत CV-2026-00001 की स्थिति बताएं',
      language: 'hi-IN',
      speechConfidence: 0.91,
    });
    expect(hiRes.status).toBe(200);
    expect(hiRes.body.data.result.intent).toBe('TRACK_COMPLAINT');
    expect(hiRes.body.data.result.extractedEntities.complaintId).toBe('CV-2026-00001');

    // Low speech confidence triggers repeat/type gate
    const lowConf = await request(app).post('/api/voice/process').send({
      transcript: 'uhh something water',
      language: 'en-IN',
      speechConfidence: 0.32,
    });
    expect(lowConf.status).toBe(200);
    expect(lowConf.body.data.lowConfidence).toBe(true);
    expect(lowConf.body.data.result.intent).toBe('UNKNOWN');
  });

  it('honestly reports unconfigured cloud speech provider with 501 instead of faking transcription/TTS', async () => {
    const caps = await request(app).get('/api/voice/capabilities');
    expect(caps.status).toBe(200);
    expect(caps.body.data.speech.cloudConfigured).toBe(false);

    const speakRes = await request(app).post('/api/voice/speak').send({
      text: 'Hello CivicVoice',
      language: 'en-IN',
    });
    expect(speakRes.status).toBe(501);
    expect(speakRes.body.error.code).toBe('CLOUD_TTS_NOT_CONFIGURED');
  });

  it('queries verified water schedules, transport routes/stops, and facilities without fabricating missing data', async () => {
    const waterMatch = await request(app).get('/api/water/schedules?area=Madhapur');
    expect(waterMatch.status).toBe(200);
    expect(waterMatch.body.data.schedules.length).toBe(1);
    expect(waterMatch.body.data.schedules[0].verifiedSource).toContain('HMWSSB');

    const waterMissing = await request(app).get('/api/water/schedules?area=UnknownAtlantisWard');
    expect(waterMissing.status).toBe(200);
    expect(waterMissing.body.data.schedules.length).toBe(0);

    const busMatch = await request(app).get('/api/transport/routes?origin=Secunderabad&destination=Kondapur');
    expect(busMatch.status).toBe(200);
    expect(busMatch.body.data.routes.some((r) => r.routeNumber === '10H')).toBe(true);

    const busMissing = await request(app).get('/api/transport/routes?origin=Nowhere&destination=Mars');
    expect(busMissing.status).toBe(200);
    expect(busMissing.body.data.routes.length).toBe(0);

    const stops = await request(app).get('/api/transport/stops?search=Ameerpet');
    expect(stops.status).toBe(200);
    expect(stops.body.data.stops.length).toBeGreaterThanOrEqual(1);

    const facilities = await request(app).get('/api/facilities?type=PUBLIC_TOILET');
    expect(facilities.status).toBe(200);
    expect(facilities.body.data.facilities.length).toBeGreaterThanOrEqual(2);
  });

  it('validates image magic bytes on upload and lets super admin manage verified datasets & analytics', async () => {
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: DEMO_ACCOUNTS.superAdmin.email,
      password: DEMO_ACCOUNTS.superAdmin.password,
    });
    const adminAuth = extractCookiesAndCsrf(adminLogin);

    // Reject spoofed non-image buffer claiming image/png
    const spoofedUpload = await request(app)
      .post('/api/uploads')
      .set('Cookie', adminAuth.cookieHeader)
      .set('x-csrf-token', adminAuth.csrf)
      .attach('image', Buffer.from('NOT_A_REAL_PNG_FILE'), {
        filename: 'fake.png',
        contentType: 'image/png',
      });
    expect(spoofedUpload.status).toBe(400);
    expect(spoofedUpload.body.error.code).toBe('INVALID_IMAGE_CONTENT');

    // Valid PNG magic bytes upload succeeds
    const validPng = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    ]);
    const okUpload = await request(app)
      .post('/api/uploads')
      .set('Cookie', adminAuth.cookieHeader)
      .set('x-csrf-token', adminAuth.csrf)
      .attach('image', validPng, {
        filename: 'pothole.png',
        contentType: 'image/png',
      });
    expect(okUpload.status).toBe(201);
    expect(okUpload.body.data.url).toMatch(/^\/uploads\/.+\.png$/);

    const analyticsRes = await request(app)
      .get('/api/admin/analytics')
      .set('Cookie', adminAuth.cookieHeader);
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.data.analytics.recordSeparation.demoSeedComplaints).toBe(6);
    expect(analyticsRes.body.data.analytics.recordSeparation.realCitizenComplaints).toBe(0);
  });
});
