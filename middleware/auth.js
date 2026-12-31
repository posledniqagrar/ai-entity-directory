const jwt = require('jsonwebtoken');
const { getDb } = require('../database');

const DEFAULT_DEV_SECRET = 'your-super-secret-jwt-key-change-this-in-production';
const JWT_SECRET = process.env.JWT_SECRET || DEFAULT_DEV_SECRET;
const JWT_EXPIRY = '7d';
const COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

if (process.env.NODE_ENV === 'production' && (!process.env.JWT_SECRET || process.env.JWT_SECRET === DEFAULT_DEV_SECRET)) {
  console.warn('⚠️  JWT_SECRET is not set to a custom value in production. Set JWT_SECRET in your environment variables.');
}

function isSecureRequest(req) {
  if (!req) return process.env.NODE_ENV === 'production';
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  return Boolean(req.secure || forwardedProto === 'https');
}

function resolveCookieDomain(req) {
  const configured = (process.env.COOKIE_DOMAIN || '').trim().toLowerCase();
  if (!configured || !req || !req.hostname) return undefined;
  const host = String(req.hostname).toLowerCase();
  const bareDomain = configured.replace(/^\./, '');
  if (host === bareDomain || host.endsWith(`.${bareDomain}`)) {
    return configured;
  }
  return undefined;
}

function getCookieOptions(req) {
  const options = {
    httpOnly: true,
    path: '/',
    maxAge: COOKIE_MAX_AGE_MS,
    secure: isSecureRequest(req),
    sameSite: 'lax'
  };
  const domain = resolveCookieDomain(req);
  if (domain) {
    options.domain = domain;
  }
  return options;
}

function clearAuthCookie(res, req) {
  const baseOptions = {
    httpOnly: true,
    path: '/',
    secure: isSecureRequest(req),
    sameSite: 'lax'
  };
  const domain = resolveCookieDomain(req);
  if (domain) {
    res.clearCookie('token', { ...baseOptions, domain });
  }
  // Always also clear any host-only cookie so stale tokens never stick
  res.clearCookie('token', baseOptions);
}

function extractToken(req) {
  if (req.cookies && typeof req.cookies.token === 'string' && req.cookies.token.trim()) {
    return req.cookies.token.trim();
  }
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  return null;
}

function generateToken(userId, email, role) {
  return jwt.sign({ userId, email, role }, JWT_SECRET, { expiresIn: JWT_EXPIRY });
}

function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

async function authenticate(req, res, next) {
  try {
    const token = extractToken(req);

    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const decoded = verifyToken(token);
    if (!decoded || !decoded.userId) {
      clearAuthCookie(res, req);
      return res.status(401).json({ error: 'Invalid or expired session. Please log in again.' });
    }

    const db = getDb();
    const user = await db.get('SELECT id, email, role, is_active FROM users WHERE id = ?', [decoded.userId]);

    if (!user) {
      clearAuthCookie(res, req);
      return res.status(401).json({ error: 'User account not found' });
    }

    if (!user.is_active) {
      clearAuthCookie(res, req);
      return res.status(403).json({ error: 'This account has been deactivated. Please contact support.' });
    }

    req.user = { id: user.id, email: user.email, role: user.role };
    next();
  } catch (error) {
    console.error('Authentication middleware error:', error);
    return res.status(500).json({ error: 'Authentication check failed' });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

module.exports = {
  generateToken,
  verifyToken,
  authenticate,
  requireAdmin,
  extractToken,
  getCookieOptions,
  clearAuthCookie,
  JWT_SECRET
};