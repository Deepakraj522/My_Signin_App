/**
 * Session utility functions
 * Sessions are stored in both Redis (primary, fast lookup) and MySQL (backup)
 */

import crypto from 'crypto';
import { Response } from 'express';
import { AppDataSource } from '../data-source.js';
import { Session } from '../entities/Session.js';
import { User } from '../entities/User.js';
import { redis } from '../redis.js';

// Constants
export const SESSION_EXPIRY_HOURS = 24;
export const SESSION_EXPIRY_SECONDS = SESSION_EXPIRY_HOURS * 60 * 60;
export const SSO_TOKEN_EXPIRY_SECONDS = 60;
export const SALT_ROUNDS = 10;

// Generate tokens
export const generateSessionToken = (): string => crypto.randomBytes(32).toString('hex');
export const generateSSOToken = (): string => crypto.randomBytes(16).toString('hex');

// Create session in both Redis and MySQL
export const createSession = async (user: User): Promise<string> => {
  const sessionRepository = AppDataSource.getRepository(Session);
  const token = generateSessionToken();
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + SESSION_EXPIRY_HOURS);

  // Save to MySQL (backup)
  const session = sessionRepository.create({ token, user, userId: user.id, expiresAt });
  await sessionRepository.save(session);

  // Save to Redis (primary) with auto-expiry
  const sessionData = JSON.stringify({
    userId: user.id,
    username: user.username,
    expiresAt: expiresAt.toISOString(),
  });
  await redis.set(`session:${token}`, sessionData, 'EX', SESSION_EXPIRY_SECONDS);

  return token;
};

// Delete session from both Redis and MySQL
export const deleteSession = async (token: string): Promise<void> => {
  const sessionRepository = AppDataSource.getRepository(Session);
  await redis.del(`session:${token}`);
  await sessionRepository.delete({ token });
};

// Set session cookie
export const setSessionCookie = (res: Response, token: string): void => {
  const isProduction = process.env.NODE_ENV === 'production';
  res.cookie('sessionToken', token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    maxAge: SESSION_EXPIRY_HOURS * 60 * 60 * 1000,
  });
};
