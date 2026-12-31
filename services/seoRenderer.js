const fs = require('fs');
const path = require('path');
const { escapeHtml, toSlug } = require('./slugify');
const { CATEGORY_META, BEST_OF_PAGES } = require('./contentData');

const rawBaseUrl = (process.env.FRONTEND_URL || 'https://www.aientity.co.uk').replace(/\/+$/, '');
const BASE_URL = rawBaseUrl.replace(/^http:\/\//i, 'https://');
const INDEX_HTML_PATH = path.join(__dirname, '..', 'public', 'index.html');

const CATEGORY_ICONS = {
  Text: '✍️',
  Image: '🖼️',
  Video: '🎬',
  Audio: '🔊',
  Code: '💻',
  Productivity: '⚡',
  Data: '📊'
};

const POPULAR_COMPARISONS = [
  { pair: 'chatgpt-vs-claude', label: 'ChatGPT vs Claude' },
  { pair: 'chatgpt-vs-gemini', label: 'ChatGPT vs Gemini' },
  { pair: 'claude-vs-gemini', label: 'Claude vs Gemini' },
  { pair: 'jasper-vs-copy-ai', label: 'Jasper vs Copy.ai' },
  { pair: 'grammarly-vs-quillbot', label: 'Grammarly vs Quillbot' }
];

function getTemplateHtml() {
  return fs.readFileSync(INDEX_HTML_PATH, 'utf8');
}

function ensureHttpsUrl(url) {
  if (!url) return url;
  const trimmed = String(url).trim();
  if (/^http:\/\//i.test(trimmed)) {
    return trimmed.replace(/^http:\/\//i, 'https://');
  }
  return trimmed;
}

function truncateDescription(text, maxLen = 240) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean || clean.length <= maxLen) return clean;
  const slice = clean.slice(0, maxLen);
  // Prefer ending on a complete sentence between 55% and 100% of maxLen
  const minSentencePos = Math.floor(maxLen * 0.55);
  const lastSentenceEnd = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('! '), slice.lastIndexOf('? '));
  if (lastSentenceEnd >= minSentencePos) {
    return slice.slice(0, lastSentenceEnd + 1).trim();
  }
  if (/[.!?]$/.test(slice)) {
    return slice;
  }
  // Otherwise break cleanly on a word boundary
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > 40 ? slice.slice(0, lastSpace) : slice;
  return cut.replace(/[,;:\-]+$/, '').trim() + '…';
}

function buildSoftwareAppJsonLd(service) {
  const pricing = (service.pricing_model || 'Freemium').toLowerCase();
  const isFreeOrFreemium = pricing === 'free' || pricing === 'freemium' || pricing === 'open source';
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: service.name,
    description: service.description,
    url: `${BASE_URL}/tool/${service.slug}`,
    sameAs: ensureHttpsUrl(service.url),
    image: ensureHttpsUrl(service.logo_url) || `${BASE_URL}/images/aie-logo.png`,
    applicationCategory: `${service.category}Application`,
    operatingSystem: 'Web, Windows, macOS, iOS, Android',
    offers: {
      '@type': 'Offer',
      price: isFreeOrFreemium ? '0' : '19.00',
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      description: service.pricing_details || service.pricing_model || 'Freemium'
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: Number(service.rating || 4.7).toFixed(1),
      bestRating: '5',
      worstRating: '1',
      ratingCount: Number(service.rating_count || 25)
    }
  };
}

function buildBreadcrumbJsonLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url.startsWith('http') ? ensureHttpsUrl(item.url) : `${BASE_URL}${item.url}`
    }))
  };
}

function buildItemListJsonLd(name, services) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    numberOfItems: services.length,
    itemListElement: services.slice(0, 30).map((s, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: s.name,
      url: `${BASE_URL}/tool/${s.slug}`
    }))
  };
}

