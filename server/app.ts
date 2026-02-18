/**
 * Express app factory for testing
 * Creates the app WITHOUT helmet, rate limiting, or server.listen()
 * so supertest can use it directly
 */

import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import {
  authRoutes,
  verificationRoutes,
  oauthRoutes,
  ssoRoutes,
  profileRoutes,
  chatRoutes,
} from './routes/index.js';

export function createApp() {
  const app = express();

  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json({ limit: '10kb' }));
  app.use(cookieParser());

  // Mount all routes (no rate limiting for tests)
  app.use('/api', authRoutes);
  app.use('/api', verificationRoutes);
  app.use('/api', oauthRoutes);
  app.use('/api', ssoRoutes);
  app.use('/api', profileRoutes);
  app.use('/api', chatRoutes);

  return app;
}
