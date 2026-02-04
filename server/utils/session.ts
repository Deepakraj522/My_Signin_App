/**
 * Session utility functions
 */

import crypto from 'crypto';
import { Response } from 'express';
import { AppDataSource } from '../data-source.js';
import { Session } from '../entities/Session.js';
import { User } from '../entities/User.js';

// Constants
export const SESSION_EXPIRY_HOURS = 24;
export const SSO_TOKEN_EXPIRY_SECONDS = 60;
export const SALT_ROUNDS = 10;

// Generate tokens
export const generateSessionToken = (): string => crypto.randomBytes(32).toString('hex');
export const generateSSOToken = (): string => crypto.randomBytes(16).toString('hex');

// Create session in database
export const createSession = async (user: User): Promise<string> => {
  const sessionRepository = AppDataSource.getRepository(Session);
  const token = generateSessionToken();
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + SESSION_EXPIRY_HOURS);

  const session = sessionRepository.create({ token, user, userId: user.id, expiresAt });
  await sessionRepository.save(session);
  return token;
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