function renderSidebarNavHtml({ categories = [], categoryCounts = {}, totalCount = 0, dealsCount = 0, initialRoute = {} } = {}) {
  const activeType = initialRoute.type || 'home';
  const activeCategory = initialRoute.category || 'all';
  const isHome = activeType === 'home';
  const isDeals = activeType === 'deals';
  const isGuides = activeType === 'guides' || activeType === 'guide' || activeType === 'compare';

  const catLinks = categories.map(cat => {
    const slug = toSlug(cat);
    const cnt = categoryCounts[cat] || 0;
    const icon = CATEGORY_ICONS[cat] || '📁';
    const active = activeType === 'category' && activeCategory === cat;
    return `<a href="/category/${escapeHtml(slug)}" onclick="event.preventDefault(); selectCategory('${escapeHtml(cat)}')" class="flex items-center justify-between px-3 py-1.5 rounded-lg cursor-pointer hover:bg-white/10 text-white/90 text-xs font-medium transition ${active ? 'bg-white/10 border border-white/10' : ''}">
      <span class="flex items-center space-x-2"><span>${icon}</span><span>${escapeHtml(cat)}</span></span>
      <span class="text-[10px] text-white/50 font-mono">${cnt}</span>
    </a>`;
  }).join('\n');

  return `
    <a href="/" onclick="event.preventDefault(); selectCategory('all')" class="flex items-center justify-between px-3 py-1.5 rounded-lg cursor-pointer hover:bg-white/10 text-white/90 text-xs font-medium transition ${isHome ? 'bg-white/10 border border-white/10' : ''}">
      <span class="flex items-center space-x-2"><span>📂</span><span>All Services</span></span>
      <span class="text-[10px] text-white/50 font-mono">${totalCount}</span>
    </a>
    ${catLinks}
    <div class="border-b border-white/10 my-2"></div>
    <a href="/deals" onclick="event.preventDefault(); openDealsFolder()" class="flex items-center justify-between px-3 py-1.5 rounded-lg cursor-pointer hover:bg-white/10 text-emerald-300 text-xs font-semibold transition ${isDeals ? 'bg-emerald-500/15 border border-emerald-500/30' : ''}">
      <span class="flex items-center space-x-2"><span>🎁</span><span>Deals &amp; Offers</span></span>
      <span class="text-[10px] text-emerald-300/75 font-mono">${dealsCount}</span>
    </a>
    <a href="/guides" onclick="event.preventDefault(); openGuidesHub()" class="flex items-center space-x-2 px-3 py-1.5 rounded-lg cursor-pointer hover:bg-white/10 text-purple-200 text-xs font-semibold transition ${isGuides ? 'bg-purple-500/15 border border-purple-500/30' : ''}">
      <span>📚</span><span>Guides &amp; Best-Of</span>
    </a>
    <a href="/profile" onclick="event.preventDefault(); goToFavoritesPage()" class="flex items-center space-x-2 px-3 py-1.5 rounded-lg cursor-pointer hover:bg-white/10 text-white/90 text-xs font-medium transition">
      <span>⭐</span><span>Favorites Folder</span>
    </a>
    <a href="/submit" class="mt-1 flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer bg-purple-600/25 hover:bg-purple-600/40 border border-purple-400/40 text-white text-xs font-bold transition shadow-sm">
      <span class="flex items-center space-x-2"><span>📝</span><span>Submit AI Service</span></span>
      <span class="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-200 font-bold">FREE</span>
    </a>`;
}

