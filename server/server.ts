/**
 * Main Express Server
 *
 * Routes are organized in separate files:
 * - routes/auth.routes.ts        - signup, login, logout
 * - routes/verification.routes.ts - email verification
 * - routes/oauth.routes.ts       - Google OAuth
 * - routes/sso.routes.ts         - SSO for cross-domain auth
 * - routes/profile.routes.ts     - profile management
 * - routes/chat.routes.ts        - chat + AI generation
 */

import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { AppDataSource } from './data-source.js';
import { verifyEmailConfig } from './email.js';
import { redis } from './redis.js';

// Import routes
import {
  authRoutes,
  verificationRoutes,
  oauthRoutes,
  ssoRoutes,
  profileRoutes,
  chatRoutes,
} from './routes/index.js';
import { User } from './entities/User.js';

const app = express();

// ==================== SECURITY MIDDLEWARE ====================

// Helmet: Adds various HTTP headers for security
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
  })
);

// Rate limiting: Prevent brute force attacks
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: { error: 'Too many attempts. Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const generalLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 100,
  message: { error: 'Too many requests. Please slow down.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply general rate limit to all requests
app.use(generalLimiter);

// ==================== CORS CONFIGURATION ====================

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://deepak-1.com:3000';
const FRONTEND_URL_2 = process.env.FRONTEND_URL_2 || 'http://deepak-2.com:3001';

const ALLOWED_ORIGINS = [FRONTEND_URL, FRONTEND_URL_2].filter(Boolean);

app.use(
  cors({
    origin: ALLOWED_ORIGINS,
    credentials: true,
  })
);

// ==================== BODY PARSING ====================

app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

// ==================== DATABASE & ROUTES ====================

AppDataSource.initialize()
  .then(async () => {
    console.log('Database connected');

    // Connect Redis
    await redis.connect();

    // Verify email configuration on startup
    verifyEmailConfig();

    // ==================== MOUNT ROUTES ====================

    // Auth routes (with rate limiting)
    app.use('/api', authLimiter, authRoutes);

    // Email verification routes (with rate limiting on resend)
    app.use('/api', verificationRoutes);

    // Google OAuth routes (with rate limiting)
    app.use('/api', authLimiter, oauthRoutes);

    // SSO routes
    app.use('/api', ssoRoutes);

    // Profile routes
    app.use('/api', profileRoutes);

    // Chat routes
    app.use('/api', chatRoutes);

    // ==================== TEST-ONLY ROUTES (dev only) ====================
    if (process.env.NODE_ENV !== 'production') {
      app.post('/api/test/verify-user', async (req, res) => {
        try {
          const { username } = req.body;
          const userRepo = AppDataSource.getRepository(User);
          await userRepo.update({ username }, { isVerified: true });
          res.json({ success: true });
        } catch {
          res.status(500).json({ error: 'Failed to verify user' });
        }
      });
    }

    // ==================== START SERVER ====================

    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Frontend URLs: ${ALLOWED_ORIGINS.join(', ')}`);
    });
  })
  .catch((error) => {
    console.error('Database connection error:', error);
  });
