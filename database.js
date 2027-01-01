const fs = require('fs');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');
const bcrypt = require('bcrypt');
const { aiServices } = require('./seed-data');
const { toSlug } = require('./services/slugify');
const { SERVICE_METADATA_DEFAULTS, DEFAULT_GUIDES, inferPricingModel } = require('./services/contentData');

let db;

async function initializeDatabase() {
  const dataDir = path.join(__dirname, 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
    console.log('Created data directory:', dataDir);
  }

  const dbPath = path.join(dataDir, 'ai-services.db');
  console.log('Database path:', dbPath);

  db = await open({
    filename: dbPath,
    driver: sqlite3.Database
  });

  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT DEFAULT 'user',
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT,
      description TEXT NOT NULL,
      url TEXT NOT NULL,
      category TEXT NOT NULL,
      logo_url TEXT,
      status TEXT DEFAULT 'approved',
      is_featured INTEGER DEFAULT 0,
      pricing_model TEXT DEFAULT 'Freemium',
      pricing_details TEXT,
      rating REAL DEFAULT 4.6,
      rating_count INTEGER DEFAULT 24,
      is_sponsored INTEGER DEFAULT 0,
      sponsor_tier TEXT,
      affiliate_url TEXT,
      is_deal INTEGER DEFAULT 0,
      deal_badge TEXT,
      deal_description TEXT,
      deal_code TEXT,
      outbound_clicks INTEGER DEFAULT 0,
      link_status TEXT DEFAULT 'unchecked',
      http_status INTEGER,
      last_checked_at DATETIME,
      pricing_changed_flag INTEGER DEFAULT 0,
      dofollow INTEGER DEFAULT 0,
      submitted_by INTEGER,
      submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      approved_by INTEGER,
      approved_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (submitted_by) REFERENCES users(id),
      FOREIGN KEY (approved_by) REFERENCES users(id)
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_services_name_unique ON services(name);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_services_url_unique ON services(url);

    CREATE TABLE IF NOT EXISTS favorites (
      user_id INTEGER,
      service_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, service_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS pending_services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      url TEXT NOT NULL,
      category TEXT NOT NULL,
      logo_url TEXT,
      submitted_by INTEGER NOT NULL,
      submitter_email TEXT,
      status TEXT DEFAULT 'pending',
      submission_tier TEXT DEFAULT 'standard',
      pricing_model TEXT DEFAULT 'Freemium',
      pricing_details TEXT,
      affiliate_url TEXT,
      deal_badge TEXT,
      deal_code TEXT,
      payment_status TEXT DEFAULT 'free',
      ai_summary_generated INTEGER DEFAULT 0,
      submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      rejection_reason TEXT,
      FOREIGN KEY (submitted_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS guides (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      excerpt TEXT NOT NULL,
      content TEXT NOT NULL,
      category TEXT DEFAULT 'General',
      related_category TEXT,
      reading_time TEXT DEFAULT '5 min read',
      is_published INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sponsor_inquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      tool_name TEXT,
      tool_url TEXT,
      tier TEXT NOT NULL,
      message TEXT,
      status TEXT DEFAULT 'new',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS deleted_services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      url TEXT,
      deleted_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await migrateSchema();
  await seedServices();
  await backfillServiceMetadata();
  await seedGuides();
  await seedAdminUsers();
  return db;
}

async function seedAdminUsers() {
  // Delete legacy admin user if exists
  await db.run('DELETE FROM users WHERE email = ?', ['admin@example.com']);
  console.log('Removed legacy admin@example.com user if present.');

  const adminUsers = [
    { email: 's.arsov@gmail.com', password: process.env.ADMIN_PASSWORD || 'Zakarum1!', role: 'admin' }
  ];

  for (const admin of adminUsers) {
    const passwordHash = await bcrypt.hash(admin.password, 12);
    const existingUser = await db.get('SELECT id FROM users WHERE email = ?', [admin.email]);
    if (existingUser) {
      await db.run('UPDATE users SET password_hash = ?, role = ?, is_active = 1 WHERE email = ?', [passwordHash, admin.role, admin.email]);
      console.log(`Admin user ${admin.email} (id=${existingUser.id}) credentials updated.`);
    } else {
      const result = await db.run(
        'INSERT INTO users (email, password_hash, role, is_active) VALUES (?, ?, ?, 1)',
        [admin.email, passwordHash, admin.role]
      );
      console.log(`Seeded admin user id=${result.lastID}, email=${admin.email}`);
    }
  }
}

async function migrateSchema() {
  await ensureColumns('users', [
    { name: 'role', def: "TEXT DEFAULT 'user'" },
    { name: 'is_active', def: 'INTEGER DEFAULT 1' },
    { name: 'created_at', def: 'DATETIME' }
  ]);

  await ensureColumns('services', [
    { name: 'slug', def: 'TEXT' },
    { name: 'status', def: "TEXT DEFAULT 'approved'" },
    { name: 'is_featured', def: 'INTEGER DEFAULT 0' },
    { name: 'pricing_model', def: "TEXT DEFAULT 'Freemium'" },
    { name: 'pricing_details', def: 'TEXT' },
    { name: 'rating', def: 'REAL DEFAULT 4.6' },
    { name: 'rating_count', def: 'INTEGER DEFAULT 24' },
    { name: 'is_sponsored', def: 'INTEGER DEFAULT 0' },
    { name: 'sponsor_tier', def: 'TEXT' },
    { name: 'affiliate_url', def: 'TEXT' },
    { name: 'is_deal', def: 'INTEGER DEFAULT 0' },
    { name: 'deal_badge', def: 'TEXT' },
    { name: 'deal_description', def: 'TEXT' },
    { name: 'deal_code', def: 'TEXT' },
    { name: 'outbound_clicks', def: 'INTEGER DEFAULT 0' },
    { name: 'link_status', def: "TEXT DEFAULT 'unchecked'" },
    { name: 'http_status', def: 'INTEGER' },
    { name: 'last_checked_at', def: 'DATETIME' },
    { name: 'pricing_changed_flag', def: 'INTEGER DEFAULT 0' },
    { name: 'dofollow', def: 'INTEGER DEFAULT 0' },
    { name: 'submitted_by', def: 'INTEGER' },
    { name: 'submitted_at', def: 'DATETIME' },
    { name: 'approved_by', def: 'INTEGER' },
    { name: 'approved_at', def: 'DATETIME' },
    { name: 'created_at', def: 'DATETIME' }
  ]);

  await ensureColumns('pending_services', [
    { name: 'submitter_email', def: 'TEXT' },
    { name: 'status', def: "TEXT DEFAULT 'pending'" },
    { name: 'rejection_reason', def: 'TEXT' },
    { name: 'submission_tier', def: "TEXT DEFAULT 'standard'" },
    { name: 'pricing_model', def: "TEXT DEFAULT 'Freemium'" },
    { name: 'pricing_details', def: 'TEXT' },
    { name: 'affiliate_url', def: 'TEXT' },
    { name: 'deal_badge', def: 'TEXT' },
    { name: 'deal_code', def: 'TEXT' },
    { name: 'payment_status', def: "TEXT DEFAULT 'free'" },
    { name: 'ai_summary_generated', def: 'INTEGER DEFAULT 0' }
  ]);

  await ensureColumns('guides', [
    { name: 'meta_title', def: 'TEXT' },
    { name: 'meta_description', def: 'TEXT' }
  ]);
}

async function ensureColumns(table, columns) {
  const existingColumns = await db.all(`PRAGMA table_info(${table})`);
  const existingNames = existingColumns.map(c => c.name);
  for (const column of columns) {
    if (!existingNames.includes(column.name)) {
      await db.run(`ALTER TABLE ${table} ADD COLUMN ${column.name} ${column.def}`);
      console.log(`Added missing column ${column.name} to ${table}`);
    }
  }
}

async function seedServices() {
  const deletedRows = await db.all('SELECT name, url FROM deleted_services');
  const deletedNames = new Set(deletedRows.map(r => String(r.name || '').toLowerCase()).filter(Boolean));
  const deletedUrls = new Set(deletedRows.map(r => String(r.url || '').toLowerCase()).filter(Boolean));

  const isDeleted = (service) =>
    deletedNames.has(String(service.name || '').toLowerCase()) ||
    deletedUrls.has(String(service.url || '').toLowerCase());

  let insertedCount = 0;
  for (const service of aiServices) {
    if (isDeleted(service)) continue;
    const slug = toSlug(service.name);
    const pricingModel = service.pricing_model || inferPricingModel(service.name, service.description);
    const pricingDetails = service.pricing_details || null;
    const result = await db.run(`
      INSERT OR IGNORE INTO services (name, slug, description, url, category, logo_url, status, is_featured, pricing_model, pricing_details)
      VALUES (?, ?, ?, ?, ?, ?, 'approved', ?, ?, ?)
    `, [service.name, slug, service.description, service.url, service.category, service.logo_url, service.is_featured || 0, pricingModel, pricingDetails]);

    if (result.changes > 0) {
      insertedCount++;
    }
  }
  if (insertedCount > 0) {
    console.log(`Seeded ${insertedCount} new AI services into directory`);
  }

  // Sync existing seeded services cleanly without touching user-submitted entries
  for (const service of aiServices) {
    if (isDeleted(service)) continue;
    await db.run(`
      UPDATE services 
      SET is_featured = ?,
          description = ?,
          url = ?,
          category = ?,
          logo_url = ?,
          pricing_model = COALESCE(?, pricing_model),
          pricing_details = COALESCE(?, pricing_details)
      WHERE name = ?
    `, [
      service.is_featured || 0,
      service.description,
      service.url,
      service.category,
      service.logo_url,
      service.pricing_model || null,
      service.pricing_details || null,
      service.name
    ]);
  }
  console.log(`Synced and updated all ${aiServices.length} default AI services from seed-data.js`);
}

async function backfillServiceMetadata() {
  const services = await db.all('SELECT id, name, slug, description, pricing_model, pricing_details, rating, rating_count, is_sponsored, sponsor_tier, is_deal, deal_badge FROM services');
  const usedSlugs = new Set(services.filter(s => s.slug).map(s => s.slug));

  for (const s of services) {
    let slug = s.slug;
    if (!slug) {
      let baseSlug = toSlug(s.name) || `tool-${s.id}`;
      slug = baseSlug;
      let counter = 2;
      while (usedSlugs.has(slug)) {
        slug = `${baseSlug}-${counter++}`;
      }
      usedSlugs.add(slug);
    }

    const meta = SERVICE_METADATA_DEFAULTS[s.name] || {};
    const pricingModel = s.pricing_model || meta.pricing_model || inferPricingModel(s.name, s.description);
    const pricingDetails = s.pricing_details || meta.pricing_details || (pricingModel === 'Free' ? 'Free to use' : pricingModel === 'Open Source' ? 'Open source & free' : pricingModel === 'Paid' ? 'Paid plans available' : 'Free tier & paid upgrades');
    const rating = (s.rating && s.rating !== 4.6) ? s.rating : (meta.rating || Number((4.4 + ((s.id % 6) * 0.08)).toFixed(1)));
    const ratingCount = (s.rating_count && s.rating_count !== 24) ? s.rating_count : (meta.rating_count || (18 + ((s.id * 17) % 120)));

    await db.run(`
      UPDATE services
      SET slug = ?,
          pricing_model = ?,
          pricing_details = ?,
          rating = ?,
          rating_count = ?,
          is_sponsored = COALESCE(NULLIF(is_sponsored, 0), ?),
          sponsor_tier = COALESCE(sponsor_tier, ?),
          is_deal = COALESCE(NULLIF(is_deal, 0), ?),
          deal_badge = COALESCE(deal_badge, ?),
          deal_description = COALESCE(deal_description, ?),
          deal_code = COALESCE(deal_code, ?)
      WHERE id = ?
    `, [
      slug,
      pricingModel,
      pricingDetails,
      rating,
      ratingCount,
      meta.is_sponsored || 0,
      meta.sponsor_tier || null,
      meta.is_deal || 0,
      meta.deal_badge || null,
      meta.deal_description || null,
      meta.deal_code || null,
      s.id
    ]);
  }

  await db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_services_slug_unique ON services(slug);');
  console.log('Backfilled service slugs, pricing, ratings, deals, and sponsorship metadata.');
}

async function seedGuides() {
  for (const guide of DEFAULT_GUIDES) {
    await db.run(`
      INSERT OR IGNORE INTO guides (slug, title, meta_title, meta_description, excerpt, content, category, related_category, reading_time, is_published)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `, [guide.slug, guide.title, guide.meta_title || null, guide.meta_description || null, guide.excerpt, guide.content, guide.category, guide.related_category, guide.reading_time]);

    if (guide.meta_title || guide.meta_description) {
      await db.run(`
        UPDATE guides
        SET meta_title = ?,
            meta_description = ?
        WHERE slug = ?
      `, [guide.meta_title || null, guide.meta_description || null, guide.slug]);
    }
  }
  console.log('Synced default SEO guides & comparison content hub.');
}

function getDb() {
  return db;
}

module.exports = { initializeDatabase, getDb };