function renderServiceCardsHtml(services) {
  if (!services || !services.length) {
    return '<div class="text-center text-gray-400 col-span-full py-8 text-xs font-semibold">No AI services found in this folder.</div>';
  }
  return services.map(service => {
    const desc = service.description || '';
    const summaryDesc = truncateDescription(desc, 240);
    const isLong = desc.replace(/\s+/g, ' ').trim().length > summaryDesc.length;
    const logo = ensureHttpsUrl(service.logo_url) || `https://ui-avatars.com/api/?name=${encodeURIComponent(service.name)}&background=8b5cf6&color=fff`;
    const pricing = service.pricing_model || 'Freemium';
    const rating = Number(service.rating || 4.7).toFixed(1);
    const relAttr = service.dofollow ? 'noopener' : (service.is_sponsored || service.affiliate_url ? 'sponsored noopener noreferrer' : 'noopener noreferrer');
    const outUrl = `/go/${encodeURIComponent(service.slug || service.id)}`;
    return `<article class="h-full bg-[#1b1c35]/65 hover:bg-[#20213d]/85 rounded-lg border border-white/10 hover:border-white/20 transition-all duration-200 shadow flex flex-col justify-between relative overflow-hidden group">
      <div class="p-4 flex-grow flex flex-col justify-between">
        <div>
          <div class="flex items-start justify-between mb-2">
            <div class="flex items-center space-x-2.5">
              <img src="${escapeHtml(logo)}" alt="${escapeHtml(service.name)} logo" loading="lazy" class="w-10 h-10 rounded-md border border-white/10 shadow object-cover">
              <div>
                <h3 class="font-semibold text-sm text-white/95 tracking-wide leading-snug"><a href="/tool/${escapeHtml(service.slug)}" class="hover:text-purple-300 transition">${escapeHtml(service.name)}</a></h3>
                <div class="flex flex-wrap items-center gap-1 mt-0.5">
                  <span class="text-[9px] px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-300 border border-blue-500/20 font-semibold">${escapeHtml(pricing)}</span>
                  <span class="text-[9px] text-yellow-400 font-semibold">★ ${rating}</span>
                  ${service.is_sponsored ? '<span class="text-[8px] px-1.5 py-0.5 bg-amber-500/15 text-amber-300 border border-amber-500/25 font-bold rounded uppercase">Sponsored</span>' : ''}
                  ${service.deal_badge ? `<span class="text-[8px] px-1.5 py-0.5 bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 font-bold rounded uppercase">${escapeHtml(service.deal_badge)}</span>` : ''}
                </div>
              </div>
            </div>
          </div>
          <p class="text-white/65 text-[11px] leading-normal mt-2 line-clamp-3">${escapeHtml(summaryDesc)}</p>
          ${isLong ? `<a href="/tool/${escapeHtml(service.slug)}" class="inline-block mt-1 text-[11px] text-purple-400 hover:text-purple-300 font-semibold hover:underline">Read More</a>` : ''}
        </div>
        <div class="flex items-center justify-between mt-3.5 border-t border-white/5 pt-2.5">
          <a href="/category/${escapeHtml(toSlug(service.category))}" class="text-[9px] px-2 py-0.5 bg-purple-500/10 text-purple-300 rounded border border-purple-500/20 font-semibold">${escapeHtml(service.category)}</a>
          <div class="flex items-center space-x-2">
            <a href="/tool/${escapeHtml(service.slug)}" class="text-purple-400 hover:text-purple-300 text-xs font-semibold">Properties</a>
            <span class="text-white/10 text-xs">|</span>
            <a href="${escapeHtml(outUrl)}" target="_blank" rel="${relAttr}" class="text-purple-400 hover:text-purple-300 text-xs font-semibold">Launch →</a>
          </div>
        </div>
      </div>
    </article>`;
  }).join('\n');
}

