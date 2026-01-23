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
import { sendVerificationEmail, verifyEmailConfig } from './email.js';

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
            // Invalid state, ignore and redirect to profile
          }
        }

        // Redirect to profile page
        res.redirect(`${FRONTEND_URL}/profile`);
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

    // Start server
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error('Database connection error:', error);
  });