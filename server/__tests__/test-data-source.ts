/**
 * Test-specific DataSource - no migration loading, no logging
 * Exports as "AppDataSource" so route files work without changes
 */

import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { User } from '../entities/User.js';
import { ActivityLog } from '../entities/ActivityLog.js';
import { Session } from '../entities/Session.js';
import { EmailVerificationToken } from '../entities/EmailVerificationToken.js';
import { SSOToken } from '../entities/SSOToken.js';
import { Chat } from '../entities/Chat.js';
import { ChatMessage } from '../entities/ChatMessage.js';
import { GeneratedUI } from '../entities/GeneratedUI.js';
import dotenv from 'dotenv';

dotenv.config();

// Exported as AppDataSource so all route imports work unchanged
export const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  username: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'mysignin',
  synchronize: false,
  logging: false,
  entities: [User, ActivityLog, Session, EmailVerificationToken, SSOToken, Chat, ChatMessage, GeneratedUI],
  migrations: [],
});

// Also export as TestDataSource for helpers
export const TestDataSource = AppDataSource;
