/**
 * Email verification routes
 */

import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { AppDataSource } from '../data-source.js';
import { User } from '../entities/User.js';
import { ActivityLog } from '../entities/ActivityLog.js';
import { EmailVerificationToken } from '../entities/EmailVerificationToken.js';
import { sendVerificationEmail } from '../email.js';

const router = Router();

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://deepak-1.com:3000';

// Repositories
const getRepositories = () => ({
  userRepository: AppDataSource.getRepository(User),
  activityLogRepository: AppDataSource.getRepository(ActivityLog),
  verificationTokenRepository: AppDataSource.getRepository(EmailVerificationToken),
});

// GET /api/verify-email - user clicks link from email
router.get('/verify-email', async (req: Request, res: Response) => {
  const { token } = req.query;
  const { userRepository, activityLogRepository, verificationTokenRepository } = getRepositories();

  if (!token) {
    res.redirect(`${FRONTEND_URL}/?error=invalid_token`);
    return;
  }

  try {
    // Find token in database
    const verificationToken = await verificationTokenRepository.findOne({
      where: { token: token as string },
      relations: ['user'],
    });

    // Check if token exists
    if (!verificationToken) {
      res.redirect(`${FRONTEND_URL}/?error=invalid_token`);
      return;
    }

    // Check if token is expired
    if (verificationToken.expiresAt < new Date()) {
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
      actionType: 'EMAIL_VERIFIED',
    });
    await activityLogRepository.save(activityLog);

    console.log(`Email verified for user: ${verificationToken.user.username}`);

    // Redirect to signin page with success message
    res.redirect(`${FRONTEND_URL}/signin?verified=true`);
  } catch (error) {
    console.error('Email verification error:', error);
    res.redirect(`${FRONTEND_URL}/?error=verification_failed`);
  }
});

// POST /api/resend-verification
router.post('/resend-verification', async (req: Request, res: Response) => {
  const { email } = req.body;
  const { userRepository, verificationTokenRepository } = getRepositories();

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
      expiresAt,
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

export default router;
