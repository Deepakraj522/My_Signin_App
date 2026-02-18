/**
 * Profile API Tests - get profile, update username, update password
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
const user = makeTestUser('profile');

beforeAll(async () => {
  app = await setupTestApp();
  const auth = await createAndLoginUser(app, user);
  sessionToken = auth.sessionToken;
});

afterAll(async () => {
  await cleanupTestUsers([user.username]);
});

// ==================== GET PROFILE ====================

describe('GET /api/profile', () => {
  it('should return profile for authenticated user', async () => {
    const res = await request(app)
      .get('/api/profile')
      .set('Cookie', `sessionToken=${sessionToken}`);

    expect(res.status).toBe(200);
    expect(res.body.user).toBeDefined();
    expect(res.body.user.username).toBe(user.username);
    expect(res.body.user.id).toBeDefined();
    expect(res.body.user.created_at).toBeDefined();
  });

  it('should reject unauthenticated request', async () => {
    const res = await request(app)
      .get('/api/profile');

    expect(res.status).toBe(401);
  });

  it('should reject invalid session token', async () => {
    const res = await request(app)
      .get('/api/profile')
      .set('Cookie', 'sessionToken=invalid_token_xyz');

    expect(res.status).toBe(401);
  });
});

// ==================== UPDATE PASSWORD ====================

describe('PUT /api/profile/password', () => {
  it('should update password with correct current password', async () => {
    const res = await request(app)
      .put('/api/profile/password')
      .set('Cookie', `sessionToken=${sessionToken}`)
      .send({
        currentPassword: user.password,
        newPassword: 'NewTestPass456',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    // Verify can login with new password
    const loginRes = await request(app)
      .post('/api/login')
      .send({
        username: user.username,
        password: 'NewTestPass456',
      });
    expect(loginRes.status).toBe(200);

    // Change password back
    await request(app)
      .put('/api/profile/password')
      .set('Cookie', `sessionToken=${sessionToken}`)
      .send({
        currentPassword: 'NewTestPass456',
        newPassword: user.password,
      });
  });

  it('should reject wrong current password', async () => {
    const res = await request(app)
      .put('/api/profile/password')
      .set('Cookie', `sessionToken=${sessionToken}`)
      .send({
        currentPassword: 'WrongPassword123',
        newPassword: 'NewPass456',
      });

    expect(res.status).toBe(401);
  });

  it('should reject same password', async () => {
    const res = await request(app)
      .put('/api/profile/password')
      .set('Cookie', `sessionToken=${sessionToken}`)
      .send({
        currentPassword: user.password,
        newPassword: user.password,
      });

    expect(res.status).toBe(400);
  });

  it('should reject missing fields', async () => {
    const res = await request(app)
      .put('/api/profile/password')
      .set('Cookie', `sessionToken=${sessionToken}`)
      .send({ currentPassword: user.password });

    expect(res.status).toBe(400);
  });

  it('should reject unauthenticated request', async () => {
    const res = await request(app)
      .put('/api/profile/password')
      .send({
        currentPassword: user.password,
        newPassword: 'NewPass456',
      });

    expect(res.status).toBe(401);
  });
});

// ==================== UPDATE USERNAME ====================

describe('PUT /api/profile/username', () => {
  it('should reject missing new username', async () => {
    const res = await request(app)
      .put('/api/profile/username')
      .set('Cookie', `sessionToken=${sessionToken}`)
      .send({});

    expect(res.status).toBe(400);
  });

  it('should reject unauthenticated request', async () => {
    const res = await request(app)
      .put('/api/profile/username')
      .send({ newUsername: 'newname' });

    expect(res.status).toBe(401);
  });
});
