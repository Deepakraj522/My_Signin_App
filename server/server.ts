import 'reflect-metadata';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { OAuth2Client } from 'google-auth-library';
import { AppDataSource } from './data-source.js';
import { User } from './entities/User.js';
import { ActivityLog } from './entities/ActivityLog.js';
import { Session } from './entities/Session.js';
import { EmailVerificationToken } from './entities/EmailVerificationToken.js';
import { SSOToken } from './entities/SSOToken.js';
import { Chat } from './entities/Chat.js';
import { ChatMessage } from './entities/ChatMessage.js';
import { GeneratedUI } from './entities/GeneratedUI.js';
import { sendVerificationEmail, verifyEmailConfig } from './email.js';
import { getSystemPrompt } from './lib/system-prompt.js';

const app = express();

// ==================== SECURITY MIDDLEWARE ====================

// Helmet: Adds various HTTP headers for security
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
}));

// Rate limiting: Prevent brute force attacks
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Max 100 login/signup attempts per 15 minutes per IP (increased for testing)
  message: { error: 'Too many attempts. Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const generalLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 100, // Max 100 requests per minute per IP
  message: { error: 'Too many requests. Please slow down.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply general rate limit to all requests
app.use(generalLimiter);

// Frontend URLs from environment (for production deployment)
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://deepak-1.com:3000';
const FRONTEND_URL_2 = process.env.FRONTEND_URL_2 || 'http://deepak-2.com:3001';

// Two separate domains (like google.com and youtube.com)
const ALLOWED_ORIGINS = [
  FRONTEND_URL,
  FRONTEND_URL_2,
].filter(Boolean);

// CORS configuration
app.use(cors({
  origin: ALLOWED_ORIGINS,
  credentials: true,
}));

app.use(express.json({ limit: '10kb' })); // Limit payload size
app.use(cookieParser());

const SALT_ROUNDS = 10;
const SESSION_EXPIRY_HOURS = 24;
const SSO_TOKEN_EXPIRY_SECONDS = 60;

// Google OAuth configuration
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID!;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET!;
const GOOGLE_CALLBACK_URL = process.env.GOOGLE_CALLBACK_URL || 'http://deepak-1.com:5000/api/auth/google/callback';
const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_CALLBACK_URL);

// Extend Express Request type
declare global {
  namespace Express {
    interface Request {
      user?: User;
      sessionToken?: string;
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
    const verificationTokenRepository = AppDataSource.getRepository(EmailVerificationToken);
    const ssoTokenRepository = AppDataSource.getRepository(SSOToken);

    // Verify email configuration on startup
    verifyEmailConfig();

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
    const isProduction = process.env.NODE_ENV === 'production';
    const setSessionCookie = (res: Response, token: string) => {
      res.cookie('sessionToken', token, {
        httpOnly: true,
        secure: isProduction,  // true for HTTPS in production, false for HTTP in dev
        sameSite: isProduction ? 'none' : 'lax',  // 'none' required for cross-site cookies with secure:true
        maxAge: SESSION_EXPIRY_HOURS * 60 * 60 * 1000,
      });
    };

    // Auth middleware - accepts token from cookie OR request body (for cross-site requests)
    const authMiddleware = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      // Try cookie first, then request body (for cross-site where cookie not sent due to sameSite:lax)
      const token = req.cookies?.sessionToken || req.body?.sessionToken;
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
        req.sessionToken = token;  // Store token for returning to client
        next();
      } catch (error) {
        console.error('Auth error:', error);
        res.status(500).json({ error: 'Authentication failed' });
      }
    };

    // ==================== AUTH ROUTES ====================

    // Password validation helper
    const validatePassword = (password: string): { valid: boolean; error?: string } => {
      if (password.length < 8) {
        return { valid: false, error: 'Password must be at least 8 characters long' };
      }
      if (!/[A-Z]/.test(password)) {
        return { valid: false, error: 'Password must contain at least one uppercase letter' };
      }
      if (!/[a-z]/.test(password)) {
        return { valid: false, error: 'Password must contain at least one lowercase letter' };
      }
      if (!/[0-9]/.test(password)) {
        return { valid: false, error: 'Password must contain at least one number' };
      }
      return { valid: true };
    };

    // Username validation helper
    const validateUsername = (username: string): { valid: boolean; error?: string } => {
      if (username.length < 3 || username.length > 30) {
        return { valid: false, error: 'Username must be 3-30 characters long' };
      }
      if (!/^[a-zA-Z0-9_]+$/.test(username)) {
        return { valid: false, error: 'Username can only contain letters, numbers, and underscores' };
      }
      return { valid: true };
    };

    // Signup - with rate limiting and email verification
    app.post('/api/signup', authLimiter, async (req: Request, res: Response) => {
      const { username, email, password } = req.body;
      if (!username || !email || !password) {
        res.status(400).json({ error: 'Username, email, and password are required' });
        return;
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        res.status(400).json({ error: 'Invalid email format' });
        return;
      }

      // Validate username
      const usernameValidation = validateUsername(username);
      if (!usernameValidation.valid) {
        res.status(400).json({ error: usernameValidation.error });
        return;
      }

      // Validate password strength
      const passwordValidation = validatePassword(password);
      if (!passwordValidation.valid) {
        res.status(400).json({ error: passwordValidation.error });
        return;
      }

      try {
        // Check if username exists
        const existingUser = await userRepository.findOne({ where: { username } });
        if (existingUser) {
          res.status(409).json({ error: 'Username already exists' });
          return;
        }

        // Check if email exists
        const existingEmail = await userRepository.findOne({ where: { email } });
        if (existingEmail) {
          res.status(409).json({ error: 'Email already exists' });
          return;
        }

        // Create user with isVerified = false
        const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
        const user = userRepository.create({
          username,
          email,
          password: hashedPassword,
          isVerified: false
        });
        await userRepository.save(user);

        // Generate verification token
        const token = crypto.randomBytes(32).toString('hex');
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

        const verificationToken = verificationTokenRepository.create({
          token,
          userId: user.id,
          expiresAt
        });
        await verificationTokenRepository.save(verificationToken);

        // Send verification email
        try {
          await sendVerificationEmail(email, token);
          console.log(`Verification email sent to ${email}`);
        } catch (emailError) {
          console.error('Failed to send verification email:', emailError);
          // Still create the user, they can request resend later
        }

        // Log activity
        const activityLog = activityLogRepository.create({ username, actionType: 'SIGNUP' });
        await activityLogRepository.save(activityLog);

        res.status(201).json({
          success: true,
          message: 'User created. Please check your email to verify your account.',
          needsVerification: true
        });
      } catch (error) {
        console.error('Signup error:', error);
        res.status(500).json({ error: 'Failed to create user' });
      }
    });

    // Login - with rate limiting
    app.post('/api/login', authLimiter, async (req: Request, res: Response) => {
      const { username, password } = req.body;

      try {
        const user = await userRepository.findOne({ where: { username } });

        // Check if user exists and has a password (Google users don't have passwords)
        if (!user || !user.password) {
          res.status(401).json({ error: 'Invalid credentials' });
          return;
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
          res.status(401).json({ error: 'Invalid credentials' });
          return;
        }

        // Check if email is verified
        if (!user.isVerified) {
          res.status(403).json({
            error: 'Please verify your email before logging in',
            needsVerification: true,
            email: user.email
          });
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

    // ==================== EMAIL VERIFICATION ROUTES ====================

    // Verify email - user clicks link from email
    app.get('/api/verify-email', async (req: Request, res: Response) => {
      const { token } = req.query;

      if (!token) {
        res.redirect(`${FRONTEND_URL}/?error=invalid_token`);
        return;
      }

      try {
        // Find token in database
        const verificationToken = await verificationTokenRepository.findOne({
          where: { token: token as string },
          relations: ['user']
        });

        // Check if token exists
        if (!verificationToken) {
          res.redirect(`${FRONTEND_URL}/?error=invalid_token`);
          return;
        }

        // Check if token is expired
        if (verificationToken.expiresAt < new Date()) {
          // Delete expired token
          await verificationTokenRepository.delete(verificationToken.id);
          res.redirect(`${FRONTEND_URL}/?error=token_expired`);
          return;
        }

        // Mark user as verified
        await userRepository.update(verificationToken.userId, { isVerified: true });

        // Delete the token (one-time use)
        await verificationTokenRepository.delete(verificationToken.id);

        // Log activity
        const activityLog = activityLogRepository.create({
          username: verificationToken.user.username,
          actionType: 'EMAIL_VERIFIED'
        });
        await activityLogRepository.save(activityLog);

        console.log(`Email verified for user: ${verificationToken.user.username}`);

        // Redirect to login page with success message
        res.redirect(`${FRONTEND_URL}/?verified=true`);
      } catch (error) {
        console.error('Email verification error:', error);
        res.redirect(`${FRONTEND_URL}/?error=verification_failed`);
      }
    });

    // Resend verification email
    app.post('/api/resend-verification', authLimiter, async (req: Request, res: Response) => {
      const { email } = req.body;

      if (!email) {
        res.status(400).json({ error: 'Email is required' });
        return;
      }

      try {
        // Find user by email
        const user = await userRepository.findOne({ where: { email } });

        // Don't reveal if email exists or not (security)
        if (!user) {
          res.json({ message: 'If the email exists, a verification link will be sent' });
          return;
        }

        // Check if already verified
        if (user.isVerified) {
          res.json({ message: 'Email is already verified. You can login now.' });
          return;
        }

        // Delete any existing tokens for this user
        await verificationTokenRepository.delete({ userId: user.id });

        // Generate new token
        const token = crypto.randomBytes(32).toString('hex');
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

        const verificationToken = verificationTokenRepository.create({
          token,
          userId: user.id,
          expiresAt
        });
        await verificationTokenRepository.save(verificationToken);

        // Send verification email
        await sendVerificationEmail(email, token);
        console.log(`Verification email resent to ${email}`);

        res.json({ message: 'If the email exists, a verification link will be sent' });
      } catch (error) {
        console.error('Resend verification error:', error);
        res.status(500).json({ error: 'Failed to resend verification email' });
      }
    });

    // ==================== GOOGLE OAUTH ROUTES ====================

    // Step 1: Redirect to Google login page - with rate limiting
    app.get('/api/auth/google', authLimiter, (req: Request, res: Response) => {
      const returnUrl = req.query.returnUrl as string | undefined;

      // Store returnUrl in state parameter for cross-domain SSO
      const state = returnUrl ? Buffer.from(returnUrl).toString('base64') : '';

      const authUrl = googleClient.generateAuthUrl({
        access_type: 'offline',
        scope: ['openid', 'email', 'profile'],
        state: state,
        prompt: 'select_account',  // Always show account picker
      });

      res.redirect(authUrl);
    });

    // Step 2: Google redirects back here with authorization code
    app.get('/api/auth/google/callback', async (req: Request, res: Response) => {
      const { code, state } = req.query;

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
            // Ensure unique username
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

        // Redirect to home page (AI chat)
        res.redirect(`${FRONTEND_URL}/home`);
      } catch (error) {
        console.error('Google OAuth error:', error);
        res.redirect(`${FRONTEND_URL}/?error=auth_failed`);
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
      // Get session token from cookie or request body (for cross-site requests)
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

        // Cleanup expired tokens periodically (delete tokens older than 5 minutes)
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

    // Validate SSO token and set cookie for this domain (using GET to work with sameSite: lax)
    app.get('/api/sso/validate', async (req: Request, res: Response) => {
      const ssoToken = req.query.ssoToken as string;
      if (!ssoToken) {
        res.status(400).json({ error: 'SSO token required' });
        return;
      }

      try {
        // Find token in database
        const tokenData = await ssoTokenRepository.findOne({ where: { token: ssoToken } });

        if (!tokenData || tokenData.expiresAt < new Date()) {
          // Delete expired token if exists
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
          sessionToken: req.sessionToken,  // Return token for localStorage storage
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

        // Google users cannot change password (they don't have one)
        if (user.authProvider === 'google' || !user.password) {
          res.status(400).json({ error: 'Google users cannot change password. Please use Google to sign in.' });
          return;
        }

        const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
        if (!isCurrentPasswordValid) {
          res.status(401).json({ error: 'Current password is incorrect' });
          return;
        }

        const isSamePassword = await bcrypt.compare(newPassword, user.password);
        if (isSamePassword) {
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

    // ==================== AI CHAT ROUTES ====================

    // OpenRouter configuration
    const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';
    const AI_MODEL = 'tngtech/deepseek-r1t2-chimera:free';

    // Types for AI chat
    interface ChatMessage {
      role: 'user' | 'assistant' | 'system';
      content: string;
    }

    interface UIDocument {
      page: {
        title: string;
        theme: string;
        background: string;
      };
      blocks: Array<{
        id: string;
        type: string;
        [key: string]: unknown;
      }>;
    }

    // Parse AI response - remove thinking tags, markdown, extract JSON
    const parseAIResponse = (content: string): UIDocument | null => {
      try {
        let jsonString = content;

        // Step 1: Remove thinking/reasoning tags
        jsonString = jsonString
          .replace(/<think>[\s\S]*?<\/think>/gi, '')
          .replace(/<reasoning>[\s\S]*?<\/reasoning>/gi, '')
          .replace(/<thoughts>[\s\S]*?<\/thoughts>/gi, '')
          .replace(/<output>[\s\S]*?<\/output>/gi, '')
          .trim();

        // Step 2: Remove markdown code block wrapper
        const jsonMatch = jsonString.match(/```(?:json)?\s*([\s\S]*?)```/);
        if (jsonMatch && jsonMatch[1]) {
          jsonString = jsonMatch[1].trim();
        }

        // Step 3: Find the JSON object (starts with {"page")
        const pageMatch = jsonString.match(/\{\s*"page"/);
        if (pageMatch && pageMatch.index !== undefined) {
          jsonString = jsonString.slice(pageMatch.index);
        }

        // Step 4: Find first { and last }
        const firstBrace = jsonString.indexOf('{');
        const lastBrace = jsonString.lastIndexOf('}');
        if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
          jsonString = jsonString.slice(firstBrace, lastBrace + 1);
        }

        // Step 5: Fix common JSON issues (trailing commas)
        jsonString = jsonString.replace(/,(\s*[}\]])/g, '$1');

        // Step 6: Parse JSON
        const parsed = JSON.parse(jsonString) as UIDocument;
        return parsed;

      } catch (error) {
        console.error('JSON parse error:', error);
        return null;
      }
    };

    // Chat endpoint - generates UI from user prompt
    app.post('/api/chat', authMiddleware, async (req: Request, res: Response) => {
      const { messages } = req.body as { messages: ChatMessage[] };

      // Validate input
      if (!messages || !Array.isArray(messages)) {
        res.status(400).json({ success: false, error: 'Messages array is required' });
        return;
      }

      // Get API key
      const apiKey = process.env.OPENROUTER_API_KEY;
      if (!apiKey) {
        res.status(500).json({ success: false, error: 'OpenRouter API key not configured' });
        return;
      }

      try {
        // Build messages array with system prompt
        const systemMessage: ChatMessage = {
          role: 'system',
          content: getSystemPrompt()
        };

        const apiMessages = [
          systemMessage,
          ...messages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        ];

        // Create timeout controller (60 seconds)
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 60000);

        // Call OpenRouter API
        const response = await fetch(OPENROUTER_API_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
            'HTTP-Referer': process.env.FRONTEND_URL || 'http://localhost:3000',
            'X-Title': 'UIBuilder',
          },
          body: JSON.stringify({
            model: AI_MODEL,
            messages: apiMessages,
            temperature: 0.7,
            max_tokens: 4096,
            top_p: 0.9,
          }),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        // Check for API errors
        if (!response.ok) {
          const errorText = await response.text().catch(() => 'Unknown error');
          console.error('OpenRouter API error:', response.status, errorText);
          res.status(200).json({
            success: false,
            error: `AI service error (${response.status})`,
          });
          return;
        }

        // Parse response
        const data = await response.json() as {
          choices?: Array<{
            message?: {
              content?: string;
            };
          }>;
        };
        const rawContent = data.choices?.[0]?.message?.content || '';

        if (!rawContent) {
          res.status(200).json({
            success: false,
            error: 'No response from AI',
          });
          return;
        }

        // Parse the JSON from AI response
        const uiDocument = parseAIResponse(rawContent);

        if (!uiDocument) {
          console.error('Failed to parse AI response:', rawContent.substring(0, 500));
          res.status(200).json({
            success: false,
            error: 'Failed to parse AI response',
            rawResponse: rawContent.substring(0, 1000),
          });
          return;
        }

        // Validate required structure
        if (!uiDocument.page || !uiDocument.blocks || !Array.isArray(uiDocument.blocks)) {
          res.status(200).json({
            success: false,
            error: 'Invalid UI structure from AI',
          });
          return;
        }

        // Success!
        res.status(200).json({
          success: true,
          ui: uiDocument,
        });

      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
          res.status(200).json({
            success: false,
            error: 'AI request timed out. Please try again.',
          });
          return;
        }

        console.error('Chat API error:', error);
        res.status(500).json({
          success: false,
          error: 'Internal server error',
        });
      }
    });

    // ==================== CHAT ROUTES ====================

    const chatRepository = AppDataSource.getRepository(Chat);
    const chatMessageRepository = AppDataSource.getRepository(ChatMessage);
    const generatedUIRepository = AppDataSource.getRepository(GeneratedUI);

    // Get all chats for user
    app.get('/api/chats', authMiddleware, async (req: Request, res: Response) => {
      try {
        const chats = await chatRepository.find({
          where: { userId: req.user!.id },
          order: { updatedAt: 'DESC' },
          select: ['id', 'title', 'createdAt', 'updatedAt'],
        });
        res.json({ success: true, chats });
      } catch (error) {
        console.error('Get chats error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch chats' });
      }
    });

    // Create new chat
    app.post('/api/chats', authMiddleware, async (req: Request, res: Response) => {
      try {
        const chat = chatRepository.create({
          userId: req.user!.id,
          title: 'New Chat',
        });
        await chatRepository.save(chat);
        res.json({ success: true, chat });
      } catch (error) {
        console.error('Create chat error:', error);
        res.status(500).json({ success: false, error: 'Failed to create chat' });
      }
    });

    // Get single chat with messages and latest UI
    app.get('/api/chats/:chatId', authMiddleware, async (req: Request, res: Response) => {
      try {
        const chatId = parseInt(req.params.chatId || '0');

        const chat = await chatRepository.findOne({
          where: { id: chatId, userId: req.user!.id },
        });

        if (!chat) {
          res.status(404).json({ success: false, error: 'Chat not found' });
          return;
        }

        const messages = await chatMessageRepository.find({
          where: { chatId },
          order: { createdAt: 'ASC' },
        });

        const latestUI = await generatedUIRepository.findOne({
          where: { chatId },
          order: { createdAt: 'DESC' },
        });

        let parsedUI = null;
        if (latestUI) {
          try {
            parsedUI = JSON.parse(latestUI.uiDocument);
            console.log('Parsed UI from database:', JSON.stringify(parsedUI).slice(0, 200));
          } catch (parseErr) {
            console.error('Failed to parse stored UI:', parseErr);
          }
        }

        res.json({
          success: true,
          chat,
          messages,
          ui: parsedUI,
        });
      } catch (error) {
        console.error('Get chat error:', error);
        res.status(500).json({ success: false, error: 'Failed to fetch chat' });
      }
    });

    // Delete chat
    app.delete('/api/chats/:chatId', authMiddleware, async (req: Request, res: Response) => {
      try {
        const chatId = parseInt(req.params.chatId || '0');

        const chat = await chatRepository.findOne({
          where: { id: chatId, userId: req.user!.id },
        });

        if (!chat) {
          res.status(404).json({ success: false, error: 'Chat not found' });
          return;
        }

        await chatRepository.remove(chat);
        res.json({ success: true });
      } catch (error) {
        console.error('Delete chat error:', error);
        res.status(500).json({ success: false, error: 'Failed to delete chat' });
      }
    });

    // Add message to chat and get AI response
    app.post('/api/chats/:chatId/messages', authMiddleware, async (req: Request, res: Response) => {
      console.log('=== MESSAGE REQUEST RECEIVED ===');
      console.log('Chat ID:', req.params.chatId);
      console.log('User:', req.user?.username);
      try {
        const chatId = parseInt(req.params.chatId || '0');
        const { content } = req.body;

        if (!content) {
          res.status(400).json({ success: false, error: 'Message content is required' });
          return;
        }

        const chat = await chatRepository.findOne({
          where: { id: chatId, userId: req.user!.id },
        });

        if (!chat) {
          res.status(404).json({ success: false, error: 'Chat not found' });
          return;
        }

        // Save user message
        const userMessage = chatMessageRepository.create({
          chatId,
          role: 'user',
          content,
        });
        await chatMessageRepository.save(userMessage);

        // Get previous messages for context
        const previousMessages = await chatMessageRepository.find({
          where: { chatId },
          order: { createdAt: 'ASC' },
        });

        // Call AI API
        const apiKey = process.env.OPENROUTER_API_KEY;
        if (!apiKey) {
          res.status(500).json({ success: false, error: 'AI service not configured' });
          return;
        }

        const systemMessage = { role: 'system', content: getSystemPrompt() };
        const apiMessages = [
          systemMessage,
          ...previousMessages.map(m => ({ role: m.role, content: m.content })),
        ];

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 120000);

        console.log('Calling OpenRouter API with', apiMessages.length, 'messages');

        const aiResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
            'HTTP-Referer': FRONTEND_URL,
            'X-Title': 'ChampAI',
          },
          body: JSON.stringify({
            model: 'tngtech/deepseek-r1t2-chimera:free',
            messages: apiMessages,
            temperature: 0.7,
            max_tokens: 4096,
          }),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!aiResponse.ok) {
          const errorText = await aiResponse.text();
          console.error('AI API error status:', aiResponse.status);
          console.error('AI API error response:', errorText);

          // Try to parse error for more specific message
          let errorMessage = 'Provider returned error';
          try {
            const errorJson = JSON.parse(errorText);
            if (errorJson.error?.message) {
              errorMessage = errorJson.error.message;
            }
          } catch {
            // Keep default error message
          }

          // Still return the saved user message so frontend can update properly
          res.status(200).json({
            success: false,
            error: errorMessage,
            message: userMessage,  // Return the saved user message
          });
          return;
        }

        const aiData = await aiResponse.json() as { choices?: Array<{ message?: { content?: string; reasoning?: string } }>, error?: { message?: string } };
        console.log('AI API Response:', JSON.stringify(aiData, null, 2).slice(0, 500));

        if (aiData.error) {
          console.error('AI API returned error:', aiData.error);
          res.status(200).json({
            success: false,
            error: aiData.error.message || 'AI returned an error',
            message: userMessage,  // Return the saved user message
          });
          return;
        }

        // Check both content and reasoning fields (some models put output in reasoning)
        const rawContent = aiData.choices?.[0]?.message?.content || aiData.choices?.[0]?.message?.reasoning || '';
        console.log('Raw AI content length:', rawContent.length);
        console.log('Raw AI content preview:', rawContent.slice(0, 300));

        // Parse JSON from AI response
        let uiDocument = null;
        let parseError = null;

        try {
          let jsonString = rawContent;
          jsonString = jsonString.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
          jsonString = jsonString.replace(/<reasoning>[\s\S]*?<\/reasoning>/gi, '').trim();

          const jsonMatch = jsonString.match(/```(?:json)?\s*([\s\S]*?)```/);
          if (jsonMatch && jsonMatch[1]) {
            jsonString = jsonMatch[1].trim();
          }

          const pageMatch = jsonString.match(/\{\s*"page"/);
          if (pageMatch && pageMatch.index !== undefined) {
            jsonString = jsonString.slice(pageMatch.index);
          }

          const firstBrace = jsonString.indexOf('{');
          const lastBrace = jsonString.lastIndexOf('}');
          if (firstBrace !== -1 && lastBrace !== -1) {
            jsonString = jsonString.slice(firstBrace, lastBrace + 1);
          }

          jsonString = jsonString.replace(/,(\s*[}\]])/g, '$1');
          uiDocument = JSON.parse(jsonString);

          if (!uiDocument.page || !uiDocument.blocks) {
            parseError = 'Invalid UI structure';
            uiDocument = null;
          }
        } catch (e) {
          parseError = 'Failed to parse AI response';
          console.error('Parse error:', e);
          console.error('Attempted to parse:', rawContent.slice(0, 500));
        }

        // Save assistant message
        const assistantMessage = chatMessageRepository.create({
          chatId,
          role: 'assistant',
          content: uiDocument
            ? "Here's your design! Click on any element to edit it, or describe changes you'd like."
            : `Sorry, I couldn't generate the UI: ${parseError}`,
        });
        await chatMessageRepository.save(assistantMessage);

        // Save generated UI if successful
        if (uiDocument) {
          const generatedUI = generatedUIRepository.create({
            chatId,
            title: uiDocument.page?.title || 'Untitled',
            uiDocument: JSON.stringify(uiDocument),
          });
          await generatedUIRepository.save(generatedUI);

          // Update chat title
          if (chat.title === 'New Chat' && uiDocument.page?.title) {
            chat.title = uiDocument.page.title;
            await chatRepository.save(chat);
          }
        }

        // Update chat timestamp
        chat.updatedAt = new Date();
        await chatRepository.save(chat);

        res.json({
          success: !!uiDocument,
          message: assistantMessage,
          ui: uiDocument,
          error: parseError,
        });

      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
          res.status(200).json({ success: false, error: 'AI request timed out' });
          return;
        }
        console.error('Chat message error:', error);
        res.status(500).json({ success: false, error: 'Failed to process message' });
      }
    });

    // Start server
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error('Database connection error:', error);
  });