import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { User } from './entities/User.js';
import { ActivityLog } from './entities/ActivityLog.js';
import { Session } from './entities/Session.js';
import { EmailVerificationToken } from './entities/EmailVerificationToken.js';
import { SSOToken } from './entities/SSOToken.js';
import { Chat } from './entities/Chat.js';
import { ChatMessage } from './entities/ChatMessage.js';
import { GeneratedUI } from './entities/GeneratedUI.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

// Get the directory name for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Determine if we're running compiled JS or TypeScript
const isProduction = process.env.NODE_ENV === 'production';
const migrationsPath = isProduction
  ? path.join(__dirname, 'migrations', '*.js')
  : path.join(__dirname, 'migrations', '*.ts');

export const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.MYSQLHOST || process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.MYSQLPORT || process.env.DB_PORT || '3306'),
  username: process.env.MYSQLUSER || process.env.DB_USER || 'root',
  password: process.env.MYSQLPASSWORD || process.env.DB_PASSWORD || '',
  database: process.env.MYSQLDATABASE || process.env.DB_NAME || 'mysignin',
  synchronize: false,
  logging: process.env.NODE_ENV !== 'production',
  entities: [User, ActivityLog, Session, EmailVerificationToken, SSOToken, Chat, ChatMessage, GeneratedUI],
  migrations: [migrationsPath],
  migrationsTableName: 'migrations',
});
