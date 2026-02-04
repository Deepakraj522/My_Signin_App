/**
 * Profile routes: get profile, update username, update password
 */

import { Router, Request, Response } from 'express';
import bcrypt from 'bcrypt';
import { AppDataSource } from '../data-source.js';
import { User } from '../entities/User.js';
import { ActivityLog } from '../entities/ActivityLog.js';
import { authMiddleware } from '../middleware/auth.middleware.js';
import { SALT_ROUNDS } from '../utils/session.js';

const router = Router();

// Repositories
const getRepositories = () => ({
  userRepository: AppDataSource.getRepository(User),
  activityLogRepository: AppDataSource.getRepository(ActivityLog),
});

// GET /api/profile
router.get('/profile', authMiddleware, async (req: Request, res: Response) => {
  const { userRepository } = getRepositories();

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
      sessionToken: req.sessionToken,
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

// PUT /api/profile/username
router.put('/profile/username', authMiddleware, async (req: Request, res: Response) => {
  const { userRepository, activityLogRepository } = getRepositories();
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

// PUT /api/profile/password
router.put('/profile/password', authMiddleware, async (req: Request, res: Response) => {
  const { userRepository } = getRepositories();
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

    // Google users cannot change password
    if (user.authProvider === 'google' || !user.password) {
      res.status(400).json({ error: 'Google users cannot change password.' });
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

export default router;
