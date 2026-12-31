const assert = require('assert');
const http = require('http');

const BASE_URL = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';

function fetchPage(path, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(`${BASE_URL}${path}`);
    const req = http.request({
      hostname: url.hostname,
      port: url.port || 80,
      path: `${url.pathname}${url.search}`,
      method: 'GET',
      headers
    }, (res) => {
      let text = '';
      res.setEncoding('utf8');
      res.on('data', chunk => { text += chunk; });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text }));
    });
    req.on('error', reject);
    req.end();
  });
}

function stripScriptTags(html) {
  return html.replace(/<script[\s\S]*?<\/script>/gi, '');
}

async function runSeoTests() {
  // 1. Homepage SEO checks
  const home = await fetchPage('/');
  assert.strictEqual(home.status, 200, `Expected 200 on /, got ${home.status}`);
  const html = home.text;
  const visibleMarkup = stripScriptTags(html);

  // Title tag: keyword-front-loaded and <= 65 chars
  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  assert.ok(titleMatch, 'Homepage must have a <title> tag');
  assert.strictEqual(
    titleMatch[1],
    'Free AI Services, Tools Directory &amp; Software Deals | AI Entity',
    `Unexpected title: ${titleMatch[1]}`
  );

  // Meta description: present, 140-160 chars, mentions free and freemium AI tools
  const descMatch = html.match(/<meta name="description" content="([^"]+)">/i);
  assert.ok(descMatch, 'Homepage must have a meta description');
  const decodedDesc = descMatch[1].replace(/&amp;/g, '&');
  assert.ok(
    decodedDesc.length >= 140 && decodedDesc.length <= 160,
    `Expected meta description 140-160 chars, got ${decodedDesc.length}: "${decodedDesc}"`
  );
  assert.ok(
    /\d+\+ free and freemium AI tools/i.test(decodedDesc),
    `Meta description should mention "<count>+ free and freemium AI tools": "${decodedDesc}"`
  );

  // Canonical & HTTPS
  const canonicalMatch = html.match(/<link rel="canonical" href="([^"]+)">/i);
  assert.ok(canonicalMatch, 'Homepage must have canonical link');
  assert.strictEqual(canonicalMatch[1], 'https://www.aientity.co.uk/');
  assert.ok(!/http:\/\/(www\.)?aientity\.co\.uk/i.test(html), 'HTML must not contain insecure http://aientity.co.uk URLs');
  assert.ok(!/<img[^>]+src="http:\/\//i.test(visibleMarkup), 'No <img> should load over insecure http://');

  // Heading hierarchy (in non-script HTML DOM):
  // - Exactly 1 <h1>
  // - Small number of semantic <h2> section headings (not 120+ tool cards!)
  // - 100+ <h3> tool card headings
  const h1Count = (visibleMarkup.match(/<h1[\s>]/gi) || []).length;
  const h2Matches = visibleMarkup.match(/<h2[\s>][^<]*<\/h2>/gi) || [];
  const h3Count = (visibleMarkup.match(/<h3[\s>]/gi) || []).length;
  assert.strictEqual(h1Count, 1, `Expected exactly 1 <h1> on homepage, got ${h1Count}`);
  assert.ok(h2Matches.length >= 3 && h2Matches.length <= 10, `Expected 3-10 topical <h2> headings, got ${h2Matches.length}: ${h2Matches.join(', ')}`);
  assert.ok(h3Count >= 100, `Expected 100+ <h3> tool card titles, got ${h3Count}`);

  // No dense inline link wall at the top of the DOM; footer has structured <ul><li> lists
  assert.ok(visibleMarkup.includes('<header id="seo-page-header"'), 'Should have clean semantic header');
  assert.ok(visibleMarkup.includes('<footer id="seo-directory-footer"'), 'Should have structured semantic footer');
  assert.ok(visibleMarkup.includes('<h2>Browse AI Tools by Category</h2>'), 'Footer should have category H2');
  assert.ok(visibleMarkup.includes('<h2>AI Guides &amp; Side-by-Side Comparisons</h2>'), 'Footer should have guides H2');

  // Internal crawlable links in SSR HTML (sidebar nav + tool cards + footer)
  assert.ok(visibleMarkup.includes('href="/category/video"'), 'SSR HTML must include crawlable category links');
  assert.ok(visibleMarkup.includes('href="/tool/chatgpt"'), 'SSR HTML must include crawlable tool links');
  assert.ok(visibleMarkup.includes('href="/deals"'), 'SSR HTML must include /deals link');
  assert.ok(visibleMarkup.includes('href="/guides"'), 'SSR HTML must include /guides link');
  assert.ok(visibleMarkup.includes('href="/best/free-ai-video-editors"'), 'SSR HTML must include /best/... link');
  assert.ok(visibleMarkup.includes('href="/compare/chatgpt-vs-claude"'), 'SSR HTML must include /compare/... link');
  assert.ok(!visibleMarkup.includes('Loading items...'), 'SSR status bar should show real count, not Loading items...');

  // Rich card descriptions (no mid-word cutoff like "...has revolut...")
  assert.ok(!visibleMarkup.includes('has revolut...'), 'Card descriptions must not truncate mid-word');
  assert.ok(
    visibleMarkup.includes('ChatGPT, developed by OpenAI, is a pioneering conversational artificial intelligence platform that has revolutionized'),
    'ChatGPT card should contain full rich sentence'
  );

  // Non-essential UI modal chrome removed from initial HTML markup (outside <script>)
  const forbiddenUiClutter = [
    'Loading translation...',
    'AI Entity Fiber 5G',
    'Frutiger Aero wave wallpaper',
    'Personalization Properties',
    'Promote &amp; Sponsor Your AI Tool',
    'Contact Properties',
    'New name for the folder:'
  ];
  for (const snippet of forbiddenUiClutter) {
    assert.ok(
      !visibleMarkup.includes(snippet),
      `Initial HTML markup should not contain hidden UI modal clutter: "${snippet}"`
    );
  }

  // 2. HTTPS enforcement when behind reverse proxy (X-Forwarded-Proto: http)
  const httpRedirect = await fetchPage('/?googsrc=ai-uk', {
    Host: 'aientity.co.uk',
    'X-Forwarded-Proto': 'http'
  });
  assert.strictEqual(httpRedirect.status, 308, `Expected 308 HTTPS redirect, got ${httpRedirect.status}`);
  assert.strictEqual(httpRedirect.headers.location, 'https://aientity.co.uk/?googsrc=ai-uk');

  // HTTPS security headers when X-Forwarded-Proto: https
  const httpsRes = await fetchPage('/', {
    Host: 'www.aientity.co.uk',
    'X-Forwarded-Proto': 'https'
  });
  assert.strictEqual(httpsRes.status, 200);
  assert.strictEqual(httpsRes.headers['content-security-policy'], 'upgrade-insecure-requests');
  assert.ok((httpsRes.headers['strict-transport-security'] || '').includes('max-age='));

  // 3. All key SSR routes return 200 with proper canonicals, single H1, unique titles & descriptions
  const expectedMeta = {
    '/category/video': {
      title: 'Best Free AI Video Editors in 2026: Top Tools & Reviews',
      description: 'Compare the best free AI video editors in 2026. Discover top tools for automated editing, captions, and text-to-video generation without watermarks.'
    },
    '/category/text': {
      title: 'Free AI Writing Tools & Chatbots Directory | AI Entity',
      descriptionPattern: /^Find the best free AI writing assistants, copy generators, and chatbots\. Compare features, pricing tiers, and free limits across \d+\+ top AI text tools\.$/
    },
    '/category/image': {
      title: 'Free AI Image Generators & Design Tools | AI Entity',
      description: 'Create stunning visuals with our curated list of free AI image generators, logo makers, and photo editors. Filter by free credits and commercial rights.'
    },
    '/deals': {
      title: 'Exclusive AI Software Deals, Discounts & Lifetime Offers',
      description: 'Save on top artificial intelligence software with verified AI deals, free trials, and exclusive promo codes for creators, developers, and UK businesses.'
    },
    '/guides/chatgpt-vs-claude-vs-gemini': {
      title: 'ChatGPT vs Claude vs Gemini (2026): Which AI Is Best?',
      description: 'A side-by-side comparison of ChatGPT, Claude, and Gemini in 2026. Compare coding accuracy, creative writing, pricing, and free tier limits before choosing.'
    }
  };

  const routes = [
    '/tool/chatgpt',
    '/category/video',
    '/category/text',
    '/category/image',
    '/category/audio',
    '/category/code',
    '/category/productivity',
    '/category/data',
    '/best/free-ai-video-editors',
    '/deals',
    '/guides',
    '/guides/chatgpt-vs-claude-vs-gemini',
    '/compare/chatgpt-vs-claude',
    '/submit'
  ];
  const seenTitles = new Set([titleMatch[1].replace(/&amp;/g, '&')]);
  const seenDescs = new Set([decodedDesc]);

  for (const r of routes) {
    const res = await fetchPage(r);
    assert.strictEqual(res.status, 200, `Expected 200 on ${r}, got ${res.status}`);
    const bodyNoScript = stripScriptTags(res.text);
    const rH1 = (bodyNoScript.match(/<h1[\s>]/gi) || []).length;
    assert.strictEqual(rH1, 1, `Expected 1 <h1> on ${r}, got ${rH1}`);
    assert.ok(
      res.text.includes(`rel="canonical" href="https://www.aientity.co.uk${r}"`),
      `Missing or wrong canonical on ${r}`
    );

    const rTitleM = res.text.match(/<title>([^<]+)<\/title>/i);
    const rDescM = res.text.match(/<meta name="description" content="([^"]+)">/i);
    assert.ok(rTitleM && rDescM, `Missing title or description on ${r}`);
    const rTitle = rTitleM[1].replace(/&amp;/g, '&');
    const rDesc = rDescM[1].replace(/&amp;/g, '&');

    assert.ok(!seenTitles.has(rTitle), `Duplicate <title> detected on ${r}: "${rTitle}"`);
    assert.ok(!seenDescs.has(rDesc), `Duplicate <meta name="description"> detected on ${r}: "${rDesc}"`);
    seenTitles.add(rTitle);
    seenDescs.add(rDesc);

    const exp = expectedMeta[r];
    if (exp) {
      assert.strictEqual(rTitle, exp.title, `Unexpected title on ${r}: "${rTitle}"`);
      if (exp.description) {
        assert.strictEqual(rDesc, exp.description, `Unexpected description on ${r}: "${rDesc}"`);
      }
      if (exp.descriptionPattern) {
        assert.ok(exp.descriptionPattern.test(rDesc), `Description on ${r} did not match pattern: "${rDesc}"`);
      }
    }
  }

  // 4. API categories-with-counts returns live seoMeta for client-side dynamic <head> updates
  const catsApi = await fetchPage('/api/services/categories-with-counts');
  assert.strictEqual(catsApi.status, 200);
  const catsJson = JSON.parse(catsApi.text);
  assert.ok(catsJson.seoMeta && catsJson.seoMeta.categories && catsJson.seoMeta.deals, 'categories-with-counts must expose seoMeta');
  assert.strictEqual(catsJson.seoMeta.categories.Video.title, 'Best Free AI Video Editors in 2026: Top Tools & Reviews');
  assert.strictEqual(catsJson.seoMeta.deals.title, 'Exclusive AI Software Deals, Discounts & Lifetime Offers');

  // 5. Dynamic sitemap.xml uses strictly https://www.aientity.co.uk
  const sitemap = await fetchPage('/sitemap.xml');
  assert.strictEqual(sitemap.status, 200);
  assert.ok(sitemap.text.includes('<loc>https://www.aientity.co.uk/</loc>'));
  assert.ok(!sitemap.text.includes('<loc>http://'), 'Sitemap <loc> entries must not use http://');

  console.log(`✅ All SEO & SSR assertions passed! (H1=${h1Count}, H2=${h2Matches.length}, H3=${h3Count}, desc=${decodedDesc.length} chars, uniquePages=${seenTitles.size})`);
}

runSeoTests().catch(err => {
  console.error('❌ SEO tests failed:', err);
  process.exit(1);
});
