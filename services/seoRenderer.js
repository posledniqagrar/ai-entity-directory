const fs = require('fs');
const path = require('path');
const { escapeHtml, toSlug } = require('./slugify');
const { CATEGORY_META, BEST_OF_PAGES } = require('./contentData');

const BASE_URL = (process.env.FRONTEND_URL || 'https://www.aientity.co.uk').replace(/\/+$/, '');
const INDEX_HTML_PATH = path.join(__dirname, '..', 'public', 'index.html');

function getTemplateHtml() {
  return fs.readFileSync(INDEX_HTML_PATH, 'utf8');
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
    sameAs: service.url,
    image: service.logo_url || `${BASE_URL}/images/aie-logo.png`,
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
      item: item.url.startsWith('http') ? item.url : `${BASE_URL}${item.url}`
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

function renderServiceCardsHtml(services) {
  if (!services || !services.length) {
    return '<div class="text-center text-gray-400 col-span-full py-8 text-xs font-semibold">No AI services found in this folder.</div>';
  }
  return services.map(service => {
    const desc = service.description || '';
    const shortDesc = desc.length > 110 ? desc.slice(0, 110) + '...' : desc;
    const logo = service.logo_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(service.name)}&background=8b5cf6&color=fff`;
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
                <h2 class="font-semibold text-sm text-white/95 tracking-wide leading-snug"><a href="/tool/${escapeHtml(service.slug)}" class="hover:text-purple-300 transition">${escapeHtml(service.name)}</a></h2>
                <div class="flex flex-wrap items-center gap-1 mt-0.5">
                  <span class="text-[9px] px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-300 border border-blue-500/20 font-semibold">${escapeHtml(pricing)}</span>
                  <span class="text-[9px] text-yellow-400 font-semibold">★ ${rating}</span>
                  ${service.is_sponsored ? '<span class="text-[8px] px-1.5 py-0.5 bg-amber-500/15 text-amber-300 border border-amber-500/25 font-bold rounded uppercase">Sponsored</span>' : ''}
                  ${service.deal_badge ? `<span class="text-[8px] px-1.5 py-0.5 bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 font-bold rounded uppercase">${escapeHtml(service.deal_badge)}</span>` : ''}
                </div>
              </div>
            </div>
          </div>
          <p class="text-white/65 text-[11px] leading-normal mt-2">${escapeHtml(shortDesc)}</p>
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

function renderSemanticSeoBlock({ h1, intro, tool, relatedTools = [], categories = [], guides = [], bestOfList = [], activeGuide = null, comparison = null }) {
  const catLinks = categories.map(c => {
    const slug = toSlug(c);
    return `<a href="/category/${escapeHtml(slug)}">${escapeHtml(c)} AI Tools</a>`;
  }).join(' · ');

  const bestLinks = bestOfList.map(b => `<a href="/best/${escapeHtml(b.slug)}">${escapeHtml(b.h1)}</a>`).join(' · ');
  const guideLinks = guides.map(g => `<a href="/guides/${escapeHtml(g.slug)}">${escapeHtml(g.title)}</a>`).join(' · ');

  let detailHtml = '';
  if (tool) {
    const relatedHtml = relatedTools.map(r => `<li><a href="/tool/${escapeHtml(r.slug)}">${escapeHtml(r.name)}</a> — ${escapeHtml((r.description || '').slice(0, 120))}</li>`).join('');
    detailHtml = `
      <article itemscope itemtype="https://schema.org/SoftwareApplication">
        <h2 itemprop="name">${escapeHtml(tool.name)} — ${escapeHtml(tool.category)} AI Tool</h2>
        <p><strong>Pricing:</strong> ${escapeHtml(tool.pricing_model || 'Freemium')} (${escapeHtml(tool.pricing_details || '')}) | <strong>Rating:</strong> ${Number(tool.rating || 4.7).toFixed(1)} / 5 (${Number(tool.rating_count || 25)} reviews)</p>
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
        <h2>${escapeHtml(comparison.toolA.name)} vs ${escapeHtml(comparison.toolB.name)}</h2>
        <p>Compare ${escapeHtml(comparison.toolA.name)} (${escapeHtml(comparison.toolA.pricing_model)}, ★ ${comparison.toolA.rating}) against ${escapeHtml(comparison.toolB.name)} (${escapeHtml(comparison.toolB.pricing_model)}, ★ ${comparison.toolB.rating}).</p>
        <h3>${escapeHtml(comparison.toolA.name)}</h3><p>${escapeHtml(comparison.toolA.description)}</p>
        <h3>${escapeHtml(comparison.toolB.name)}</h3><p>${escapeHtml(comparison.toolB.description)}</p>
      </article>`;
  }

  return `<section id="seo-semantic-hub" class="sr-only" aria-label="AI Entity Directory Index">
    <h1>${escapeHtml(h1)}</h1>
    <p>${escapeHtml(intro)}</p>
    ${detailHtml}
    <nav aria-label="AI Tool Categories">${catLinks} · <a href="/deals">AI Software Deals & Discounts</a> · <a href="/guides">AI Guides & Comparisons</a> · <a href="/submit">Submit an AI Tool</a></nav>
    <nav aria-label="Best AI Tools Lists">${bestLinks}</nav>
    <nav aria-label="AI Directory Guides">${guideLinks}</nav>
  </section>`;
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
  statusCountText = ''
}) {
  let html = getTemplateHtml();
  const canonicalUrl = `${BASE_URL}${canonicalPath === '/' ? '' : canonicalPath}`;
  const ogUrl = `${BASE_URL}${canonicalPath}`;
  const imageUrl = ogImage || `${BASE_URL}/images/aie-logo.png?v=8`;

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

  if (initialServices && initialServices.length > 0) {
    html = html.replace(
      /<!-- SSR_GRID_START -->[\s\S]*?<!-- SSR_GRID_END -->/,
      renderServiceCardsHtml(initialServices)
    );
  }
  if (statusCountText) {
    html = html.replace(
      '<span id="status-bar-count">Loading items...</span>',
      `<span id="status-bar-count">${escapeHtml(statusCountText)}</span>`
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

  // Popular comparison pairs
  const comparePairs = [
    'chatgpt-vs-claude',
    'chatgpt-vs-gemini',
    'claude-vs-gemini',
    'jasper-vs-copy-ai',
    'grammarly-vs-quillbot'
  ];
  for (const pair of comparePairs) {
    urls.push({
      loc: `${BASE_URL}/compare/${pair}`,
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
  // Allow friendly aliases like "video-editing" -> "Video", "writing" -> "Text"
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
  buildSoftwareAppJsonLd,
  buildBreadcrumbJsonLd,
  buildItemListJsonLd,
  renderSemanticSeoBlock,
  renderHybridPage,
  generateSitemapXml,
  findCategoryBySlug
};
