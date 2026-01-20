import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { User } from './entities/User.js';
import { ActivityLog } from './entities/ActivityLog.js';
import { Session } from './entities/Session.js';
import { EmailVerificationToken } from './entities/EmailVerificationToken.js';
import dotenv from 'dotenv';

dotenv.config();

export const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.MYSQLHOST || process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.MYSQLPORT || process.env.DB_PORT || '3306'),
  username: process.env.MYSQLUSER || process.env.DB_USER || 'root',
  password: process.env.MYSQLPASSWORD || process.env.DB_PASSWORD || '',
  database: process.env.MYSQLDATABASE || process.env.DB_NAME || 'mysignin',
  synchronize: false,
  logging: false,
  entities: [User, ActivityLog, Session, EmailVerificationToken],
  migrations: ['./migrations/*.ts'],
  migrationsTableName: 'migrations',
});
