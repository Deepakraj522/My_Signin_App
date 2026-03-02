/**
 * SSO (Single Sign-On) routes for cross-domain authentication
 */

import { Router, Request, Response } from 'express';
import { AppDataSource } from '../data-source.js';
import { Session } from '../entities/Session.js';
import { SSOToken } from '../entities/SSOToken.js';
import { authMiddleware } from '../middleware/auth.middleware.js';
import { generateSSOToken, setSessionCookie, SSO_TOKEN_EXPIRY_SECONDS } from '../utils/session.js';
import { redis } from '../redis.js';

const router = Router();

// Repositories
const getRepositories = () => ({
  sessionRepository: AppDataSource.getRepository(Session),
  ssoTokenRepository: AppDataSource.getRepository(SSOToken),
});

// GET /api/sso/check - Check if user is authenticated on this domain
router.get('/sso/check', async (req: Request, res: Response) => {
  const { sessionRepository } = getRepositories();
  const token = req.cookies.sessionToken;

  if (!token) {
    res.status(200).json({ authenticated: false });
    return;
  }

  try {
    // Try Redis first
    const cached = await redis.get(`session:${token}`);
    if (cached) {
      const sessionData = JSON.parse(cached);
      if (new Date(sessionData.expiresAt) >= new Date()) {
        res.status(200).json({
          authenticated: true,
          user: { id: sessionData.userId, username: sessionData.username },
        });
        return;
      }
    }

    // Fallback to MySQL
    const session = await sessionRepository.findOne({
      where: { token },
      relations: ['user'],
    });

    if (session && session.expiresAt >= new Date()) {
      res.status(200).json({
        authenticated: true,
        user: { id: session.user.id, username: session.user.username },
      });
    } else {
      res.status(200).json({ authenticated: false });
    }
  } catch {
    res.status(200).json({ authenticated: false });
  }
});

// POST /api/sso/generate - Generate SSO token (called from domain where user is logged in)
router.post('/sso/generate', authMiddleware, async (req: Request, res: Response) => {
  const { ssoTokenRepository } = getRepositories();
  const sessionToken = req.cookies.sessionToken || req.body.sessionToken;
  const ssoToken = generateSSOToken();

  const expiresAt = new Date();
  expiresAt.setSeconds(expiresAt.getSeconds() + SSO_TOKEN_EXPIRY_SECONDS);

  try {
    // Store SSO token in database
    const ssoTokenEntity = ssoTokenRepository.create({
      token: ssoToken,
      sessionToken,
      expiresAt,
    });
    await ssoTokenRepository.save(ssoTokenEntity);

    // Cleanup expired tokens periodically
    await ssoTokenRepository
      .createQueryBuilder()
      .delete()
      .where('expires_at < :now', { now: new Date() })
      .execute();

    res.status(200).json({ success: true, ssoToken });
  } catch (error) {
    console.error('SSO generate error:', error);
    res.status(500).json({ error: 'Failed to generate SSO token' });
  }
});

// GET /api/sso/validate - Validate SSO token and set cookie for this domain
router.get('/sso/validate', async (req: Request, res: Response) => {
  const { sessionRepository, ssoTokenRepository } = getRepositories();
  const ssoToken = req.query.ssoToken as string;

  if (!ssoToken) {
    res.status(400).json({ error: 'SSO token required' });
    return;
  }

  try {
    // Find token in database
    const tokenData = await ssoTokenRepository.findOne({ where: { token: ssoToken } });

    if (!tokenData || tokenData.expiresAt < new Date()) {
      if (tokenData) {
        await ssoTokenRepository.delete(tokenData.id);
      }
      res.status(401).json({ error: 'Invalid or expired SSO token' });
      return;
    }

    // Delete token (one-time use)
    await ssoTokenRepository.delete(tokenData.id);

    const session = await sessionRepository.findOne({
      where: { token: tokenData.sessionToken },
      relations: ['user'],
    });

    if (!session || session.expiresAt < new Date()) {
      res.status(401).json({ error: 'Session no longer valid' });
      return;
    }

    // Set cookie for THIS domain
    setSessionCookie(res, tokenData.sessionToken);

    // Return user data
    res.status(200).json({
      success: true,
      sessionToken: tokenData.sessionToken,
      user: {
        id: session.user.id,
        username: session.user.username,
        created_at: session.user.createdAt,
        last_login: session.user.lastLogin,
      },
    });
  } catch (error) {
    console.error('SSO validate error:', error);
    res.status(500).json({ error: 'SSO validation failed' });
  }
});

export default router;
