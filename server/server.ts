import 'reflect-metadata';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { AppDataSource } from './data-source.js';
import { User } from './entities/User.js';
import { ActivityLog } from './entities/ActivityLog.js';
import { Session } from './entities/Session.js';

const app = express();

// Two separate domains (like google.com and youtube.com)
const ALLOWED_ORIGINS = [
  'http://deepak-1.com:3000',
  'http://deepak-2.com:3001',
];

// CORS configuration
app.use(cors({
  origin: ALLOWED_ORIGINS,
  credentials: true,
}));

app.use(express.json());
app.use(cookieParser());

const SALT_ROUNDS = 10;
const SESSION_EXPIRY_HOURS = 24;
const SSO_TOKEN_EXPIRY_SECONDS = 60;

// SSO tokens store (one-time tokens for cross-domain auth)
const ssoTokens = new Map<string, { sessionToken: string; expiresAt: Date }>();

// Extend Express Request type
declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

// Initialize database  Line: 211-226  Line: 211-226
AppDataSource.initialize()
  .then(() => {
    console.log('Database connected');

    const userRepository = AppDataSource.getRepository(User);
    const activityLogRepository = AppDataSource.getRepository(ActivityLog);
    const sessionRepository = AppDataSource.getRepository(Session);

    // Generate tokens
    const generateSessionToken = (): string => crypto.randomBytes(32).toString('hex');
    const generateSSOToken = (): string => crypto.randomBytes(16).toString('hex');

    // Create session
    const createSession = async (user: User): Promise<string> => {
      const token = generateSessionToken();
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + SESSION_EXPIRY_HOURS);

      const session = sessionRepository.create({ token, user, userId: user.id, expiresAt });
      await sessionRepository.save(session);
      return token;
    };

    // Set cookie (domain-specific, NOT shared)
    const setSessionCookie = (res: Response, token: string) => {
      res.cookie('sessionToken', token, {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',  // Works for same-site requests
        maxAge: SESSION_EXPIRY_HOURS * 60 * 60 * 1000,
      });
    };

    // Auth middleware
    const authMiddleware = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      const token = req.cookies.sessionToken;
      if (!token) {
        res.status(401).json({ error: 'Not authenticated' });
        return;
      }

      try {
        const session = await sessionRepository.findOne({ where: { token }, relations: ['user'] });
        if (!session || session.expiresAt < new Date()) {
          if (session) await sessionRepository.remove(session);
          res.status(401).json({ error: 'Session invalid or expired' });
          return;
        }
        req.user = session.user;
        next();
      } catch (error) {
        console.error('Auth error:', error);
        res.status(500).json({ error: 'Authentication failed' });
      }
    };

    // ==================== AUTH ROUTES ====================

    // Signup
    app.post('/api/signup', async (req: Request, res: Response) => {
      const { username, password } = req.body;
      if (!username || !password) {
        res.status(400).json({ error: 'Username and password are required' });
        return;
      }

      try {
        const existingUser = await userRepository.findOne({ where: { username } });
        if (existingUser) {
          res.status(409).json({ error: 'Username already exists' });
          return;
        }

        const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
        const user = userRepository.create({ username, password: hashedPassword });
        await userRepository.save(user);

        const activityLog = activityLogRepository.create({ username, actionType: 'SIGNUP' });
        await activityLogRepository.save(activityLog);

        res.status(201).json({ success: true, message: 'User created successfully' });
      } catch (error) {
        console.error('Signup error:', error);
        res.status(500).json({ error: 'Failed to create user' });
      }
    });

    // Login
    app.post('/api/login', async (req: Request, res: Response) => {
      const { username, password } = req.body;

      try {
        const user = await userRepository.findOne({ where: { username } });
        if (!user || !(await bcrypt.compare(password, user.password))) {
          res.status(401).json({ error: 'Invalid credentials' });
          return;
        }

        user.lastLogin = new Date();
        await userRepository.save(user);

        const token = await createSession(user);

        const activityLog = activityLogRepository.create({ username, actionType: 'SIGNIN' });
        await activityLogRepository.save(activityLog);

        setSessionCookie(res, token);

        res.status(200).json({
          success: true,
          sessionToken: token,
          user: { id: user.id, username: user.username },
        });
      } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed' });
      }
    });

    // Logout - accepts token from cookie OR request body (for cross-site requests)
    app.post('/api/logout', async (req: Request, res: Response) => {
      // Try cookie first, then request body (for cross-site where cookie not sent)
      const token = req.cookies.sessionToken || req.body.sessionToken;

      if (!token) {
        res.status(400).json({ error: 'No session token provided' });
        return;
      }

      try {
        await sessionRepository.delete({ token });
        res.clearCookie('sessionToken');
        res.status(200).json({ success: true, message: 'Logged out successfully' });
      } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({ error: 'Logout failed' });
      }
    });

    // ==================== SSO ROUTES ====================

    // Check if user is authenticated on this domain
    app.get('/api/sso/check', async (req: Request, res: Response) => {
      const token = req.cookies.sessionToken;
      if (!token) {
        res.status(200).json({ authenticated: false });
        return;
      }

      try {
        const session = await sessionRepository.findOne({ where: { token }, relations: ['user'] });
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

    // Generate SSO token (called from domain where user is logged in)
    app.post('/api/sso/generate', authMiddleware, async (req: Request, res: Response) => {
      const sessionToken = req.cookies.sessionToken;
      const ssoToken = generateSSOToken();

      const expiresAt = new Date();
      expiresAt.setSeconds(expiresAt.getSeconds() + SSO_TOKEN_EXPIRY_SECONDS);

      ssoTokens.set(ssoToken, { sessionToken, expiresAt });

      // Cleanup expired tokens
      for (const [token, data] of ssoTokens.entries()) {
        if (data.expiresAt < new Date()) ssoTokens.delete(token);
      }

      res.status(200).json({ success: true, ssoToken });
    });

    // Validate SSO token and set cookie for this domain (using GET to work with sameSite: lax)
    app.get('/api/sso/validate', async (req: Request, res: Response) => {
      const ssoToken = req.query.ssoToken as string;
      if (!ssoToken) {
        res.status(400).json({ error: 'SSO token required' });
        return;
      }

      const tokenData = ssoTokens.get(ssoToken);
      if (!tokenData || tokenData.expiresAt < new Date()) {
        ssoTokens.delete(ssoToken);
        res.status(401).json({ error: 'Invalid or expired SSO token' });
        return;
      }

      ssoTokens.delete(ssoToken); // One-time use

      try {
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

        // Return full user profile data so frontend doesn't need another API call
        // Also return sessionToken for cross-site logout (cookie won't work cross-site)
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

    // ==================== PROFILE ROUTES ====================

    // Get profile
    app.get('/api/profile', authMiddleware, async (req: Request, res: Response) => {
      try {
        const user = await userRepository.findOne({
          where: { id: req.user!.id },
          select: ['id', 'username', 'createdAt', 'lastLogin'],
        });

        if (!user) {
          res.status(404).json({ error: 'User not found' });
          return;
        }

        res.status(200).json({
          user: {
            id: user.id,
            username: user.username,
            created_at: user.createdAt,
            last_login: user.lastLogin,
          },
        });
      } catch (error) {
        console.error('Profile error:', error);
        res.status(500).json({ error: 'Failed to fetch profile' });
      }
    });

    // Update username
    app.put('/api/profile/username', authMiddleware, async (req: Request, res: Response) => {
      const { newUsername } = req.body;
      if (!newUsername) {
        res.status(400).json({ error: 'New username is required' });
        return;
      }

      try {
        const existingUser = await userRepository.findOne({ where: { username: newUsername } });
        if (existingUser) {
          res.status(409).json({ error: 'Username already taken' });
          return;
        }

        const oldUsername = req.user!.username;
        req.user!.username = newUsername;
        await userRepository.save(req.user!);

        await activityLogRepository.update({ username: oldUsername }, { username: newUsername });

        res.status(200).json({ success: true, message: 'Username updated successfully' });
      } catch (error) {
        console.error('Username update error:', error);
        res.status(500).json({ error: 'Failed to update username' });
      }
    });

    // Update password
    app.put('/api/profile/password', authMiddleware, async (req: Request, res: Response) => {
      const { currentPassword, newPassword } = req.body;
      if (!currentPassword || !newPassword) {
        res.status(400).json({ error: 'Current and new password are required' });
        return;
      }

      try {
        const user = await userRepository.findOne({ where: { id: req.user!.id } });
        if (!user) {
          res.status(404).json({ error: 'User not found' });
          return;
        }

        if (!(await bcrypt.compare(currentPassword, user.password))) {
          res.status(401).json({ error: 'Current password is incorrect' });
          return;
        }

        if (await bcrypt.compare(newPassword, user.password)) {
          res.status(400).json({ error: 'New password must be different' });
          return;
        }

        user.password = await bcrypt.hash(newPassword, SALT_ROUNDS);
        await userRepository.save(user);

        res.status(200).json({ success: true, message: 'Password updated successfully' });
      } catch (error) {
        console.error('Password update error:', error);
        res.status(500).json({ error: 'Failed to update password' });
      }
    });

    // Start server
    app.listen(5000, () => {
      console.log('Server running on port 5000');
    });
  })
  .catch((error) => {
    console.error('Database connection error:', error);
  });