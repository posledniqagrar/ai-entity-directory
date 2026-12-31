const express = require('express');
const bcrypt = require('bcrypt');
const { body, validationResult } = require('express-validator');
const { getDb } = require('../database');
const {
  generateToken,
  authenticate,
  getCookieOptions,
  clearAuthCookie
} = require('../middleware/auth');
const { sendWelcomeEmail } = require('../services/email');

const router = express.Router();

const BCRYPT_ROUNDS = 12;

// Lightweight in-memory rate limiter for auth endpoints
const authRateBuckets = new Map();
function authRateLimit(bucketKey, maxHits, windowMs) {
  return (req, res, next) => {
    const ip = req.ip || String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
    const key = `${bucketKey}:${ip}`;
    const now = Date.now();
    const record = authRateBuckets.get(key) || { count: 0, resetAt: now + windowMs };
    if (now > record.resetAt) {
      record.count = 0;
      record.resetAt = now + windowMs;
    }
    record.count += 1;
    authRateBuckets.set(key, record);

    // Opportunistic cleanup to keep map small
    if (authRateBuckets.size > 5000) {
      for (const [k, v] of authRateBuckets.entries()) {
        if (now > v.resetAt) authRateBuckets.delete(k);
      }
    }

    if (record.count > maxHits) {
      const retryAfterSec = Math.max(1, Math.ceil((record.resetAt - now) / 1000));
      res.set('Retry-After', String(retryAfterSec));
      return res.status(429).json({ error: 'Too many attempts. Please wait a few minutes and try again.' });
    }
    next();
  };
}

// Register
router.post('/register', authRateLimit('register', 15, 60 * 60 * 1000), [
  body('email')
    .exists({ checkNull: true }).withMessage('Email address is required')
    .isString().withMessage('Email address must be valid text')
    .trim()
    .isEmail().withMessage('Please enter a valid email address')
    .isLength({ max: 254 }).withMessage('Email address is too long'),
  body('password')
    .exists({ checkNull: true }).withMessage('Password is required')
    .isString().withMessage('Password must be valid text')
    .isLength({ min: 6, max: 128 }).withMessage('Password must be between 6 and 128 characters long')
    .custom((value) => value.trim().length >= 6).withMessage('Password cannot be only spaces'),
  body('confirmPassword')
    .optional()
    .isString().withMessage('Password confirmation must be valid text')
    .custom((value, { req }) => value === req.body.password).withMessage('Passwords do not match')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: errors.array()[0].msg });
  }

  const normalizedEmail = req.body.email.trim().toLowerCase();
  const password = req.body.password;
  const db = getDb();

  try {
    const existing = await db.get('SELECT id FROM users WHERE LOWER(email) = LOWER(?)', [normalizedEmail]);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const insertResult = await db.run(
      'INSERT INTO users (email, password_hash, role, is_active) VALUES (?, ?, ?, 1)',
      [normalizedEmail, hashedPassword, 'user']
    );

    const user = await db.get('SELECT id, email, role FROM users WHERE id = ?', [insertResult.lastID]);
    const token = generateToken(user.id, user.email, user.role);

    res.set('Cache-Control', 'no-store');
    res.cookie('token', token, getCookieOptions(req));

    // Send welcome email asynchronously so registration never blocks or fails if email is slow/unconfigured
    sendWelcomeEmail(user.email).catch((emailErr) => {
      console.error(`Failed to send welcome email to ${user.email}:`, emailErr.message || emailErr);
    });

    return res.status(201).json({ user, token });
  } catch (error) {
    if (error && error.message && error.message.includes('UNIQUE constraint')) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }
    console.error('Registration error:', error);
    return res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

// Login
router.post('/login', authRateLimit('login', 25, 15 * 60 * 1000), [
  body('email')
    .exists({ checkNull: true }).withMessage('Email address is required')
    .isString().withMessage('Email address must be valid text')
    .trim()
    .isEmail().withMessage('Please enter a valid email address'),
  body('password')
    .exists({ checkNull: true }).withMessage('Password is required')
    .isString().withMessage('Password is required')
    .notEmpty().withMessage('Password is required')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: errors.array()[0].msg });
  }

  const normalizedEmail = req.body.email.trim().toLowerCase();
  const password = req.body.password;
  const db = getDb();

  try {
    const user = await db.get(
      'SELECT id, email, password_hash, role, is_active FROM users WHERE LOWER(email) = LOWER(?)',
      [normalizedEmail]
    );
    if (!user || !user.password_hash) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (!user.is_active) {
      return res.status(403).json({ error: 'This account has been deactivated. Please contact support.' });
    }

    const token = generateToken(user.id, user.email, user.role);
    res.set('Cache-Control', 'no-store');
    res.cookie('token', token, getCookieOptions(req));
    return res.json({ user: { id: user.id, email: user.email, role: user.role }, token });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

// Change password (authenticated users)
router.post('/change-password', authenticate, authRateLimit('change-password', 15, 15 * 60 * 1000), [
  body('currentPassword')
    .exists({ checkNull: true }).withMessage('Current password is required')
    .isString().withMessage('Current password is required')
    .notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .exists({ checkNull: true }).withMessage('New password is required')
    .isString().withMessage('New password must be valid text')
    .isLength({ min: 6, max: 128 }).withMessage('New password must be between 6 and 128 characters long')
    .custom((value) => value.trim().length >= 6).withMessage('New password cannot be only spaces'),
  body('confirmPassword')
    .optional()
    .isString().withMessage('Password confirmation must be valid text')
    .custom((value, { req }) => value === req.body.newPassword).withMessage('New passwords do not match')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: errors.array()[0].msg });
  }

  const { currentPassword, newPassword } = req.body;
  const db = getDb();

  try {
    const user = await db.get('SELECT id, email, password_hash, role FROM users WHERE id = ?', [req.user.id]);
    if (!user) {
      return res.status(404).json({ error: 'User account not found' });
    }

    const validCurrent = await bcrypt.compare(currentPassword, user.password_hash);
    if (!validCurrent) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    const newHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await db.run('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, user.id]);

    const token = generateToken(user.id, user.email, user.role);
    res.set('Cache-Control', 'no-store');
    res.cookie('token', token, getCookieOptions(req));
    return res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    return res.status(500).json({ error: 'Failed to update password. Please try again.' });
  }
});

// Logout
router.post('/logout', (req, res) => {
  res.set('Cache-Control', 'no-store');
  clearAuthCookie(res, req);
  res.json({ message: 'Logged out successfully' });
});

// Get current user
router.get('/me', authenticate, (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ user: req.user });
});

module.exports = router;