function renderSemanticHeaderBlock({ h1, intro, tool, relatedTools = [], activeGuide = null, comparison = null }) {
  let detailHtml = '';
  if (tool) {
    const relatedHtml = relatedTools
      .map(r => `<li><a href="/tool/${escapeHtml(r.slug)}">${escapeHtml(r.name)}</a> — ${escapeHtml(truncateDescription(r.description, 160))}</li>`)
      .join('');
    detailHtml = `
      <article itemscope itemtype="https://schema.org/SoftwareApplication">
        <h2 itemprop="name">${escapeHtml(tool.name)} — ${escapeHtml(tool.category)} AI Tool Overview</h2>
        <p><strong>Pricing:</strong> ${escapeHtml(tool.pricing_model || 'Freemium')}${tool.pricing_details ? ` (${escapeHtml(tool.pricing_details)})` : ''} | <strong>Rating:</strong> ${Number(tool.rating || 4.7).toFixed(1)} / 5 (${Number(tool.rating_count || 25)} reviews)</p>
        <p itemprop="description">${escapeHtml(tool.description)}</p>
        <p><a href="/go/${escapeHtml(tool.slug)}" rel="${tool.dofollow ? 'noopener' : 'noopener noreferrer'}">Launch ${escapeHtml(tool.name)}</a> | <a href="/category/${escapeHtml(toSlug(tool.category))}">More ${escapeHtml(tool.category)} AI Tools</a></p>
        ${relatedHtml ? `<h3>Related ${escapeHtml(tool.category)} AI Tools</h3><ul>${relatedHtml}</ul>` : ''}
      </article>`;
  } else if (activeGuide) {
    detailHtml = `
      <article>
        <h2>${escapeHtml(activeGuide.title)}</h2>
        <p>${escapeHtml(activeGuide.excerpt)}</p>
        <div>${activeGuide.content}</div>
      </article>`;
  } else if (comparison) {
    detailHtml = `
      <article>
        <h2>${escapeHtml(comparison.toolA.name)} vs ${escapeHtml(comparison.toolB.name)} Comparison</h2>
        <p>Compare ${escapeHtml(comparison.toolA.name)} (${escapeHtml(comparison.toolA.pricing_model)}, ★ ${comparison.toolA.rating}) against ${escapeHtml(comparison.toolB.name)} (${escapeHtml(comparison.toolB.pricing_model)}, ★ ${comparison.toolB.rating}).</p>
        <h3>${escapeHtml(comparison.toolA.name)}</h3><p>${escapeHtml(comparison.toolA.description)}</p>
        <h3>${escapeHtml(comparison.toolB.name)}</h3><p>${escapeHtml(comparison.toolB.description)}</p>
      </article>`;
  }

  return `<header id="seo-page-header" class="sr-only">
    <h1>${escapeHtml(h1)}</h1>
    <p>${escapeHtml(intro)}</p>
    ${detailHtml}
  </header>`;
}

function renderSemanticFooterBlock({ categories = [], categoryCounts = {}, guides = [], bestOfList = [] }) {
  const catItems = categories.map(c => {
    const slug = toSlug(c);
    const cnt = categoryCounts[c];
    const suffix = cnt ? ` (${cnt})` : '';
    return `<li><a href="/category/${escapeHtml(slug)}">${escapeHtml(c)} AI Tools${suffix}</a></li>`;
  }).join('');

  const bestItems = bestOfList
    .map(b => `<li><a href="/best/${escapeHtml(b.slug)}">${escapeHtml(b.h1)}</a></li>`)
    .join('');

  const guideItems = guides
    .map(g => `<li><a href="/guides/${escapeHtml(g.slug)}">${escapeHtml(g.title)}</a></li>`)
    .join('');

  const compareItems = POPULAR_COMPARISONS
    .map(c => `<li><a href="/compare/${escapeHtml(c.pair)}">${escapeHtml(c.label)}</a></li>`)
    .join('');

  return `<footer id="seo-directory-footer" class="sr-only" aria-label="AI Entity Directory Index">
    <nav aria-label="AI Tool Categories">
      <h2>Browse AI Tools by Category</h2>
      <ul>
        ${catItems}
        <li><a href="/deals">AI Software Deals &amp; Promo Codes</a></li>
        <li><a href="/guides">AI Guides &amp; Tool Comparisons</a></li>
        <li><a href="/submit">Submit an AI Tool</a></li>
      </ul>
    </nav>
    <nav aria-label="Featured AI Collections">
      <h2>Featured AI Deals &amp; Curated Collections</h2>
      <ul>${bestItems}</ul>
    </nav>
    <nav aria-label="AI Guides and Comparisons">
      <h2>AI Guides &amp; Side-by-Side Comparisons</h2>
      <ul>${guideItems}${compareItems}</ul>
    </nav>
  </footer>`;
}

