/**
 * Authentication middleware
 */

import { Request, Response, NextFunction } from 'express';
import { AppDataSource } from '../data-source.js';
import { Session } from '../entities/Session.js';
import { User } from '../entities/User.js';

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
  const sessionRepository = AppDataSource.getRepository(Session);

  // Try cookie first, then request body (for cross-site where cookie not sent)
  const token = req.cookies?.sessionToken || req.body?.sessionToken;

  if (!token) {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }

  try {
    const session = await sessionRepository.findOne({
      where: { token },
      relations: ['user'],
    });

    if (!session || session.expiresAt < new Date()) {
      if (session) await sessionRepository.remove(session);
      res.status(401).json({ error: 'Session invalid or expired' });
      return;
    }

    req.user = session.user;
    req.sessionToken = token;
    next();
  } catch (error) {
    console.error('Auth error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
};
