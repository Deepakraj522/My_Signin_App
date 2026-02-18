/**
 * Auth API Tests - signup, login, logout
 */

import request from 'supertest';
import { type Express } from 'express';
import {
  setupTestApp,
  cleanupTestUsers,
  makeTestUser,
  createVerifiedUser,
  loginUser,
} from './helpers.js';

let app: Express;
const user1 = makeTestUser('auth1');
const user2 = makeTestUser('auth2');
const createdUsernames: string[] = [user1.username, user2.username];

beforeAll(async () => {
  app = await setupTestApp();
});

afterAll(async () => {
  await cleanupTestUsers(createdUsernames);
});

// ==================== SIGNUP ====================

describe('POST /api/signup', () => {
  it('should create a new user successfully', async () => {
    const res = await request(app)
      .post('/api/signup')
      .send(user1);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.needsVerification).toBe(true);
  });

  it('should reject duplicate username', async () => {
    const res = await request(app)
      .post('/api/signup')
      .send({
        username: user1.username,
        email: 'different@test.com',
        password: 'TestPass123',
      });

    expect(res.status).toBe(409);
    expect(res.body.error).toContain('Username already exists');
  });

  it('should reject duplicate email', async () => {
    const res = await request(app)
      .post('/api/signup')
      .send({
        username: 'differentuser_xyz',
        email: user1.email,
        password: 'TestPass123',
      });

    expect(res.status).toBe(409);
    expect(res.body.error).toContain('Email already exists');
  });

  it('should reject missing fields', async () => {
    const res = await request(app)
      .post('/api/signup')
      .send({ username: 'test' });

    expect(res.status).toBe(400);
  });

  it('should reject weak password', async () => {
    const res = await request(app)
      .post('/api/signup')
      .send({
        username: `weak_${Date.now()}`,
        email: `weak_${Date.now()}@test.com`,
        password: 'weak',
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  it('should reject invalid email format', async () => {
    const res = await request(app)
      .post('/api/signup')
      .send({
        username: `bademail_${Date.now()}`,
        email: 'not-an-email',
        password: 'TestPass123',
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('email');
  });

  it('should reject short username', async () => {
    const res = await request(app)
      .post('/api/signup')
      .send({
        username: 'ab',
        email: `short_${Date.now()}@test.com`,
        password: 'TestPass123',
      });

    expect(res.status).toBe(400);
  });
});

// ==================== LOGIN ====================

describe('POST /api/login', () => {
  beforeAll(async () => {
    await createVerifiedUser(app, user2);
  });

  it('should login with valid credentials', async () => {
    const res = await request(app)
      .post('/api/login')
      .send({
        username: user2.username,
        password: user2.password,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.sessionToken).toBeDefined();
    expect(res.body.user.username).toBe(user2.username);
    expect(res.headers['set-cookie']).toBeDefined();
  });

  it('should reject invalid password', async () => {
    const res = await request(app)
      .post('/api/login')
      .send({
        username: user2.username,
        password: 'WrongPass123',
      });

    expect(res.status).toBe(401);
  });

  it('should reject non-existent user', async () => {
    const res = await request(app)
      .post('/api/login')
      .send({
        username: 'nonexistent_user_xyz',
        password: 'TestPass123',
      });

    expect(res.status).toBe(401);
  });

  it('should reject unverified user login', async () => {
    // user1 was created in signup test but NOT verified
    const res = await request(app)
      .post('/api/login')
      .send({
        username: user1.username,
        password: user1.password,
      });

    expect(res.status).toBe(403);
    expect(res.body.needsVerification).toBe(true);
    expect(res.body.email).toBeDefined();
  });
});

// ==================== LOGOUT ====================

describe('POST /api/logout', () => {
  it('should logout with valid session token', async () => {
    const { sessionToken } = await loginUser(app, {
      username: user2.username,
      password: user2.password,
    });

    const res = await request(app)
      .post('/api/logout')
      .send({ sessionToken });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('should reject logout without session token', async () => {
    const res = await request(app)
      .post('/api/logout')
      .send({});

    expect(res.status).toBe(400);
  });
});
