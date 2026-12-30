const express = require('express');
const { getDb } = require('../database');
const { authenticate } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');
const { analyzeToolUrl } = require('../services/ingestion');
const { STRIPE_PAYMENT_LINKS } = require('../services/paymentLinks');

const router = express.Router();

// AI-Assisted URL Ingestion: scrape & summarize submitted tool URL
router.post('/analyze-url', authenticate, async (req, res) => {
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

// Submit a new AI service for review (Free Standard, Fast-Track $49, or Featured Spotlight $99)
router.post('/submit', authenticate, [
  body('name').notEmpty().trim().isLength({ min: 2, max: 100 }),
  body('description').notEmpty().trim().isLength({ min: 10, max: 500 }),
  body('url').isURL(),
  body('category').notEmpty(),
  body('logo_url').optional().trim().custom(val => !val || val.length === 0 || /^https?:\/\//.test(val)),
  body('affiliate_url').optional().trim().custom(val => !val || val.length === 0 || /^https?:\/\//.test(val))
], async (req, res) => {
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
    submission_tier = 'standard',
    pricing_model = 'Freemium',
    pricing_details = '',
    affiliate_url = '',
    deal_badge = '',
    deal_code = '',
    ai_summary_generated = 0
  } = req.body;

  const allowedTiers = ['standard', 'fast_track', 'featured'];
  const tier = allowedTiers.includes(submission_tier) ? submission_tier : 'standard';
  const paymentStatus = tier === 'standard' ? 'free' : 'pending_payment';
  const db = getDb();

  // Check if service already exists
  const existing = await db.get('SELECT id FROM services WHERE name = ? OR url = ?', [name, url]);
  if (existing) {
    return res.status(400).json({ error: 'A service with this name or URL already exists' });
  }

  // Check if already pending
  const pending = await db.get('SELECT id FROM pending_services WHERE name = ? OR url = ?', [name, url]);
  if (pending) {
    return res.status(400).json({ error: 'This service is already pending review' });
  }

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
      req.user.id,
      req.user.email,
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
    paymentUrl = `${linkObj.url}${sep}prefilled_email=${encodeURIComponent(req.user.email)}&client_reference_id=sub_${result.lastID}`;
  }

  res.json({
    message: tier === 'standard'
      ? 'Service submitted successfully for free review!'
      : `Priority ${tier === 'fast_track' ? 'Fast-Track (£6)' : 'Featured Spotlight (£12)'} submission saved! Complete secure Stripe checkout below to activate your 48-hour priority review.`,
    submissionId: result.lastID,
    tier,
    paymentStatus,
    paymentUrl
  });
});

// Get user's pending submissions
router.get('/my-submissions', authenticate, async (req, res) => {
  const db = getDb();
  const submissions = await db.all(
    `SELECT * FROM pending_services WHERE submitted_by = ? ORDER BY submitted_at DESC`,
    [req.user.id]
  );
  res.json(submissions);
});

module.exports = router;