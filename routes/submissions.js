const express = require('express');
const { getDb } = require('../database');
const { authenticate, verifyToken, extractToken } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');
const { analyzeToolUrl } = require('../services/ingestion');
const { STRIPE_PAYMENT_LINKS } = require('../services/paymentLinks');

const router = express.Router();

// Lightweight in-memory rate limiter for public startup submissions & AI auto-fill
const rateBuckets = new Map();
function simpleRateLimit(bucketKey, maxHits, windowMs) {
  return (req, res, next) => {
    const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    const key = `${bucketKey}:${ip}`;
    const now = Date.now();
    const record = rateBuckets.get(key) || { count: 0, resetAt: now + windowMs };
    if (now > record.resetAt) {
      record.count = 0;
      record.resetAt = now + windowMs;
    }
    record.count += 1;
    rateBuckets.set(key, record);
    if (record.count > maxHits) {
      return res.status(429).json({ error: 'Too many requests. Please wait a few minutes and try again.' });
    }
    next();
  };
}

// Optional auth: lets both logged-in users AND guest startup founders submit seamlessly
async function optionalAuth(req, res, next) {
  try {
    const token = extractToken(req);
    if (token) {
      const decoded = verifyToken(token);
      if (decoded && decoded.userId) {
        const db = getDb();
        const user = await db.get('SELECT id, email, role FROM users WHERE id = ? AND is_active = 1', [decoded.userId]);
        if (user) req.user = user;
      }
    }
  } catch (e) {}
  next();
}

// AI-Assisted URL Ingestion: scrape & summarize submitted tool URL (open to startups without login)
router.post('/analyze-url', optionalAuth, simpleRateLimit('analyze', 20, 60 * 60 * 1000), async (req, res) => {
  try {
    const { url } = req.body || {};
    if (!url) {
      return res.status(400).json({ error: 'Please enter a website URL first' });
    }
    const result = await analyzeToolUrl(url);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message || 'Could not analyze URL' });
  }
});

// Submit a new AI service for review (Free Standard £0, Fast-Track £6, or Featured Spotlight £12 — no login required!)
router.post('/submit', optionalAuth, simpleRateLimit('submit', 12, 60 * 60 * 1000), [
  body('name').notEmpty().trim().isLength({ min: 2, max: 100 }),
  body('description').notEmpty().trim().isLength({ min: 10, max: 500 }),
  body('url').isURL(),
  body('category').notEmpty(),
  body('logo_url').optional().trim().custom(val => !val || val.length === 0 || /^https?:\/\//.test(val)),
  body('affiliate_url').optional().trim().custom(val => !val || val.length === 0 || /^https?:\/\//.test(val)),
  body('submitter_email').optional({ checkFalsy: true }).isEmail().normalizeEmail()
], async (req, res) => {
  // Simple spam honeypot check
  if (req.body && req.body.company_fax) {
    return res.json({ message: 'Service submitted successfully for free review!' });
  }

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const {
    name,
    description,
    url,
    category,
    logo_url,
    submitter_email = '',
    submission_tier = 'standard',
    pricing_model = 'Freemium',
    pricing_details = '',
    affiliate_url = '',
    deal_badge = '',
    deal_code = '',
    ai_summary_generated = 0
  } = req.body;

  const effectiveEmail = req.user?.email || String(submitter_email || '').trim();
  if (!effectiveEmail) {
    return res.status(400).json({ error: 'Please enter a contact email so we can notify you once your AI tool is approved.' });
  }

  const allowedTiers = ['standard', 'fast_track', 'featured'];
  const tier = allowedTiers.includes(submission_tier) ? submission_tier : 'standard';
  const paymentStatus = tier === 'standard' ? 'free' : 'pending_payment';
  const db = getDb();

  // Check if service already exists
  const existing = await db.get('SELECT id FROM services WHERE LOWER(name) = LOWER(?) OR LOWER(url) = LOWER(?)', [name, url]);
  if (existing) {
    return res.status(400).json({ error: 'A service with this name or URL already exists in the directory.' });
  }

  // Check if already pending
  const pending = await db.get('SELECT id FROM pending_services WHERE (LOWER(name) = LOWER(?) OR LOWER(url) = LOWER(?)) AND status = "pending"', [name, url]);
  if (pending) {
    return res.status(400).json({ error: 'This service is already pending review.' });
  }

  const submittedById = req.user ? req.user.id : 0;

  const result = await db.run(
    `INSERT INTO pending_services (
      name, description, url, category, logo_url, submitted_by, submitter_email, status,
      submission_tier, pricing_model, pricing_details, affiliate_url, deal_badge, deal_code, payment_status, ai_summary_generated
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      name,
      description,
      url,
      category,
      logo_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random&color=fff`,
      submittedById,
      effectiveEmail,
      tier,
      pricing_model || 'Freemium',
      pricing_details || null,
      affiliate_url || null,
      deal_badge || null,
      deal_code || null,
      paymentStatus,
      ai_summary_generated ? 1 : 0
    ]
  );

  const linkObj = STRIPE_PAYMENT_LINKS[tier] || null;
  let paymentUrl = null;
  if (linkObj && linkObj.url) {
    const sep = linkObj.url.includes('?') ? '&' : '?';
    paymentUrl = `${linkObj.url}${sep}prefilled_email=${encodeURIComponent(effectiveEmail)}&client_reference_id=sub_${result.lastID}`;
  }

  res.json({
    message: tier === 'standard'
      ? `🎉 "${name}" has been submitted for FREE review! We'll notify ${effectiveEmail} once it's live.`
      : `Priority ${tier === 'fast_track' ? 'Fast-Track (£6)' : 'Featured Spotlight (£12)'} submission saved! Complete secure Stripe checkout below to activate your 48-hour priority review.`,
    submissionId: result.lastID,
    tier,
    paymentStatus,
    paymentUrl
  });
});

// Get user's pending submissions (logged-in users)
router.get('/my-submissions', authenticate, async (req, res) => {
  const db = getDb();
  const submissions = await db.all(
    `SELECT * FROM pending_services WHERE submitted_by = ? OR LOWER(submitter_email) = LOWER(?) ORDER BY submitted_at DESC`,
    [req.user.id, req.user.email]
  );
  res.json(submissions);
});

module.exports = router;