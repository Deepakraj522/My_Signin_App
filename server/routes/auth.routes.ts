/**
 * Authentication routes: signup, login, logout
 */

import { Router, Request, Response } from 'express';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { AppDataSource } from '../data-source.js';
import { User } from '../entities/User.js';
import { ActivityLog } from '../entities/ActivityLog.js';
import { Session } from '../entities/Session.js';
import { EmailVerificationToken } from '../entities/EmailVerificationToken.js';
import { sendVerificationEmail } from '../email.js';
import { validatePassword, validateUsername, validateEmail } from '../utils/validation.js';
import { createSession, setSessionCookie, SALT_ROUNDS } from '../utils/session.js';

const router = Router();

// Repositories (initialized after DB connection)
const getRepositories = () => ({
  userRepository: AppDataSource.getRepository(User),
  activityLogRepository: AppDataSource.getRepository(ActivityLog),
  sessionRepository: AppDataSource.getRepository(Session),
  verificationTokenRepository: AppDataSource.getRepository(EmailVerificationToken),
});

// POST /api/signup
router.post('/signup', async (req: Request, res: Response) => {
  const { username, email, password } = req.body;
  const { userRepository, activityLogRepository, verificationTokenRepository } = getRepositories();

  if (!username || !email || !password) {
    res.status(400).json({ error: 'Username, email, and password are required' });
    return;
  }

  // Validate email format
  if (!validateEmail(email)) {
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
      isVerified: false,
    });
    await userRepository.save(user);

    // Generate verification token
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    const verificationToken = verificationTokenRepository.create({
      token,
      userId: user.id,
      expiresAt,
    });
    await verificationTokenRepository.save(verificationToken);

    // Send verification email
    try {
      await sendVerificationEmail(email, token);
      console.log(`Verification email sent to ${email}`);
    } catch (emailError) {
      console.error('Failed to send verification email:', emailError);
    }

    // Log activity
    const activityLog = activityLogRepository.create({ username, actionType: 'SIGNUP' });
    await activityLogRepository.save(activityLog);

    res.status(201).json({
      success: true,
      message: 'User created. Please check your email to verify your account.',
      needsVerification: true,
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// POST /api/login
router.post('/login', async (req: Request, res: Response) => {
  const { username, password } = req.body;
  const { userRepository, activityLogRepository } = getRepositories();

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
        email: user.email,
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

// POST /api/logout
router.post('/logout', async (req: Request, res: Response) => {
  const { sessionRepository } = getRepositories();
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

export default router;
