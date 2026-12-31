const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const path = require('path');
const { initializeDatabase, getDb } = require('./database');
const { toSlug } = require('./services/slugify');
const {
  DEALS_META,
  GUIDES_HUB_META,
  buildHomeMeta,
  resolveCategoryMeta
} = require('./services/contentData');
const {
  BASE_URL,
  CATEGORY_META,
  BEST_OF_PAGES,
  truncateDescription,
  buildSoftwareAppJsonLd,
  buildBreadcrumbJsonLd,
  buildItemListJsonLd,
  renderSidebarNavHtml,
  renderSemanticHeaderBlock,
  renderSemanticFooterBlock,
  renderHybridPage,
  generateSitemapXml,
  findCategoryBySlug
} = require('./services/seoRenderer');
const { scheduleWeeklyLinkCheck } = require('./services/linkChecker');
const { getEmailProvider } = require('./services/email');

const app = express();
const PORT = process.env.PORT || 3000;

// Trust proxy (required for Railway to read x-forwarded-proto correctly behind load balancers)
app.enable('trust proxy');

// Enforce HTTPS behind reverse proxies (Railway/Cloudflare) and in production,
// and add HSTS + upgrade-insecure-requests on HTTPS responses to eliminate mixed content
app.use((req, res, next) => {
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  const isLocalhost = req.hostname === 'localhost' || req.hostname === '127.0.0.1';
  if (!isLocalhost && (proto === 'http' || (process.env.NODE_ENV === 'production' && !req.secure && proto !== 'https'))) {
    return res.redirect(308, `https://${req.hostname}${req.url}`);
  }
  if (req.secure || proto === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    res.setHeader('Content-Security-Policy', 'upgrade-insecure-requests');
  }
  next();
});

// Middleware
app.use(express.json());
app.use(cookieParser());

const allowedOrigins = (() => {
  const set = new Set();
  const addOrigin = (origin) => {
    if (!origin) return;
    const trimmed = origin.trim();
    set.add(trimmed);
    if (trimmed.startsWith('https://')) {
      const host = trimmed.slice('https://'.length);
      if (host.startsWith('www.')) {
        set.add(`https://${host.replace(/^www\./, '')}`);
      } else {
        set.add(`https://www.${host}`);
      }
    }
  };

  if (process.env.FRONTEND_URL) addOrigin(process.env.FRONTEND_URL);
  if (process.env.FRONTEND_ORIGINS) {
    process.env.FRONTEND_ORIGINS.split(',').map(s => s.trim()).filter(Boolean).forEach(addOrigin);
  }
  if (process.env.RAILWAY_STATIC_URL) {
    const url = process.env.RAILWAY_STATIC_URL.startsWith('http') ? process.env.RAILWAY_STATIC_URL : `https://${process.env.RAILWAY_STATIC_URL}`;
    addOrigin(url);
  }
  if (process.env.NODE_ENV === 'production' && !process.env.FRONTEND_URL && !process.env.FRONTEND_ORIGINS) {
    console.warn('No FRONTEND_URL or FRONTEND_ORIGINS configured in production — falling back to https://aientity.co.uk and https://www.aientity.co.uk.');
    addOrigin('https://aientity.co.uk');
  }

  addOrigin('https://aientity.co.uk');
  addOrigin('https://www.aientity.co.uk');
  set.add('http://localhost:3000');
  set.add('http://127.0.0.1:3000');
  return Array.from(set);
})();

console.log('Allowed CORS origins:', allowedOrigins);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    console.warn('Blocked CORS origin:', origin);
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
  optionsSuccessStatus: 200
}));

// Dynamic sitemap.xml must be served before static files
app.get('/sitemap.xml', async (req, res) => {
  try {
    const db = getDb();
    const xml = await generateSitemapXml(db);
    res.header('Content-Type', 'application/xml; charset=utf-8');
    res.header('Cache-Control', 'public, max-age=3600');
    res.send(xml);
  } catch (err) {
    console.error('Sitemap generation failed:', err);
    res.status(500).send('Failed to generate sitemap');
  }
});

// Serve static assets (index: false so "/" goes through our Hybrid SSR handler)
app.use(express.static('public', { index: false }));

