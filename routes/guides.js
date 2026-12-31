const express = require('express');
const { getDb } = require('../database');
const { BEST_OF_PAGES } = require('../services/contentData');

const router = express.Router();

// List published guides & curated "Best Of" landing pages
router.get('/', async (req, res) => {
  try {
    const db = getDb();
    const guides = await db.all(
      'SELECT id, slug, title, meta_title, meta_description, excerpt, category, related_category, reading_time, created_at, updated_at FROM guides WHERE is_published = 1 ORDER BY id DESC'
    );
    res.json({
      guides,
      bestOfPages: BEST_OF_PAGES.map(b => ({
        slug: b.slug,
        title: b.title,
        h1: b.h1,
        description: b.description,
        category: b.category,
        pricing: b.pricing,
        icon: b.icon
      }))
    });
  } catch (err) {
    console.error('Failed to fetch guides:', err);
    res.status(500).json({ error: 'Failed to load guides' });
  }
});

// Get single guide by slug
router.get('/:slug', async (req, res) => {
  try {
    const db = getDb();
    const guide = await db.get('SELECT * FROM guides WHERE slug = ? AND is_published = 1', [req.params.slug]);
    if (!guide) {
      return res.status(404).json({ error: 'Guide not found' });
    }
    let relatedTools = [];
    if (guide.related_category) {
      relatedTools = await db.all(
        'SELECT id, name, slug, description, category, logo_url, pricing_model, rating, deal_badge FROM services WHERE status = "approved" AND category = ? ORDER BY is_featured DESC, rating DESC LIMIT 6',
        [guide.related_category]
      );
    }
    res.json({ guide, relatedTools });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load guide' });
  }
});

// Submit a Sponsorship / Fast-Track / Featured App inquiry
router.post('/sponsor-inquiry', async (req, res) => {
  try {
    const { name, email, tool_name, tool_url, tier, message } = req.body || {};
    if (!name || !email || !tier) {
      return res.status(400).json({ error: 'Name, email, and sponsorship tier are required.' });
    }
    const db = getDb();
    const result = await db.run(
      `INSERT INTO sponsor_inquiries (name, email, tool_name, tool_url, tier, message, status)
       VALUES (?, ?, ?, ?, ?, ?, 'new')`,
      [String(name).trim(), String(email).trim(), tool_name ? String(tool_name).trim() : null, tool_url ? String(tool_url).trim() : null, String(tier).trim(), message ? String(message).trim() : null]
    );
    res.json({ message: 'Sponsorship inquiry received! Our team will respond within 24 hours.', id: result.lastID });
  } catch (err) {
    console.error('Sponsor inquiry error:', err);
    res.status(500).json({ error: 'Failed to save inquiry' });
  }
});

module.exports = router;
