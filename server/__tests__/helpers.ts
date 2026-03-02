/**
 * Test helpers - shared setup/teardown and utility functions
 */

import { type Express } from 'express';
import request from 'supertest';
import { TestDataSource } from './test-data-source.js';
import { redis } from './test-redis.js';
import { createApp } from '../app.js';
import { User } from '../entities/User.js';
import { Session } from '../entities/Session.js';
import { ActivityLog } from '../entities/ActivityLog.js';
import { EmailVerificationToken } from '../entities/EmailVerificationToken.js';
import { Chat } from '../entities/Chat.js';
import { ChatMessage } from '../entities/ChatMessage.js';
import { GeneratedUI } from '../entities/GeneratedUI.js';

let cachedApp: Express | null = null;

/**
 * Create unique test user data (call with unique prefix per test file)
 */
export function makeTestUser(prefix: string) {
  const ts = Date.now();
  return {
    username: `${prefix}_${ts}`,
    email: `${prefix}_${ts}@test.com`,
    password: 'TestPass123',
  };
}

/**
 * Initialize DB and create the Express app for testing.
 * Reuses the connection if already initialized.
 */
export async function setupTestApp(): Promise<Express> {
  if (!TestDataSource.isInitialized) {
    await TestDataSource.initialize();
  }
  if (!cachedApp) {
    cachedApp = createApp();
  }
  return cachedApp!;
}

/**
 * Clean up specific test users and their related data.
 */
export async function cleanupTestUsers(usernames: string[]): Promise<void> {
  if (!TestDataSource.isInitialized || usernames.length === 0) return;

  const userRepo = TestDataSource.getRepository(User);

  try {
    const testUsers = await userRepo
      .createQueryBuilder('user')
      .where('user.username IN (:...usernames)', { usernames })
      .getMany();

    const testUserIds = testUsers.map((u: User) => u.id);

    if (testUserIds.length > 0) {
      // Clean up Redis session keys for test users
      const sessionRepo = TestDataSource.getRepository(Session);
      const testSessions = await sessionRepo
        .createQueryBuilder('session')
        .where('session.user_id IN (:...ids)', { ids: testUserIds })
        .getMany();
      if (testSessions.length > 0) {
        const redisKeys = testSessions.map((s: Session) => `session:${s.token}`);
        await redis.del(...redisKeys);
      }

      const chatRepo = TestDataSource.getRepository(Chat);
      const testChats = await chatRepo
        .createQueryBuilder('chat')
        .where('chat.userId IN (:...ids)', { ids: testUserIds })
        .getMany();

      if (testChats.length > 0) {
        const chatIds = testChats.map((c: Chat) => c.id);
        await TestDataSource.getRepository(GeneratedUI)
          .createQueryBuilder()
          .delete()
          .where('chatId IN (:...ids)', { ids: chatIds })
          .execute();
        await TestDataSource.getRepository(ChatMessage)
          .createQueryBuilder()
          .delete()
          .where('chatId IN (:...ids)', { ids: chatIds })
          .execute();
        await chatRepo
          .createQueryBuilder()
          .delete()
          .where('id IN (:...ids)', { ids: chatIds })
          .execute();
      }

      await TestDataSource.getRepository(Session)
        .createQueryBuilder()
        .delete()
        .where('userId IN (:...ids)', { ids: testUserIds })
        .execute();

      await TestDataSource.getRepository(EmailVerificationToken)
        .createQueryBuilder()
        .delete()
        .where('userId IN (:...ids)', { ids: testUserIds })
        .execute();

      await TestDataSource.getRepository(ActivityLog)
        .createQueryBuilder()
        .delete()
        .where('username IN (:...usernames)', { usernames })
        .execute();

      await userRepo
        .createQueryBuilder()
        .delete()
        .where('id IN (:...ids)', { ids: testUserIds })
        .execute();
    }
  } catch (err) {
    console.error('Cleanup error:', err);
  }
}

/**
 * Sign up a test user and verify their email directly in DB
 */
export async function createVerifiedUser(
  testApp: Express,
  userData: { username: string; email: string; password: string }
): Promise<void> {
  await request(testApp)
    .post('/api/signup')
    .send(userData);

  const userRepo = TestDataSource.getRepository(User);
  await userRepo.update({ username: userData.username }, { isVerified: true });
}

/**
 * Login and return the session token
 */
export async function loginUser(
  testApp: Express,
  credentials: { username: string; password: string }
): Promise<{ sessionToken: string; cookies: string[] }> {
  const res = await request(testApp)
    .post('/api/login')
    .send(credentials);

  return {
    sessionToken: res.body.sessionToken,
    cookies: (Array.isArray(res.headers['set-cookie']) ? res.headers['set-cookie'] : []) as string[],
  };
}

/**
 * Create a verified user and login, returning session token
 */
export async function createAndLoginUser(
  testApp: Express,
  userData: { username: string; email: string; password: string }
): Promise<{ sessionToken: string; cookies: string[] }> {
  await createVerifiedUser(testApp, userData);
  return loginUser(testApp, {
    username: userData.username,
    password: userData.password,
  });
}