// Helper to load common SEO navigation lists & folder counts
async function loadSeoNavContext(db) {
  const catRows = await db.all('SELECT category, COUNT(*) as count FROM services WHERE status = "approved" GROUP BY category ORDER BY category');
  const categories = catRows.map(c => c.category);
  const categoryCounts = {};
  let totalCount = 0;
  for (const row of catRows) {
    categoryCounts[row.category] = row.count;
    totalCount += row.count;
  }
  const dealsRow = await db.get('SELECT COUNT(*) as total FROM services WHERE status = "approved" AND is_deal = 1');
  const dealsCount = dealsRow?.total || 0;
  const guides = await db.all('SELECT id, slug, title, excerpt, category, related_category, reading_time FROM guides WHERE is_published = 1 ORDER BY id DESC');
  return { categories, categoryCounts, totalCount, dealsCount, guides };
}

// Ensure the database is ready before starting the server
async function startServer() {
  await initializeDatabase();

  // Import routes
  const authRoutes = require('./routes/auth');
  const serviceRoutes = require('./routes/services');
  const favoriteRoutes = require('./routes/favorites');
  const adminRoutes = require('./routes/admin');
  const submissionRoutes = require('./routes/submissions');
  const assistantRoutes = require('./routes/assistant');
  const guideRoutes = require('./routes/guides');

  // API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/services', serviceRoutes);
  app.use('/api/favorites', favoriteRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/submissions', submissionRoutes);
  app.use('/api/assistant', assistantRoutes);
  app.use('/api/guides', guideRoutes);

  // Outbound affiliate & click-tracking redirect (/go/:slug)
  app.get('/go/:slugOrId', async (req, res) => {
    try {
      const db = getDb();
      const param = req.params.slugOrId;
      const service = /^\d+$/.test(param)
        ? await db.get('SELECT * FROM services WHERE id = ?', [param])
        : await db.get('SELECT * FROM services WHERE slug = ?', [param]);

      if (!service) {
        return res.redirect(302, '/');
      }

      await db.run('UPDATE services SET outbound_clicks = COALESCE(outbound_clicks, 0) + 1 WHERE id = ?', [service.id]);

      let target = service.affiliate_url || service.url;
      try {
        const u = new URL(target);
        if (!service.affiliate_url && !u.searchParams.has('ref') && !u.searchParams.has('utm_source')) {
          u.searchParams.set('ref', 'aientity');
          target = u.toString();
        }
      } catch (e) {}

      return res.redirect(302, target);
    } catch (err) {
      console.error('Outbound redirect error:', err);
      return res.redirect(302, '/');
    }
  });

  // =========================================================================
  // HYBRID SSR + OS DEEP-LINK ROUTES
  // =========================================================================

  // 1. Homepage (/)
  app.get('/', async (req, res) => {
    try {
      const db = getDb();
      const navCtx = await loadSeoNavContext(db);
      const services = await db.all('SELECT * FROM services WHERE status = "approved" ORDER BY is_sponsored DESC, is_featured DESC, rating DESC, name ASC LIMIT 300');
      const total = navCtx.totalCount || services.length;

      const { title, description } = buildHomeMeta(total);

      const jsonLd = [
        {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'AI Entity Directory',
          url: `${BASE_URL}/`,
          potentialAction: {
            '@type': 'SearchAction',
            target: `${BASE_URL}/?search={search_term_string}`,
            'query-input': 'required name=search_term_string'
          }
        },
        buildItemListJsonLd('Featured AI Services Directory', services)
      ];

      const initialRoute = { type: 'home' };
      const semanticBlock = renderSemanticHeaderBlock({
        h1: 'AI Entity — Free AI Services & Tools Directory',
        intro: description
      });
      const semanticFooter = renderSemanticFooterBlock({
        categories: navCtx.categories,
        categoryCounts: navCtx.categoryCounts,
        guides: navCtx.guides,
        bestOfList: BEST_OF_PAGES
      });
      const sidebarNavHtml = renderSidebarNavHtml({ ...navCtx, initialRoute });

      const html = renderHybridPage({
        title,
        description,
        canonicalPath: '/',
        jsonLdArray: jsonLd,
        initialRoute,
        initialServices: services,
        semanticBlock,
        semanticFooter,
        sidebarNavHtml,
        gridHeading: 'All Curated AI Tools Directory',
        statusCountText: `Showing all ${total} item(s)`
      });
      res.send(html);
    } catch (err) {
      console.error('SSR Home error:', err);
      res.sendFile(path.join(__dirname, 'public', 'index.html'));
    }
  });

  // 2. Individual Tool Page (/tool/:slug and /tools/:slug alias)
  app.get('/tools/:slug', (req, res) => {
    res.redirect(301, `/tool/${encodeURIComponent(req.params.slug)}`);
  });

  app.get('/tool/:slug', async (req, res) => {
    try {
      const db = getDb();
      const service = await db.get('SELECT * FROM services WHERE slug = ? AND status = "approved"', [req.params.slug]);
      if (!service) {
        return res.status(404).redirect('/');
      }

      const navCtx = await loadSeoNavContext(db);
      const relatedTools = await db.all(
        'SELECT * FROM services WHERE status = "approved" AND category = ? AND id != ? ORDER BY is_featured DESC, rating DESC LIMIT 8',
        [service.category, service.id]
      );
      const catServices = [service, ...relatedTools].slice(0, 9);
      const catSlug = toSlug(service.category);

      const title = `${service.name} — ${service.category} AI Tool Review, Pricing (${service.pricing_model}) & Alternatives | AI Entity`;
      const metaSnippet = truncateDescription(service.description, 115);
      const description = `${service.name} (${service.pricing_model}, ★ ${Number(service.rating || 4.7).toFixed(1)}/5): ${metaSnippet}`;

      const jsonLd = [
        buildSoftwareAppJsonLd(service),
        buildBreadcrumbJsonLd([
          { name: 'AI Entity', url: '/' },
          { name: `${service.category} AI`, url: `/category/${catSlug}` },
          { name: service.name, url: `/tool/${service.slug}` }
        ])
      ];

      const initialRoute = {
        type: 'tool',
        slug: service.slug,
        serviceId: service.id,
        category: service.category
      };
      const semanticBlock = renderSemanticHeaderBlock({
        h1: `${service.name} — ${service.category} AI Tool`,
        intro: description,
        tool: service,
        relatedTools
      });
      const semanticFooter = renderSemanticFooterBlock({
        categories: navCtx.categories,
        categoryCounts: navCtx.categoryCounts,
        guides: navCtx.guides,
        bestOfList: BEST_OF_PAGES
      });
      const sidebarNavHtml = renderSidebarNavHtml({ ...navCtx, initialRoute });

      const html = renderHybridPage({
        title,
        description,
        canonicalPath: `/tool/${service.slug}`,
        ogImage: service.logo_url || undefined,
        jsonLdArray: jsonLd,
        initialRoute,
        initialServices: catServices,
        semanticBlock,
        semanticFooter,
        sidebarNavHtml,
        gridHeading: `${service.category} AI Tools & Alternatives`,
        statusCountText: `Inspecting ${service.name} in ${service.category}`
      });
      res.send(html);
    } catch (err) {
      console.error('SSR Tool error:', err);
      res.sendFile(path.join(__dirname, 'public', 'index.html'));
    }
  });

  // 3. Category Page (/category/:slug)
  app.get('/category/:slug', async (req, res) => {
    try {
      const db = getDb();
      const navCtx = await loadSeoNavContext(db);
      const matchedCategory = findCategoryBySlug(navCtx.categories, req.params.slug);
      if (!matchedCategory) {
        return res.status(404).redirect('/');
      }

      const services = await db.all(
        'SELECT * FROM services WHERE status = "approved" AND category = ? ORDER BY is_sponsored DESC, is_featured DESC, rating DESC, name ASC LIMIT 300',
        [matchedCategory]
      );
      const total = navCtx.categoryCounts[matchedCategory] || services.length;

      const meta = resolveCategoryMeta(matchedCategory, total);

      const canonicalSlug = toSlug(matchedCategory);
      const title = meta.title;
      const description = meta.description;

      const jsonLd = [
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: meta.headline,
          description,
          url: `${BASE_URL}/category/${canonicalSlug}`
        },
        buildItemListJsonLd(meta.headline, services),
        buildBreadcrumbJsonLd([
          { name: 'AI Entity', url: '/' },
          { name: `${matchedCategory} AI`, url: `/category/${canonicalSlug}` }
        ])
      ];

      const initialRoute = { type: 'category', category: matchedCategory, slug: canonicalSlug };
      const semanticBlock = renderSemanticHeaderBlock({
        h1: meta.headline,
        intro: description
      });
      const semanticFooter = renderSemanticFooterBlock({
        categories: navCtx.categories,
        categoryCounts: navCtx.categoryCounts,
        guides: navCtx.guides,
        bestOfList: BEST_OF_PAGES
      });
      const sidebarNavHtml = renderSidebarNavHtml({ ...navCtx, initialRoute });

      const html = renderHybridPage({
        title,
        description,
        canonicalPath: `/category/${canonicalSlug}`,
        jsonLdArray: jsonLd,
        initialRoute,
        initialServices: services,
        semanticBlock,
        semanticFooter,
        sidebarNavHtml,
        gridHeading: `${matchedCategory} AI Tools Directory`,
        statusCountText: `${total} item(s) found in ${matchedCategory}`
      });
      res.send(html);
    } catch (err) {
      console.error('SSR Category error:', err);
      res.sendFile(path.join(__dirname, 'public', 'index.html'));
    }
  });

  // 4. Programmatic "Best Of" Landing Pages (/best/:slug and /best-:slug)
  async function handleBestOfRoute(req, res, rawSlug) {
    try {
      const clean = toSlug(rawSlug).replace(/^best-/, '');
      const page = BEST_OF_PAGES.find(b => b.slug === clean || (b.aliases || []).includes(`best-${clean}`) || (b.aliases || []).includes(rawSlug));
      if (!page) return res.status(404).redirect('/');

      const db = getDb();
      const navCtx = await loadSeoNavContext(db);

      let query = 'SELECT * FROM services WHERE status = "approved"';
      const params = [];
      if (page.category && page.category !== 'all') {
        query += ' AND category = ?';
        params.push(page.category);
      }
      if (page.pricing && page.pricing.length > 0) {
        query += ` AND pricing_model IN (${page.pricing.map(() => '?').join(',')})`;
        params.push(...page.pricing);
      }
      query += ' ORDER BY is_featured DESC, rating DESC, name ASC LIMIT 200';
      const services = await db.all(query, params);

      const jsonLd = [
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: page.title,
          description: page.description,
          url: `${BASE_URL}/best/${page.slug}`
        },
        buildItemListJsonLd(page.h1, services),
        buildBreadcrumbJsonLd([
          { name: 'AI Entity', url: '/' },
          { name: 'Best AI Tools', url: '/guides' },
          { name: page.h1, url: `/best/${page.slug}` }
        ])
      ];

      const initialRoute = {
        type: 'best',
        slug: page.slug,
        category: page.category,
        pricing: page.pricing ? 'free-or-freemium' : 'all',
        headline: page.h1,
        intro: page.intro
      };
      const semanticBlock = renderSemanticHeaderBlock({
        h1: page.h1,
        intro: page.intro
      });
      const semanticFooter = renderSemanticFooterBlock({
        categories: navCtx.categories,
        categoryCounts: navCtx.categoryCounts,
        guides: navCtx.guides,
        bestOfList: BEST_OF_PAGES
      });
      const sidebarNavHtml = renderSidebarNavHtml({ ...navCtx, initialRoute });

      const html = renderHybridPage({
        title: `${page.title} | AI Entity`,
        description: page.description,
        canonicalPath: `/best/${page.slug}`,
        jsonLdArray: jsonLd,
        initialRoute,
        initialServices: services,
        semanticBlock,
        semanticFooter,
        sidebarNavHtml,
        gridHeading: page.h1,
        statusCountText: `${services.length} curated item(s) in ${page.h1}`
      });
      res.send(html);
    } catch (err) {
      console.error('SSR Best-Of error:', err);
      res.sendFile(path.join(__dirname, 'public', 'index.html'));
    }
  }

  app.get('/best/:slug', (req, res) => handleBestOfRoute(req, res, req.params.slug));
  app.get('/best-:slug', (req, res) => handleBestOfRoute(req, res, `best-${req.params.slug}`));

  // 5. Deals & Affiliate Offers Folder (/deals)
  app.get('/deals', async (req, res) => {
    try {
      const db = getDb();
      const navCtx = await loadSeoNavContext(db);
      const deals = await db.all('SELECT * FROM services WHERE status = "approved" AND is_deal = 1 ORDER BY is_sponsored DESC, is_featured DESC, rating DESC');

      const title = DEALS_META.title;
      const description = DEALS_META.description;

      const jsonLd = [
        buildItemListJsonLd('AI Software Deals & Promo Codes', deals),
        buildBreadcrumbJsonLd([
          { name: 'AI Entity', url: '/' },
          { name: 'AI Deals & Offers', url: '/deals' }
        ])
      ];

      const initialRoute = { type: 'deals' };
      const semanticBlock = renderSemanticHeaderBlock({
        h1: DEALS_META.headline,
        intro: description
      });
      const semanticFooter = renderSemanticFooterBlock({
        categories: navCtx.categories,
        categoryCounts: navCtx.categoryCounts,
        guides: navCtx.guides,
        bestOfList: BEST_OF_PAGES
      });
      const sidebarNavHtml = renderSidebarNavHtml({ ...navCtx, initialRoute });

      const html = renderHybridPage({
        title,
        description,
        canonicalPath: '/deals',
        jsonLdArray: jsonLd,
        initialRoute,
        initialServices: deals,
        semanticBlock,
        semanticFooter,
        sidebarNavHtml,
        gridHeading: 'Featured AI Software Deals & Promo Codes',
        statusCountText: `${deals.length} active AI deal(s) available`
      });
      res.send(html);
    } catch (err) {
      console.error('SSR Deals error:', err);
      res.sendFile(path.join(__dirname, 'public', 'index.html'));
    }
  });

  // 6. Content Hub: Guides Index (/guides) & Single Guide (/guides/:slug)
  app.get('/guides', async (req, res) => {
    try {
      const db = getDb();
      const navCtx = await loadSeoNavContext(db);
      const services = await db.all('SELECT * FROM services WHERE status = "approved" ORDER BY is_featured DESC, rating DESC LIMIT 9');
      const title = GUIDES_HUB_META.title;
      const description = GUIDES_HUB_META.description;

      const jsonLd = [
        buildBreadcrumbJsonLd([
          { name: 'AI Entity', url: '/' },
          { name: 'Guides & Comparisons', url: '/guides' }
        ])
      ];

      const initialRoute = { type: 'guides' };
      const semanticBlock = renderSemanticHeaderBlock({
        h1: GUIDES_HUB_META.headline,
        intro: description
      });
      const semanticFooter = renderSemanticFooterBlock({
        categories: navCtx.categories,
        categoryCounts: navCtx.categoryCounts,
        guides: navCtx.guides,
        bestOfList: BEST_OF_PAGES
      });
      const sidebarNavHtml = renderSidebarNavHtml({ ...navCtx, initialRoute });

      const html = renderHybridPage({
        title,
        description,
        canonicalPath: '/guides',
        jsonLdArray: jsonLd,
        initialRoute,
        initialServices: services,
        semanticBlock,
        semanticFooter,
        sidebarNavHtml,
        gridHeading: 'Top Rated AI Tools Featured in Our Guides',
        statusCountText: `${navCtx.guides.length} AI guides & ${BEST_OF_PAGES.length} Best-Of collections`
      });
      res.send(html);
    } catch (err) {
      console.error('SSR Guides error:', err);
      res.sendFile(path.join(__dirname, 'public', 'index.html'));
    }
  });

  app.get('/guides/:slug', async (req, res) => {
    try {
      const db = getDb();
      const guide = await db.get('SELECT * FROM guides WHERE slug = ? AND is_published = 1', [req.params.slug]);
      if (!guide) return res.status(404).redirect('/guides');

      const navCtx = await loadSeoNavContext(db);
      const services = guide.related_category
        ? await db.all('SELECT * FROM services WHERE status = "approved" AND category = ? ORDER BY is_featured DESC, rating DESC LIMIT 6', [guide.related_category])
        : await db.all('SELECT * FROM services WHERE status = "approved" ORDER BY is_featured DESC, rating DESC LIMIT 6');

      const jsonLd = [
        {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: guide.title,
          description: guide.excerpt,
          author: { '@type': 'Organization', name: 'AI Entity' },
          publisher: { '@type': 'Organization', name: 'AI Entity', logo: { '@type': 'ImageObject', url: `${BASE_URL}/images/aie-logo.png` } },
          datePublished: guide.created_at,
          dateModified: guide.updated_at || guide.created_at,
          mainEntityOfPage: `${BASE_URL}/guides/${guide.slug}`
        },
        buildBreadcrumbJsonLd([
          { name: 'AI Entity', url: '/' },
          { name: 'Guides', url: '/guides' },
          { name: guide.title, url: `/guides/${guide.slug}` }
        ])
      ];

      const initialRoute = { type: 'guide', slug: guide.slug };
      const semanticBlock = renderSemanticHeaderBlock({
        h1: guide.title,
        intro: guide.excerpt,
        activeGuide: guide
      });
      const semanticFooter = renderSemanticFooterBlock({
        categories: navCtx.categories,
        categoryCounts: navCtx.categoryCounts,
        guides: navCtx.guides,
        bestOfList: BEST_OF_PAGES
      });
      const sidebarNavHtml = renderSidebarNavHtml({ ...navCtx, initialRoute });

      const guideTitle = guide.meta_title || `${guide.title} | AI Entity`;
      const guideDescription = guide.meta_description || guide.excerpt;

      const html = renderHybridPage({
        title: guideTitle,
        description: guideDescription,
        canonicalPath: `/guides/${guide.slug}`,
        jsonLdArray: jsonLd,
        initialRoute,
        initialServices: services,
        semanticBlock,
        semanticFooter,
        sidebarNavHtml,
        gridHeading: `Mentioned ${guide.related_category || ''} AI Tools`.trim(),
        statusCountText: `Reading Guide: ${guide.title}`
      });
      res.send(html);
    } catch (err) {
      console.error('SSR Guide detail error:', err);
      res.sendFile(path.join(__dirname, 'public', 'index.html'));
    }
  });

  // 7. Programmatic Tool Comparison Pages (/compare/:slugA-vs-:slugB)
  app.get('/compare/:pair', async (req, res) => {
    try {
      const parts = String(req.params.pair || '').split('-vs-');
      if (parts.length !== 2) return res.status(404).redirect('/guides');

      const db = getDb();
      const toolA = await db.get('SELECT * FROM services WHERE slug = ? AND status = "approved"', [parts[0]]);
      const toolB = await db.get('SELECT * FROM services WHERE slug = ? AND status = "approved"', [parts[1]]);
      if (!toolA || !toolB) return res.status(404).redirect('/guides');

      const navCtx = await loadSeoNavContext(db);
      const baseCompareTitle = `${toolA.name} vs ${toolB.name} (2026): Which AI Is Best?`;
      const title = baseCompareTitle.length <= 49 ? `${baseCompareTitle} | AI Entity` : baseCompareTitle;
      const description = `Side-by-side comparison of ${toolA.name} (${toolA.pricing_model}, ★ ${Number(toolA.rating || 4.7).toFixed(1)}) vs ${toolB.name} (${toolB.pricing_model}, ★ ${Number(toolB.rating || 4.7).toFixed(1)}) in 2026. Compare features, pricing & limits.`;

      const jsonLd = [
        buildBreadcrumbJsonLd([
          { name: 'AI Entity', url: '/' },
          { name: 'Comparisons', url: '/guides' },
          { name: `${toolA.name} vs ${toolB.name}`, url: `/compare/${toolA.slug}-vs-${toolB.slug}` }
        ])
      ];

      const initialRoute = { type: 'compare', slugA: toolA.slug, slugB: toolB.slug, toolA, toolB };
      const semanticBlock = renderSemanticHeaderBlock({
        h1: `${toolA.name} vs ${toolB.name}`,
        intro: description,
        comparison: { toolA, toolB }
      });
      const semanticFooter = renderSemanticFooterBlock({
        categories: navCtx.categories,
        categoryCounts: navCtx.categoryCounts,
        guides: navCtx.guides,
        bestOfList: BEST_OF_PAGES
      });
      const sidebarNavHtml = renderSidebarNavHtml({ ...navCtx, initialRoute });

      const html = renderHybridPage({
        title,
        description,
        canonicalPath: `/compare/${toolA.slug}-vs-${toolB.slug}`,
        jsonLdArray: jsonLd,
        initialRoute,
        initialServices: [toolA, toolB],
        semanticBlock,
        semanticFooter,
        sidebarNavHtml,
        gridHeading: `${toolA.name} vs ${toolB.name} Overview`,
        statusCountText: `Comparing ${toolA.name} vs ${toolB.name}`
      });
      res.send(html);
    } catch (err) {
      console.error('SSR Compare error:', err);
      res.sendFile(path.join(__dirname, 'public', 'index.html'));
    }
  });

  // Standalone utility pages
  app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
  });

  app.get('/register', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'register.html'));
  });

  app.get('/profile', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'profile.html'));
  });

  app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin.html'));
  });

  app.get('/submit', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'submit.html'));
  });

  // Start background weekly link & pricing monitor
  scheduleWeeklyLinkCheck();

  app.listen(PORT, () => {
    const emailProvider = getEmailProvider();
    console.log(`✅ Server running on port ${PORT}`);
    console.log(`🌐 Railway URL: https://${process.env.RAILWAY_STATIC_URL || 'localhost'}`);
    console.log(`👤 Admin: s.arsov@gmail.com`);
    console.log(`📧 Outgoing email: ${emailProvider ? `${emailProvider.toUpperCase()} enabled` : 'disabled (set RESEND_API_KEY or SMTP_HOST)'}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
});

