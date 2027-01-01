const express = require('express');
const { getDb } = require('../database');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');
const { toSlug } = require('../services/slugify');
const { analyzeToolUrl } = require('../services/ingestion');
const { runLinkHealthCheck } = require('../services/linkChecker');

const router = express.Router();

// Apply authentication and admin middleware to all admin routes
router.use(authenticate);
router.use(requireAdmin);

async function makeUniqueSlug(db, name, excludeId = null) {
  let base = toSlug(name) || 'ai-tool';
  let candidate = base;
  let n = 2;
  while (true) {
    const existing = excludeId
      ? await db.get('SELECT id FROM services WHERE slug = ? AND id != ?', [candidate, excludeId])
      : await db.get('SELECT id FROM services WHERE slug = ?', [candidate]);
    if (!existing) return candidate;
    candidate = `${base}-${n++}`;
  }
}

// Get dashboard stats
router.get('/stats', async (req, res) => {
  const db = getDb();
  const totalServices = await db.get('SELECT COUNT(*) as count FROM services WHERE status = "approved"');
  const totalUsers = await db.get('SELECT COUNT(*) as count FROM users');
  const totalFavorites = await db.get('SELECT COUNT(*) as count FROM favorites');
  const pendingSubmissions = await db.get('SELECT COUNT(*) as count FROM pending_services WHERE status = "pending"');
  const brokenLinks = await db.get('SELECT COUNT(*) as count FROM services WHERE status = "approved" AND link_status IN ("broken", "timeout")');
  const totalClicks = await db.get('SELECT COALESCE(SUM(outbound_clicks), 0) as total FROM services');
  const sponsorInquiries = await db.get('SELECT COUNT(*) as count FROM sponsor_inquiries WHERE status = "new"');

  res.json({
    totalServices: totalServices.count,
    totalUsers: totalUsers.count,
    totalFavorites: totalFavorites.count,
    pendingSubmissions: pendingSubmissions.count,
    brokenLinks: brokenLinks.count,
    totalClicks: totalClicks.total,
    sponsorInquiries: sponsorInquiries.count
  });
});

// Get pending submissions (Fast-Track & Featured prioritized first, includes guest startup submissions)
router.get('/pending', async (req, res) => {
  const db = getDb();
  const pending = await db.all(`
    SELECT ps.*, COALESCE(NULLIF(ps.submitter_email, ''), u.email, 'Guest Founder') as submitter_email
    FROM pending_services ps
    LEFT JOIN users u ON ps.submitted_by = u.id
    WHERE ps.status = 'pending'
    ORDER BY
      CASE ps.submission_tier
        WHEN 'featured' THEN 1
        WHEN 'fast_track' THEN 2
        ELSE 3
      END,
      ps.submitted_at DESC
  `);
  res.json(pending);
});

// AI-Assisted URL Ingestion endpoint for admin one-click cataloging
router.post('/ingest-url', async (req, res) => {
  try {
    const { url } = req.body || {};
    if (!url) return res.status(400).json({ error: 'URL is required' });
    const data = await analyzeToolUrl(url);
    res.json(data);
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to analyze URL' });
  }
});

