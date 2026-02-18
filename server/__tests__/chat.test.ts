/**
 * Chat API Tests - CRUD chats
 * (Skips AI message generation since it requires external API)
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
let chatId: number;
const user = makeTestUser('chat');

beforeAll(async () => {
  app = await setupTestApp();
  const auth = await createAndLoginUser(app, user);
  sessionToken = auth.sessionToken;
});

afterAll(async () => {
  await cleanupTestUsers([user.username]);
});

// ==================== CREATE CHAT ====================

describe('POST /api/chats', () => {
  it('should create a new chat', async () => {
    const res = await request(app)
      .post('/api/chats')
      .set('Cookie', `sessionToken=${sessionToken}`)
      .send({});

    expect(res.status).toBe(200);
    expect(res.body.chat).toBeDefined();
    expect(res.body.chat.id).toBeDefined();

    chatId = res.body.chat.id;
  });

  it('should reject unauthenticated request', async () => {
    const res = await request(app)
      .post('/api/chats')
      .send({});

    expect(res.status).toBe(401);
  });
});

// ==================== GET ALL CHATS ====================

describe('GET /api/chats', () => {
  it('should return list of chats for authenticated user', async () => {
    const res = await request(app)
      .get('/api/chats')
      .set('Cookie', `sessionToken=${sessionToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.chats)).toBe(true);
    expect(res.body.chats.length).toBeGreaterThanOrEqual(1);
  });

  it('should reject unauthenticated request', async () => {
    const res = await request(app)
      .get('/api/chats');

    expect(res.status).toBe(401);
  });
});

// ==================== GET SINGLE CHAT ====================

describe('GET /api/chats/:chatId', () => {
  it('should return chat details', async () => {
    const res = await request(app)
      .get(`/api/chats/${chatId}`)
      .set('Cookie', `sessionToken=${sessionToken}`);

    expect(res.status).toBe(200);
    expect(res.body.chat).toBeDefined();
    expect(res.body.chat.id).toBe(chatId);
  });

  it('should return 404 for non-existent chat', async () => {
    const res = await request(app)
      .get('/api/chats/999999')
      .set('Cookie', `sessionToken=${sessionToken}`);

    expect(res.status).toBe(404);
  });

  it('should reject unauthenticated request', async () => {
    const res = await request(app)
      .get(`/api/chats/${chatId}`);

    expect(res.status).toBe(401);
  });
});

// ==================== UPDATE UI DOCUMENT ====================

describe('PUT /api/chats/:chatId/ui', () => {
  it('should update UI document for a chat', async () => {
    const uiDocument = {
      page: {
        title: 'Test Page',
        background: '#000000',
      },
      blocks: [
        {
          id: 'block-1',
          type: 'header',
          name: 'Hello Test',
          tagline: 'A test tagline',
        },
      ],
    };

    const res = await request(app)
      .put(`/api/chats/${chatId}/ui`)
      .set('Cookie', `sessionToken=${sessionToken}`)
      .send({ uiDocument });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('should reject unauthenticated request', async () => {
    const res = await request(app)
      .put(`/api/chats/${chatId}/ui`)
      .send({ uiDocument: {} });

    expect(res.status).toBe(401);
  });
});

// ==================== DELETE CHAT ====================

describe('DELETE /api/chats/:chatId', () => {
  it('should delete a chat', async () => {
    // Create a chat to delete
    const createRes = await request(app)
      .post('/api/chats')
      .set('Cookie', `sessionToken=${sessionToken}`)
      .send({});

    const deleteChatId = createRes.body.chat.id;

    const res = await request(app)
      .delete(`/api/chats/${deleteChatId}`)
      .set('Cookie', `sessionToken=${sessionToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    // Verify it's actually deleted
    const getRes = await request(app)
      .get(`/api/chats/${deleteChatId}`)
      .set('Cookie', `sessionToken=${sessionToken}`);

    expect(getRes.status).toBe(404);
  });

  it('should return 404 for non-existent chat', async () => {
    const res = await request(app)
      .delete('/api/chats/999999')
      .set('Cookie', `sessionToken=${sessionToken}`);

    expect(res.status).toBe(404);
  });

  it('should reject unauthenticated request', async () => {
    const res = await request(app)
      .delete(`/api/chats/${chatId}`);

    expect(res.status).toBe(401);
  });
});
