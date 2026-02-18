/**
 * SSO API Tests - check, generate, validate
 */

import request from 'supertest';
import { type Express } from 'express';
import {
  setupTestApp,
  cleanupTestUsers,
  makeTestUser,
  createAndLoginUser,
} from './helpers.js';

let app: Express;
let sessionToken: string;
const user = makeTestUser('sso');

beforeAll(async () => {
  app = await setupTestApp();
  const auth = await createAndLoginUser(app, user);
  sessionToken = auth.sessionToken;
});

afterAll(async () => {
  await cleanupTestUsers([user.username]);
});

// ==================== SSO CHECK ====================

describe('GET /api/sso/check', () => {
  it('should return authenticated=true with valid session cookie', async () => {
    const res = await request(app)
      .get('/api/sso/check')
      .set('Cookie', `sessionToken=${sessionToken}`);

    expect(res.status).toBe(200);
    expect(res.body.authenticated).toBe(true);
    expect(res.body.user).toBeDefined();
    expect(res.body.user.username).toBeDefined();
  });

  it('should return authenticated=false without cookie', async () => {
    const res = await request(app)
      .get('/api/sso/check');

    expect(res.status).toBe(200);
    expect(res.body.authenticated).toBe(false);
  });

  it('should return authenticated=false with invalid cookie', async () => {
    const res = await request(app)
      .get('/api/sso/check')
      .set('Cookie', 'sessionToken=invalid_token_xyz');

    expect(res.status).toBe(200);
    expect(res.body.authenticated).toBe(false);
  });
});

// ==================== SSO GENERATE ====================

describe('POST /api/sso/generate', () => {
  it('should generate SSO token for authenticated user', async () => {
    const res = await request(app)
      .post('/api/sso/generate')
      .set('Cookie', `sessionToken=${sessionToken}`)
      .send({});

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.ssoToken).toBeDefined();
    expect(typeof res.body.ssoToken).toBe('string');
  });

  it('should reject unauthenticated request', async () => {
    const res = await request(app)
      .post('/api/sso/generate')
      .send({});

    expect(res.status).toBe(401);
  });
});

// ==================== SSO VALIDATE ====================

describe('GET /api/sso/validate', () => {
  it('should validate a valid SSO token and return user data', async () => {
    // First generate a token
    const generateRes = await request(app)
      .post('/api/sso/generate')
      .set('Cookie', `sessionToken=${sessionToken}`)
      .send({});

    const ssoToken = generateRes.body.ssoToken;

    // Now validate it
    const res = await request(app)
      .get(`/api/sso/validate?ssoToken=${ssoToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user).toBeDefined();
    expect(res.body.sessionToken).toBeDefined();
    expect(res.headers['set-cookie']).toBeDefined();
  });

  it('should reject token after it has been used (one-time use)', async () => {
    const generateRes = await request(app)
      .post('/api/sso/generate')
      .set('Cookie', `sessionToken=${sessionToken}`)
      .send({});

    const ssoToken = generateRes.body.ssoToken;

    // First use - should succeed
    await request(app)
      .get(`/api/sso/validate?ssoToken=${ssoToken}`);

    // Second use - should fail (token consumed)
    const res = await request(app)
      .get(`/api/sso/validate?ssoToken=${ssoToken}`);

    expect(res.status).toBe(401);
  });

  it('should reject invalid SSO token', async () => {
    const res = await request(app)
      .get('/api/sso/validate?ssoToken=invalid_sso_token_xyz');

    expect(res.status).toBe(401);
  });

  it('should reject missing SSO token', async () => {
    const res = await request(app)
      .get('/api/sso/validate');

    expect(res.status).toBe(400);
  });
});