// Approve pending submission
router.post('/approve/:id', async (req, res) => {
  const db = getDb();
  const pending = await db.get('SELECT * FROM pending_services WHERE id = ? AND status = "pending"', [req.params.id]);

  if (!pending) {
    return res.status(404).json({ error: 'Submission not found' });
  }

  const slug = await makeUniqueSlug(db, pending.name);
  const isFastOrFeatured = pending.submission_tier === 'fast_track' || pending.submission_tier === 'featured';
  const isFeaturedTier = pending.submission_tier === 'featured';

  await db.run(
    'DELETE FROM deleted_services WHERE LOWER(name) = LOWER(?) OR LOWER(url) = LOWER(?)',
    [pending.name, pending.url]
  );

  await db.run(
    `INSERT INTO services (
      name, slug, description, url, category, logo_url, status,
      is_featured, is_sponsored, sponsor_tier, pricing_model, pricing_details,
      affiliate_url, is_deal, deal_badge, deal_code, dofollow,
      submitted_by, submitted_at, approved_by, approved_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'approved', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
    [
      pending.name,
      slug,
      pending.description,
      pending.url,
      pending.category,
      pending.logo_url,
      isFeaturedTier ? 1 : 0,
      isFeaturedTier ? 1 : 0,
      isFeaturedTier ? 'pinned_start' : null,
      pending.pricing_model || 'Freemium',
      pending.pricing_details || null,
      pending.affiliate_url || null,
      pending.deal_badge ? 1 : 0,
      pending.deal_badge || null,
      pending.deal_code || null,
      isFastOrFeatured ? 1 : 0,
      pending.submitted_by > 0 ? pending.submitted_by : null,
      pending.submitted_at,
      req.user.id
    ]
  );

  await db.run('UPDATE pending_services SET status = "approved" WHERE id = ?', [req.params.id]);
  res.json({ message: 'Service approved and added to directory', slug });
});

// Reject pending submission
router.post('/reject/:id', async (req, res) => {
  const { reason } = req.body;
  const db = getDb();

  await db.run(
    'UPDATE pending_services SET status = "rejected", rejection_reason = ? WHERE id = ?',
    [reason || 'No reason provided', req.params.id]
  );

  res.json({ message: 'Service rejected' });
});

// Get all approved services
router.get('/services', async (req, res) => {
  const db = getDb();
  const services = await db.all('SELECT * FROM services WHERE status = "approved" ORDER BY is_sponsored DESC, is_featured DESC, name ASC');
  res.json(services);
});

// Add new service (admin direct add)
router.post('/services', [
  body('name').notEmpty().trim(),
  body('description').notEmpty(),
  body('url').isURL(),
  body('category').notEmpty(),
  body('logo_url').optional({ checkFalsy: true }).isURL()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const {
    name, description, url, category, logo_url,
    pricing_model = 'Freemium', pricing_details = '',
    rating = 4.7, is_featured = 0, is_sponsored = 0, sponsor_tier = null,
    affiliate_url = '', is_deal = 0, deal_badge = '', deal_description = '', deal_code = '',
    dofollow = 0
  } = req.body;
  const db = getDb();
  const slug = await makeUniqueSlug(db, name);

  await db.run(
    'DELETE FROM deleted_services WHERE LOWER(name) = LOWER(?) OR LOWER(url) = LOWER(?)',
    [name, url]
  );

  const result = await db.run(
    `INSERT INTO services (
      name, slug, description, url, category, logo_url, status,
      pricing_model, pricing_details, rating, is_featured, is_sponsored, sponsor_tier,
      affiliate_url, is_deal, deal_badge, deal_description, deal_code, dofollow,
      submitted_by, approved_by, approved_at
    ) VALUES (?, ?, ?, ?, ?, ?, "approved", ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
    [
      name, slug, description, url, category,
      logo_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random&color=fff`,
      pricing_model, pricing_details || null, Number(rating) || 4.7,
      is_featured ? 1 : 0, is_sponsored ? 1 : 0, is_sponsored ? (sponsor_tier || 'pinned_start') : null,
      affiliate_url || null, is_deal ? 1 : 0, deal_badge || null, deal_description || null, deal_code || null,
      dofollow ? 1 : 0, req.user.id, req.user.id
    ]
  );

  const newService = await db.get('SELECT * FROM services WHERE id = ?', [result.lastID]);
  res.json(newService);
});

// Update service
router.put('/services/:id', [
  body('name').notEmpty().trim(),
  body('description').notEmpty(),
  body('url').isURL(),
  body('category').notEmpty()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const {
    name, description, url, category, logo_url,
    pricing_model = 'Freemium', pricing_details = '',
    rating = 4.7, is_featured = 0, is_sponsored = 0, sponsor_tier = null,
    affiliate_url = '', is_deal = 0, deal_badge = '', deal_description = '', deal_code = '',
    dofollow = 0
  } = req.body;
  const db = getDb();
  const slug = await makeUniqueSlug(db, name, req.params.id);

  await db.run(
    `UPDATE services
     SET name = ?, slug = ?, description = ?, url = ?, category = ?, logo_url = ?,
         pricing_model = ?, pricing_details = ?, rating = ?, is_featured = ?,
         is_sponsored = ?, sponsor_tier = ?, affiliate_url = ?,
         is_deal = ?, deal_badge = ?, deal_description = ?, deal_code = ?, dofollow = ?
     WHERE id = ?`,
    [
      name, slug, description, url, category, logo_url,
      pricing_model, pricing_details || null, Number(rating) || 4.7, is_featured ? 1 : 0,
      is_sponsored ? 1 : 0, is_sponsored ? (sponsor_tier || 'pinned_start') : null, affiliate_url || null,
      is_deal ? 1 : 0, deal_badge || null, deal_description || null, deal_code || null, dofollow ? 1 : 0,
      req.params.id
    ]
  );

  const updatedService = await db.get('SELECT * FROM services WHERE id = ?', [req.params.id]);
  res.json(updatedService);
});

// Delete service
router.delete('/services/:id', async (req, res) => {
  const db = getDb();
  const existing = await db.get('SELECT id, name, url FROM services WHERE id = ?', [req.params.id]);
  if (!existing) {
    return res.status(404).json({ error: 'Service not found' });
  }
  await db.run('INSERT INTO deleted_services (name, url) VALUES (?, ?)', [existing.name, existing.url]);
  await db.run('DELETE FROM favorites WHERE service_id = ?', [req.params.id]);
  await db.run('DELETE FROM services WHERE id = ?', [req.params.id]);
  res.json({ message: 'Service deleted successfully', id: existing.id, name: existing.name });
});

// Automated Link & Pricing Health Check status + trigger
router.get('/link-health', async (req, res) => {
  const db = getDb();
  const services = await db.all(
    `SELECT id, name, slug, url, category, pricing_model, link_status, http_status, last_checked_at, pricing_changed_flag, outbound_clicks
     FROM services WHERE status = "approved"
     ORDER BY
       CASE link_status WHEN 'broken' THEN 1 WHEN 'timeout' THEN 2 WHEN 'unchecked' THEN 3 ELSE 4 END,
       pricing_changed_flag DESC,
       name ASC`
  );
  res.json(services);
});

router.post('/link-health/run', async (req, res) => {
  try {
    const limit = Math.min(100, Math.max(5, parseInt(req.body?.limit) || 50));
    const summary = await runLinkHealthCheck({ limit, onlyStale: false });
    res.json(summary);
  } catch (err) {
    res.status(500).json({ error: 'Link health check failed: ' + err.message });
  }
});

// Sponsorship inquiries
router.get('/sponsor-inquiries', async (req, res) => {
  const db = getDb();
  const inquiries = await db.all('SELECT * FROM sponsor_inquiries ORDER BY created_at DESC');
  res.json(inquiries);
});

// Get all users
router.get('/users', async (req, res) => {
  const db = getDb();
  const users = await db.all('SELECT id, email, role, is_active, created_at FROM users');
  res.json(users);
});

// Deactivate/Activate user account
router.put('/users/:id/toggle-status', async (req, res) => {
  const db = getDb();
  const user = await db.get('SELECT is_active FROM users WHERE id = ?', [req.params.id]);

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const newStatus = user.is_active ? 0 : 1;
  await db.run('UPDATE users SET is_active = ? WHERE id = ?', [newStatus, req.params.id]);

  res.json({ message: `User ${newStatus ? 'activated' : 'deactivated'} successfully` });
});

// Delete user
router.delete('/users/:id', async (req, res) => {
  const db = getDb();
  const user = await db.get('SELECT role FROM users WHERE id = ?', [req.params.id]);

  if (user.role === 'admin') {
    return res.status(403).json({ error: 'Cannot delete admin users' });
  }

  await db.run('DELETE FROM users WHERE id = ?', [req.params.id]);
  res.json({ message: 'User deleted successfully' });
});

module.exports = router;