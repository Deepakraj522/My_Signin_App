/**
 * Google OAuth routes
 */

import { Router, Request, Response } from 'express';
import { OAuth2Client } from 'google-auth-library';
import { AppDataSource } from '../data-source.js';
import { User } from '../entities/User.js';
import { ActivityLog } from '../entities/ActivityLog.js';
import { SSOToken } from '../entities/SSOToken.js';
import { createSession, setSessionCookie, generateSSOToken, SSO_TOKEN_EXPIRY_SECONDS } from '../utils/session.js';

const router = Router();

// Configuration
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://deepak-1.com:3000';
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID!;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET!;
const GOOGLE_CALLBACK_URL = process.env.GOOGLE_CALLBACK_URL || 'http://deepak-1.com:5000/api/auth/google/callback';

const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_CALLBACK_URL);

// Repositories
const getRepositories = () => ({
  userRepository: AppDataSource.getRepository(User),
  activityLogRepository: AppDataSource.getRepository(ActivityLog),
  ssoTokenRepository: AppDataSource.getRepository(SSOToken),
});

// GET /api/auth/google - Step 1: Redirect to Google login
router.get('/auth/google', (req: Request, res: Response) => {
  const returnUrl = req.query.returnUrl as string | undefined;

  // Store returnUrl in state parameter for cross-domain SSO
  const state = returnUrl ? Buffer.from(returnUrl).toString('base64') : '';

  const authUrl = googleClient.generateAuthUrl({
    access_type: 'offline',
    scope: ['openid', 'email', 'profile'],
    state: state,
    prompt: 'select_account',
  });

  res.redirect(authUrl);
});

// GET /api/auth/google/callback - Step 2: Google redirects back
router.get('/auth/google/callback', async (req: Request, res: Response) => {
  const { code, state } = req.query;
  const { userRepository, activityLogRepository, ssoTokenRepository } = getRepositories();

  if (!code) {
    res.redirect(`${FRONTEND_URL}/?error=no_code`);
    return;
  }

  try {
    // Exchange code for tokens
    const { tokens } = await googleClient.getToken(code as string);
    googleClient.setCredentials(tokens);

    // Verify ID token and get user info
    const ticket = await googleClient.verifyIdToken({
      idToken: tokens.id_token!,
      audience: GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload) {
      res.redirect(`${FRONTEND_URL}/?error=invalid_token`);
      return;
    }

    const googleId = payload.sub;
    const email = payload.email;
    const name = payload.name || email?.split('@')[0] || 'Google User';
    const avatar = payload.picture;

    // Find or create user
    let user = await userRepository.findOne({ where: { googleId } });

    if (!user) {
      // Check if user with same email exists (link accounts)
      if (email) {
        user = await userRepository.findOne({ where: { email } });
      }

      if (!user) {
        // Create new user
        let username = name;
        const existingUser = await userRepository.findOne({ where: { username } });
        if (existingUser) {
          username = `${name}_${Date.now()}`;
        }

        user = userRepository.create({
          username,
          googleId,
          email: email || null,
          avatar: avatar || null,
          authProvider: 'google',
          password: null,
          isVerified: true, // Google users are auto-verified
        });
        await userRepository.save(user);

        // Log signup activity
        const activityLog = activityLogRepository.create({ username, actionType: 'SIGNUP_GOOGLE' });
        await activityLogRepository.save(activityLog);
      } else {
        // Link Google account to existing user
        user.googleId = googleId;
        user.avatar = avatar || user.avatar;
        await userRepository.save(user);
      }
    }

    // Update last login
    user.lastLogin = new Date();
    await userRepository.save(user);

    // Create session
    const sessionToken = await createSession(user);
    setSessionCookie(res, sessionToken);

    // Log signin activity
    const activityLog = activityLogRepository.create({ username: user.username, actionType: 'SIGNIN_GOOGLE' });
    await activityLogRepository.save(activityLog);

    // Check if we need to redirect back to another domain (SSO)
    if (state) {
      try {
        const returnUrl = Buffer.from(state as string, 'base64').toString('utf-8');
        if (returnUrl && returnUrl.startsWith('http')) {
          // Generate SSO token for cross-domain redirect
          const ssoToken = generateSSOToken();
          const expiresAt = new Date();
          expiresAt.setSeconds(expiresAt.getSeconds() + SSO_TOKEN_EXPIRY_SECONDS);

          // Store SSO token in database
          const ssoTokenEntity = ssoTokenRepository.create({
            token: ssoToken,
            sessionToken,
            expiresAt,
          });
          await ssoTokenRepository.save(ssoTokenEntity);

          const url = new URL(returnUrl);
          url.search = '';
          url.searchParams.set('ssoToken', ssoToken);
          res.redirect(url.toString());
          return;
        }
      } catch {
        // Invalid state, ignore and redirect to home
      }
    }

    // Redirect to home page
    res.redirect(`${FRONTEND_URL}/home`);
  } catch (error) {
    console.error('Google OAuth error:', error);
    res.redirect(`${FRONTEND_URL}/?error=auth_failed`);
  }
});

export default router;
