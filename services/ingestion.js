const { stripTags } = require('./slugify');

const CATEGORY_KEYWORDS = {
  Video: ['video', 'clip', 'movie', 'animation', 'avatar', 'film', 'subtitle', 'reel', 'youtube', 'cinema', 'editing'],
  Image: ['image', 'photo', 'art', 'illustration', 'design', 'logo', 'upscale', 'render', 'pixel', 'portrait', 'midjourney', 'diffusion'],
  Audio: ['audio', 'voice', 'speech', 'tts', 'podcast', 'music', 'song', 'sound', 'dubbing', 'transcribe', 'narration'],
  Code: ['code', 'coding', 'developer', 'ide', 'programming', 'github', 'api', 'debug', 'software', 'sql', 'deploy', 'terminal', 'sdk'],
  Data: ['data', 'analytics', 'chart', 'dashboard', 'spreadsheet', 'bi', 'sql', 'metrics', 'forecast', 'visualization', 'csv'],
  Productivity: ['productivity', 'workflow', 'meeting', 'calendar', 'notes', 'email', 'task', 'project', 'automation', 'workspace', 'slides', 'presentation'],
  Text: ['write', 'writing', 'copywriting', 'blog', 'chat', 'llm', 'grammar', 'paraphrase', 'summarize', 'article', 'content', 'translate', 'seo']
};

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractMeta(html, attrName, attrValue) {
  const re1 = new RegExp(`<meta[^>]+${attrName}=["']${attrValue}["'][^>]+content=["']([^"']+)["']`, 'i');
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+${attrName}=["']${attrValue}["']`, 'i');
  const m = html.match(re1) || html.match(re2);
  return m ? decodeHtmlEntities(m[1]) : '';
}

function extractTitle(html) {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return m ? decodeHtmlEntities(stripTags(m[1])) : '';
}

function extractFavicon(html, baseUrl) {
  const iconMatch = html.match(/<link[^>]+rel=["'][^"']*icon[^"']*["'][^>]+href=["']([^"']+)["']/i)
    || html.match(/<link[^>]+href=["']([^"']+)["'][^>]+rel=["'][^"']*icon[^"']*["']/i);
  if (iconMatch && iconMatch[1]) {
    try {
      return new URL(iconMatch[1], baseUrl).href;
    } catch (e) {}
  }
  try {
    const parsed = new URL(baseUrl);
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(parsed.hostname)}&sz=128`;
  } catch (e) {
    return '';
  }
}

function detectCategory(text) {
  const lower = text.toLowerCase();
  let bestCat = 'Text';
  let bestScore = 0;
  for (const [cat, words] of Object.entries(CATEGORY_KEYWORDS)) {
    let score = 0;
    for (const w of words) {
      if (lower.includes(w)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestCat = cat;
    }
  }
  return bestCat;
}

function detectPricing(text) {
  const lower = text.toLowerCase();
  if (lower.includes('open source') || lower.includes('open-source') || lower.includes('github.com')) {
    return { pricing_model: 'Open Source', pricing_details: 'Open source & free to self-host' };
  }
  const hasFree = /\b(free|free forever|start for free|try free|free plan|free tier)\b/.test(lower);
  const hasPaid = /\b(pricing|pro plan|enterprise|subscribe|\$\d+|per month|\/mo|paid)\b/.test(lower);
  if (hasFree && hasPaid) {
    return { pricing_model: 'Freemium', pricing_details: 'Free tier available with paid plans' };
  }
  if (hasFree) {
    return { pricing_model: 'Free', pricing_details: 'Free to use' };
  }
  if (hasPaid) {
    return { pricing_model: 'Paid', pricing_details: 'Paid subscription plans' };
  }
  return { pricing_model: 'Freemium', pricing_details: 'Free tier or trial available' };
}

function cleanToolName(rawTitle, url) {
  if (rawTitle) {
    const primary = rawTitle.split(/\s*[\|\-–—:]\s*/)[0].trim();
    if (primary.length >= 2 && primary.length <= 45) return primary;
  }
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    const domainBase = host.split('.')[0];
    return domainBase.charAt(0).toUpperCase() + domainBase.slice(1);
  } catch (e) {
    return 'AI Tool';
  }
}

async function enrichWithLLM({ url, title, metaDesc, bodyExcerpt }) {
  const openaiKey = process.env.OPENAI_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!openaiKey && !geminiKey) return null;

  const prompt = `You are cataloging an AI tool for aientity.co.uk. Based on the webpage snippet below, return ONLY valid JSON with keys:
"name" (short tool name, max 40 chars),
"description" (clear, neutral plain-English summary of what the AI tool does, 180-360 chars),
"category" (one of: "Text", "Image", "Video", "Audio", "Code", "Productivity", "Data"),
"pricing_model" (one of: "Free", "Freemium", "Paid", "Open Source"),
"pricing_details" (short pricing summary, e.g. "Free tier; Pro from $19/mo").

URL: ${url}
Title: ${title}
Meta description: ${metaDesc}
Excerpt: ${bodyExcerpt.slice(0, 1800)}`;

  try {
    if (openaiKey) {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${openaiKey}`
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
          response_format: { type: 'json_object' },
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.3
        })
      });
      if (resp.ok) {
        const data = await resp.json();
        const text = data.choices?.[0]?.message?.content;
        if (text) return JSON.parse(text);
      }
    } else if (geminiKey) {
      const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
      const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.3 }
        })
      });
      if (resp.ok) {
        const data = await resp.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return JSON.parse(text);
      }
    }
  } catch (err) {
    console.warn('LLM ingestion enrichment fallback:', err.message);
  }
  return null;
}

