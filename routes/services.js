const express = require('express');
const { getDb } = require('../database');
const { DEALS_META, GUIDES_HUB_META, buildHomeMeta, resolveCategoryMeta } = require('../services/contentData');

const router = express.Router();

// Get all services with pagination, filtering, pricing, deals, and sorting
router.get('/', async (req, res) => {
  const {
    page = 1,
    limit = 12,
    search = '',
    category = '',
    pricing = '',
    deals = '',
    sort = 'featured'
  } = req.query;

  const pageNum = Math.max(1, parseInt(page) || 1);
  const limitNum = Math.min(500, Math.max(1, parseInt(limit) || 200));
  const offset = (pageNum - 1) * limitNum;
  const db = getDb();

  let query = 'SELECT * FROM services WHERE status = "approved"';
  let countQuery = 'SELECT COUNT(*) as total FROM services WHERE status = "approved"';
  const params = [];

  if (search) {
    query += ' AND (name LIKE ? OR description LIKE ? OR category LIKE ?)';
    countQuery += ' AND (name LIKE ? OR description LIKE ? OR category LIKE ?)';
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  if (category && category !== 'all' && category !== 'deals' && category !== 'guides') {
    query += ' AND LOWER(category) = LOWER(?)';
    countQuery += ' AND LOWER(category) = LOWER(?)';
    params.push(category);
  }

  if (deals === '1' || deals === 'true' || category === 'deals') {
    query += ' AND is_deal = 1';
    countQuery += ' AND is_deal = 1';
  }

  if (pricing && pricing !== 'all') {
    if (pricing === 'free-or-freemium') {
      query += ' AND LOWER(pricing_model) IN ("free", "freemium", "open source")';
      countQuery += ' AND LOWER(pricing_model) IN ("free", "freemium", "open source")';
    } else {
      query += ' AND LOWER(pricing_model) = LOWER(?)';
      countQuery += ' AND LOWER(pricing_model) = LOWER(?)';
      params.push(pricing);
    }
  }

  if (sort === 'rating') {
    query += ' ORDER BY rating DESC, rating_count DESC, name ASC';
  } else if (sort === 'name') {
    query += ' ORDER BY name ASC';
  } else if (sort === 'newest') {
    query += ' ORDER BY id DESC';
  } else {
    query += ' ORDER BY is_sponsored DESC, is_featured DESC, rating DESC, name ASC';
  }

  query += ' LIMIT ? OFFSET ?';
  const services = await db.all(query, [...params, limitNum, offset]);

  const countResult = await db.get(countQuery, params);
  const total = countResult.total;

  // Get favorites if user is authenticated and active
  let favorites = [];
  const { verifyToken, extractToken } = require('../middleware/auth');
  const token = extractToken(req);
  if (token) {
    try {
      const decoded = verifyToken(token);
      if (decoded && decoded.userId) {
        const activeUser = await db.get('SELECT id FROM users WHERE id = ? AND is_active = 1', [decoded.userId]);
        if (activeUser) {
          const favs = await db.all('SELECT service_id FROM favorites WHERE user_id = ?', [activeUser.id]);
          favorites = favs.map(f => f.service_id);
        }
      }
    } catch (e) {}
  }

  res.json({
    services,
    favorites,
    pagination: {
      currentPage: pageNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
      totalItems: total,
      itemsPerPage: limitNum
    }
  });
});

// Get native OS monetization placements (Sponsored Desktop Shortcuts & Pinned Start Menu Apps)
router.get('/placements', async (req, res) => {
  const db = getDb();
  const sponsored = await db.all(
    'SELECT id, name, slug, category, logo_url, pricing_model, rating, sponsor_tier, deal_badge FROM services WHERE status = "approved" AND is_sponsored = 1 ORDER BY is_featured DESC, rating DESC'
  );
  const dealsCountRow = await db.get('SELECT COUNT(*) as count FROM services WHERE status = "approved" AND is_deal = 1');

  res.json({
    desktopShortcuts: sponsored.filter(s => s.sponsor_tier === 'desktop_shortcut').slice(0, 3),
    pinnedStartApps: sponsored.filter(s => s.sponsor_tier === 'pinned_start' || s.sponsor_tier === 'desktop_shortcut').slice(0, 4),
    dealsCount: dealsCountRow?.count || 0
  });
});

// Get all categories
router.get('/categories', async (req, res) => {
  const db = getDb();
  const categories = await db.all('SELECT DISTINCT category FROM services WHERE status = "approved" ORDER BY category');
  res.json(categories.map(c => c.category));
});

// Get all categories with exact item counts and live SEO metadata for folders
router.get('/categories-with-counts', async (req, res) => {
  const db = getDb();
  const rows = await db.all('SELECT category, COUNT(*) as count FROM services WHERE status = "approved" GROUP BY category ORDER BY category');
  const totalRow = await db.get('SELECT COUNT(*) as total FROM services WHERE status = "approved"');
  const dealsRow = await db.get('SELECT COUNT(*) as count FROM services WHERE status = "approved" AND is_deal = 1');
  const total = totalRow?.total || 0;
  const deals = dealsRow?.count || 0;
  const categoryMeta = {};
  for (const row of rows) {
    categoryMeta[row.category] = resolveCategoryMeta(row.category, row.count);
  }
  res.json({
    total,
    deals,
    categories: rows,
    seoMeta: {
      home: buildHomeMeta(total),
      deals: DEALS_META,
      guides: GUIDES_HUB_META,
      categories: categoryMeta
    }
  });
});

// Get single service by slug
router.get('/slug/:slug', async (req, res) => {
  const db = getDb();
  const service = await db.get('SELECT * FROM services WHERE slug = ? AND status = "approved"', [req.params.slug]);
  if (!service) {
    return res.status(404).json({ error: 'Service not found' });
  }
  const related = await db.all(
    'SELECT id, name, slug, category, logo_url, pricing_model, rating FROM services WHERE status = "approved" AND category = ? AND id != ? ORDER BY is_featured DESC, rating DESC LIMIT 4',
    [service.category, service.id]
  );
  res.json({ ...service, related });
});

// Get single service by ID
router.get('/:id', async (req, res) => {
  const db = getDb();
  const service = await db.get('SELECT * FROM services WHERE id = ?', [req.params.id]);
  if (!service) {
    return res.status(404).json({ error: 'Service not found' });
  }
  const related = await db.all(
    'SELECT id, name, slug, category, logo_url, pricing_model, rating FROM services WHERE status = "approved" AND category = ? AND id != ? ORDER BY is_featured DESC, rating DESC LIMIT 4',
    [service.category, service.id]
  );
  res.json({ ...service, related });
});

module.exports = router;