// Backwards-compatible helper retained for external callers if any
function renderSemanticSeoBlock(opts) {
  return renderSemanticHeaderBlock(opts);
}

function renderHybridPage({
  title,
  description,
  canonicalPath,
  ogImage,
  jsonLdArray = [],
  initialRoute = {},
  initialServices = [],
  semanticBlock = '',
  semanticFooter = '',
  sidebarNavHtml = '',
  gridHeading = 'All Curated AI Tools Directory',
  statusCountText = ''
}) {
  let html = getTemplateHtml();
  const normalizedCanonicalPath = canonicalPath === '/' ? '/' : canonicalPath;
  const canonicalUrl = `${BASE_URL}${normalizedCanonicalPath}`;
  const ogUrl = `${BASE_URL}${normalizedCanonicalPath}`;
  const imageUrl = ensureHttpsUrl(ogImage) || `${BASE_URL}/images/aie-logo.png?v=8`;

  const seoHeadBlock = `
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}">
    <meta name="keywords" content="ai directory, ai tools directory, free ai tools, best artificial intelligence software, ai software deals, ai tool comparisons">
    <meta name="author" content="AI Entity">
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
    <meta property="og:type" content="${initialRoute.type === 'guide' ? 'article' : 'website'}">
    <meta property="og:url" content="${escapeHtml(ogUrl)}">
    <meta property="og:title" content="${escapeHtml(title)}">
    <meta property="og:description" content="${escapeHtml(description)}">
    <meta property="og:image" content="${escapeHtml(imageUrl)}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:url" content="${escapeHtml(ogUrl)}">
    <meta name="twitter:title" content="${escapeHtml(title)}">
    <meta name="twitter:description" content="${escapeHtml(description)}">
    <meta name="twitter:image" content="${escapeHtml(imageUrl)}">
    ${jsonLdArray.map(obj => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`).join('\n    ')}
    <script>window.__INITIAL_ROUTE__ = ${JSON.stringify(initialRoute).replace(/</g, '\\u003c')};</script>
  `;

  html = html.replace(/<!-- SEO_HEAD_START -->[\s\S]*?<!-- SEO_HEAD_END -->/, seoHeadBlock);
  html = html.replace(/<!-- SEO_SEMANTIC_START -->[\s\S]*?<!-- SEO_SEMANTIC_END -->/, semanticBlock);
  html = html.replace(/<!-- SEO_FOOTER_START -->[\s\S]*?<!-- SEO_FOOTER_END -->/, semanticFooter);

  if (sidebarNavHtml) {
    html = html.replace(/<!-- SSR_NAV_START -->[\s\S]*?<!-- SSR_NAV_END -->/, sidebarNavHtml);
  }
  if (gridHeading) {
    html = html.replace(
      /<!-- SSR_GRID_HEADING_START -->[\s\S]*?<!-- SSR_GRID_HEADING_END -->/,
      `<h2 id="directory-section-heading" class="sr-only">${escapeHtml(gridHeading)}</h2>`
    );
  }
  if (initialServices && initialServices.length > 0) {
    html = html.replace(
      /<!-- SSR_GRID_START -->[\s\S]*?<!-- SSR_GRID_END -->/,
      renderServiceCardsHtml(initialServices)
    );
  }
  if (statusCountText) {
    html = html.replace(
      '<span id="status-bar-count" class="truncate">Loading items...</span>',
      `<span id="status-bar-count" class="truncate">${escapeHtml(statusCountText)}</span>`
    );
  }
  return html;
}

async function generateSitemapXml(db) {
  const today = new Date().toISOString().split('T')[0];
  const services = await db.all('SELECT slug, approved_at, created_at FROM services WHERE status = "approved" AND slug IS NOT NULL ORDER BY is_featured DESC, name ASC');
  const categories = await db.all('SELECT DISTINCT category FROM services WHERE status = "approved" ORDER BY category ASC');
  const guides = await db.all('SELECT slug, updated_at FROM guides WHERE is_published = 1 ORDER BY id DESC');

  const urls = [
    { loc: `${BASE_URL}/`, lastmod: today, changefreq: 'daily', priority: '1.0' },
    { loc: `${BASE_URL}/deals`, lastmod: today, changefreq: 'daily', priority: '0.9' },
    { loc: `${BASE_URL}/guides`, lastmod: today, changefreq: 'weekly', priority: '0.85' },
    { loc: `${BASE_URL}/submit`, lastmod: today, changefreq: 'weekly', priority: '0.8' }
  ];

  for (const cat of categories) {
    urls.push({
      loc: `${BASE_URL}/category/${toSlug(cat.category)}`,
      lastmod: today,
      changefreq: 'daily',
      priority: '0.9'
    });
  }

  for (const best of BEST_OF_PAGES) {
    urls.push({
      loc: `${BASE_URL}/best/${best.slug}`,
      lastmod: today,
      changefreq: 'weekly',
      priority: '0.85'
    });
  }

  for (const guide of guides) {
    const lm = guide.updated_at ? String(guide.updated_at).split(' ')[0] : today;
    urls.push({
      loc: `${BASE_URL}/guides/${guide.slug}`,
      lastmod: lm,
      changefreq: 'monthly',
      priority: '0.8'
    });
  }

  for (const service of services) {
    const lm = (service.approved_at || service.created_at || today).toString().split(' ')[0];
    urls.push({
      loc: `${BASE_URL}/tool/${service.slug}`,
      lastmod: lm,
      changefreq: 'weekly',
      priority: '0.8'
    });
  }

  for (const comp of POPULAR_COMPARISONS) {
    urls.push({
      loc: `${BASE_URL}/compare/${comp.pair}`,
      lastmod: today,
      changefreq: 'monthly',
      priority: '0.75'
    });
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url>
    <loc>${escapeHtml(u.loc)}</loc>
    <lastmod>${escapeHtml(u.lastmod)}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`).join('\n')}