async function analyzeToolUrl(rawUrl) {
  let targetUrl = String(rawUrl || '').trim();
  if (!/^https?:\/\//i.test(targetUrl)) {
    targetUrl = 'https://' + targetUrl;
  }

  let parsed;
  try {
    parsed = new URL(targetUrl);
  } catch (e) {
    throw new Error('Invalid URL provided');
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('Only HTTP/HTTPS URLs are supported');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  let html = '';
  let httpStatus = null;

  try {
    const resp = await fetch(targetUrl, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'AIEntityBot/1.0 (+https://aientity.co.uk)',
        'Accept': 'text/html,application/xhtml+xml'
      }
    });
    httpStatus = resp.status;
    if (resp.ok) {
      const text = await resp.text();
      html = text.slice(0, 120000);
    }
  } catch (err) {
    // Graceful fallback using hostname if target blocks bots or times out
  } finally {
    clearTimeout(timeout);
  }

  const rawTitle = extractTitle(html);
  const ogTitle = extractMeta(html, 'property', 'og:title');
  const metaDesc = extractMeta(html, 'name', 'description') || extractMeta(html, 'property', 'og:description');
  const ogImage = extractMeta(html, 'property', 'og:image');
  const favicon = extractFavicon(html, targetUrl);

  const bodyText = stripTags(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
  ).slice(0, 3000);

  const combinedText = `${rawTitle} ${ogTitle} ${metaDesc} ${bodyText}`;
  const fallbackName = cleanToolName(ogTitle || rawTitle, targetUrl);
  const fallbackCategory = detectCategory(combinedText);
  const fallbackPricing = detectPricing(combinedText);
  const fallbackDescription = (metaDesc && metaDesc.length >= 30)
    ? metaDesc.slice(0, 480)
    : `${fallbackName} is an AI-powered ${fallbackCategory.toLowerCase()} platform available at ${parsed.hostname}, designed to streamline workflows and boost productivity.`;

  const llmResult = await enrichWithLLM({
    url: targetUrl,
    title: ogTitle || rawTitle || fallbackName,
    metaDesc,
    bodyExcerpt: bodyText
  });

  const validCategories = ['Text', 'Image', 'Video', 'Audio', 'Code', 'Productivity', 'Data'];
  const validPricing = ['Free', 'Freemium', 'Paid', 'Open Source'];

  const finalCategory = llmResult && validCategories.includes(llmResult.category) ? llmResult.category : fallbackCategory;
  const finalPricingModel = llmResult && validPricing.includes(llmResult.pricing_model) ? llmResult.pricing_model : fallbackPricing.pricing_model;

  return {
    name: (llmResult?.name || fallbackName).slice(0, 100),
    description: (llmResult?.description || fallbackDescription).slice(0, 500),
    url: targetUrl,
    category: finalCategory,
    pricing_model: finalPricingModel,
    pricing_details: (llmResult?.pricing_details || fallbackPricing.pricing_details).slice(0, 140),
    logo_url: favicon || (ogImage && /^https?:\/\//.test(ogImage) ? ogImage : ''),
    http_status: httpStatus,
    ai_enriched: Boolean(llmResult)
  };
}

module.exports = { analyzeToolUrl };
