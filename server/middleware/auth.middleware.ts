/**
 * Authentication middleware
 * Checks Redis first (fast), falls back to MySQL (backup)
 */

import { Request, Response, NextFunction } from 'express';
import { AppDataSource } from '../data-source.js';
import { Session } from '../entities/Session.js';
import { User } from '../entities/User.js';
import { redis } from '../redis.js';
import { SESSION_EXPIRY_SECONDS } from '../utils/session.js';

// Extend Express Request type
declare global {
  namespace Express {
    interface Request {
      user?: User;
      sessionToken?: string;
    }
  }
}

// Auth middleware - accepts token from cookie OR request body
export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  // Try cookie first, then request body (for cross-site where cookie not sent)
  const token = req.cookies?.sessionToken || req.body?.sessionToken;

  if (!token) {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }

  try {
    // 1. Try Redis first (fast path)
    const cached = await redis.get(`session:${token}`);

    if (cached) {
      const sessionData = JSON.parse(cached);

      // Check expiry
      if (new Date(sessionData.expiresAt) < new Date()) {
        await redis.del(`session:${token}`);
        res.status(401).json({ error: 'Session invalid or expired' });
        return;
      }

      // Build user object from cached data
      req.user = { id: sessionData.userId, username: sessionData.username } as User;
      req.sessionToken = token;
      next();
      return;
    }

    // 2. Fallback to MySQL (if Redis was cleared/restarted)
    const sessionRepository = AppDataSource.getRepository(Session);
    const session = await sessionRepository.findOne({
      where: { token },
      relations: ['user'],
    });

    if (!session || session.expiresAt < new Date()) {
      if (session) await sessionRepository.remove(session);
      res.status(401).json({ error: 'Session invalid or expired' });
      return;
    }

    // Re-populate Redis for next time
    const sessionDataForCache = JSON.stringify({
      userId: session.user.id,
      username: session.user.username,
      expiresAt: session.expiresAt.toISOString(),
    });
    await redis.set(`session:${token}`, sessionDataForCache, 'EX', SESSION_EXPIRY_SECONDS);

    req.user = session.user;
    req.sessionToken = token;
    next();
  } catch (error) {
    console.error('Auth error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
};