</urlset>`;
}

function findCategoryBySlug(categories, slug) {
  const target = toSlug(slug);
  const aliasMap = {
    'video-editing': 'Video',
    'videos': 'Video',
    'writing': 'Text',
    'copywriting': 'Text',
    'chat': 'Text',
    'images': 'Image',
    'art': 'Image',
    'design': 'Image',
    'voice': 'Audio',
    'music': 'Audio',
    'coding': 'Code',
    'developer': 'Code',
    'development': 'Code',
    'analytics': 'Data'
  };
  if (aliasMap[target]) {
    const foundAlias = categories.find(c => c.toLowerCase() === aliasMap[target].toLowerCase());
    if (foundAlias) return foundAlias;
  }
  return categories.find(c => toSlug(c) === target) || null;
}

module.exports = {
  BASE_URL,
  CATEGORY_META,
  BEST_OF_PAGES,
  POPULAR_COMPARISONS,
  ensureHttpsUrl,
  truncateDescription,
  buildSoftwareAppJsonLd,
  buildBreadcrumbJsonLd,
  buildItemListJsonLd,
  renderSidebarNavHtml,
  renderSemanticHeaderBlock,
  renderSemanticFooterBlock,
  renderSemanticSeoBlock,
  renderHybridPage,
  generateSitemapXml,
  findCategoryBySlug
};
