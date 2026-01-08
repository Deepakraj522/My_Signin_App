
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

// CORS configuration to allow cookies
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests from localhost on any port (for development)
    if (!origin || origin.startsWith('http://localhost:')) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}));

app.use(express.json());
app.use(cookieParser());

const SALT_ROUNDS = 10;
const SESSION_EXPIRY_HOURS = 24;

// Extend Express Request type to include user
declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

// Initialize TypeORM and start server
AppDataSource.initialize()
  .then(() => {
    console.log('Database connected with TypeORM');

    const userRepository = AppDataSource.getRepository(User);
    const activityLogRepository = AppDataSource.getRepository(ActivityLog);
    const sessionRepository = AppDataSource.getRepository(Session);

    // Helper function to generate session token
    const generateSessionToken = (): string => {
      return crypto.randomBytes(32).toString('hex');
    };

    // Helper function to create session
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

    // Auth Middleware - validates session token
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

        // Check if session is expired
        if (session.expiresAt < new Date()) {
          // Delete expired session
          await sessionRepository.remove(session);
          res.status(401).json({ error: 'Session expired' });
          return;
        }

        // Attach user to request
        req.user = session.user;
        next();
      } catch (error) {
        console.error('Auth middleware error:', error);
        res.status(500).json({ error: 'Authentication failed' });
      }
    };

    // Signup route (public)
    app.post('/api/signup', async (req: Request, res: Response) => {
      const { username, password } = req.body;

      if (!username || !password) {
        res.status(400).json({ error: 'Username and password are required' });
        return;
      }

      try {
        // Check if username already exists
        const existingUser = await userRepository.findOne({ where: { username } });

        if (existingUser) {
          res.status(409).json({ error: 'Username already exists' });
          return;
        }

        // Hash the password
        const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

        // Create new user
        const user = userRepository.create({
          username,
          password: hashedPassword,
        });
        await userRepository.save(user);

        // Log signup activity
        const activityLog = activityLogRepository.create({
          username,
          actionType: 'SIGNUP',
        });
        await activityLogRepository.save(activityLog);

        res.status(201).json({ success: true, message: 'User created successfully' });
      } catch (error) {
        console.error('Signup error:', error);
        res.status(500).json({ error: 'Failed to create user' });
      }
    });

    // Login route (public) - creates session token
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

        // Update last_login timestamp
        user.lastLogin = new Date();
        await userRepository.save(user);

        // Create session token
        const token = await createSession(user);

        // Log signin activity
        const activityLog = activityLogRepository.create({
          username,
          actionType: 'SIGNIN',
        });
        await activityLogRepository.save(activityLog);

        // Set session token as HTTP-only cookie
        res.cookie('sessionToken', token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge: SESSION_EXPIRY_HOURS * 60 * 60 * 1000, // 24 hours in milliseconds
        });

        res.status(200).json({
          success: true,
          user: {
            id: user.id,
            username: user.username,
          },
        });
      } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Database query failed' });
      }
    });

    // Logout route (protected)
    app.post('/api/logout', authMiddleware, async (req: Request, res: Response) => {
      const token = req.cookies.sessionToken;

      try {
        // Delete the session from database
        await sessionRepository.delete({ token });

        // Clear the cookie
        res.clearCookie('sessionToken');

        res.status(200).json({ success: true, message: 'Logged out successfully' });
      } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({ error: 'Logout failed' });
      }
    });

    // Get current user session (protected) - for checking auth status
    app.get('/api/me', authMiddleware, async (req: Request, res: Response) => {
      res.status(200).json({
        user: {
          id: req.user!.id,
          username: req.user!.username,
          created_at: req.user!.createdAt,
          last_login: req.user!.lastLogin,
        },
      });
    });

    // Get user profile (protected)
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
        console.error('Profile fetch error:', error);
        res.status(500).json({ error: 'Database query failed' });
      }
    });

    // Update username (protected)
    app.put('/api/profile/username', authMiddleware, async (req: Request, res: Response) => {
      const { newUsername } = req.body;

      if (!newUsername) {
        res.status(400).json({ error: 'New username is required' });
        return;
      }

      try {
        // Check if new username already exists
        const existingUser = await userRepository.findOne({ where: { username: newUsername } });

        if (existingUser) {
          res.status(409).json({ error: 'Username already taken' });
          return;
        }

        const oldUsername = req.user!.username;

        // Update user
        req.user!.username = newUsername;
        await userRepository.save(req.user!);

        // Update activity_log entries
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

    // Update password (protected)
    app.put('/api/profile/password', authMiddleware, async (req: Request, res: Response) => {
      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        res.status(400).json({ error: 'Current password and new password are required' });
        return;
      }

      try {
        // Get fresh user data with password
        const user = await userRepository.findOne({ where: { id: req.user!.id } });

        if (!user) {
          res.status(404).json({ error: 'User not found' });
          return;
        }

        // Verify current password
        const passwordMatch = await bcrypt.compare(currentPassword, user.password);

        if (!passwordMatch) {
          res.status(401).json({ error: 'Current password is incorrect' });
          return;
        }

        // Check if new password is same as current password
        const samePassword = await bcrypt.compare(newPassword, user.password);
        if (samePassword) {
          res.status(400).json({ error: 'New password must be different from current password' });
          return;
        }

        // Hash and update new password
        user.password = await bcrypt.hash(newPassword, SALT_ROUNDS);
        await userRepository.save(user);

        res.status(200).json({ success: true, message: 'Password updated successfully' });
      } catch (error) {
        console.error('Password update error:', error);
        res.status(500).json({ error: 'Failed to update password' });
      }
    });

    // Start the server
    app.listen(5000, () => {
      console.log('Server is running on port 5000');
    });
  })
  .catch((error) => {
    console.error('Error connecting to the database:', error);
  });
