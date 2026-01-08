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

// Configuration
const COOKIE_DOMAIN = '.deepak.com'; // Shared across all subdomains
const ALLOWED_ORIGINS = [
  'http://deepak-1.deepak.com:3000',
  'http://deepak-2.deepak.com:3001',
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

// Extend Express Request type
declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

// Initialize database and start server
AppDataSource.initialize()
  .then(() => {
    console.log('Database connected');

    const userRepository = AppDataSource.getRepository(User);
    const activityLogRepository = AppDataSource.getRepository(ActivityLog);
    const sessionRepository = AppDataSource.getRepository(Session);

    // Generate session token
    const generateSessionToken = (): string => {
      return crypto.randomBytes(32).toString('hex');
    };

    // Create session
    const createSession = async (user: User): Promise<string> => {
      const token = generateSessionToken();
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + SESSION_EXPIRY_HOURS);

      const session = sessionRepository.create({
        token,
        user,
        userId: user.id,
        expiresAt,
      });
      await sessionRepository.save(session);
      return token;
    };

    // Set session cookie (shared across subdomains)
    const setSessionCookie = (res: Response, token: string) => {
      res.cookie('sessionToken', token, {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        domain: COOKIE_DOMAIN,
        maxAge: SESSION_EXPIRY_HOURS * 60 * 60 * 1000,
      });
    };

    // Clear session cookie
    const clearSessionCookie = (res: Response) => {
      res.clearCookie('sessionToken', { domain: COOKIE_DOMAIN });
    };

    // Auth middleware
    const authMiddleware = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      const token = req.cookies.sessionToken;

      if (!token) {
        res.status(401).json({ error: 'Not authenticated' });
        return;
      }

      try {
        const session = await sessionRepository.findOne({
          where: { token },
          relations: ['user'],
        });

        if (!session) {
          res.status(401).json({ error: 'Invalid session' });
          return;
        }

        if (session.expiresAt < new Date()) {
          await sessionRepository.remove(session);
          res.status(401).json({ error: 'Session expired' });
          return;
        }

        req.user = session.user;
        next();
      } catch (error) {

        console.error('Auth error:', error);
        res.status(500).json({ error: 'Authentication failed' });
      }
    };

    // ==================== ROUTES ====================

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
        if (!user) {
          res.status(401).json({ error: 'Invalid credentials' });
          return;
        }

        const passwordMatch = await bcrypt.compare(password, user.password);
        if (!passwordMatch) {
          res.status(401).json({ error: 'Invalid credentials' });
          return;
        }

        user.lastLogin = new Date();
        await userRepository.save(user);

        const token = await createSession(user);

        const activityLog = activityLogRepository.create({ username, actionType: 'SIGNIN' });
        await activityLogRepository.save(activityLog);

        // Set shared cookie
        setSessionCookie(res, token);

        res.status(200).json({
          success: true,
          user: { id: user.id, username: user.username },
        });
      } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed' });
      }
    });

    // Logout
    app.post('/api/logout', authMiddleware, async (req: Request, res: Response) => {
      const token = req.cookies.sessionToken;

      try {
        await sessionRepository.delete({ token });
        clearSessionCookie(res);
        res.status(200).json({ success: true, message: 'Logged out successfully' });
      } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({ error: 'Logout failed' });
      }
    });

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

        await activityLogRepository.update(
          { username: oldUsername },
          { username: newUsername }
        );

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

        const passwordMatch = await bcrypt.compare(currentPassword, user.password);
        if (!passwordMatch) {
          res.status(401).json({ error: 'Current password is incorrect' });
          return;
        }

        const samePassword = await bcrypt.compare(newPassword, user.password);
        if (samePassword) {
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
