const express = require('express');
const { getDb } = require('../database');

const router = express.Router();

const CATEGORY_SYNONYMS = {
  Video: ['video', 'videos', 'video editor', 'clip', 'clips', 'movie', 'animation', 'youtube', 'tiktok', 'reel', 'avatar', 'film', 'subtitle'],
  Text: ['text', 'writing', 'write', 'writer', 'copywriting', 'blog', 'article', 'essay', 'grammar', 'paraphrase', 'chat', 'chatbot', 'llm', 'summarize', 'translate', 'seo'],
  Image: ['image', 'images', 'picture', 'photo', 'art', 'draw', 'drawing', 'paint', 'logo', 'design', 'thumbnail', 'poster', 'illustration', 'upscale'],
  Audio: ['audio', 'voice', 'voiceover', 'speech', 'tts', 'text to speech', 'music', 'song', 'sound', 'podcast', 'dubbing', 'clone voice'],
  Code: ['code', 'coding', 'programming', 'developer', 'dev', 'software', 'debug', 'html', 'javascript', 'python', 'app builder', 'ide', 'copilot'],
  Productivity: ['productivity', 'workflow', 'meeting', 'notes', 'calendar', 'email', 'slides', 'presentation', 'task', 'notion', 'automation', 'work'],
  Data: ['data', 'analytics', 'chart', 'graph', 'sql', 'spreadsheet', 'excel', 'dashboard', 'bi', 'csv', 'metrics']
};

function detectIntent(query) {
  const lower = query.toLowerCase();

  if (/\b(bookmark|favorite|favourites|star|save)\b/.test(lower)) {
    return { type: 'help_bookmark' };
  }
  if (/\b(submit|add my tool|list my tool|fast.?track|sponsor|advertise|promote)\b/.test(lower)) {
    return { type: 'help_submit' };
  }
  if (/\b(deal|deals|discount|coupon|promo|offer|save money|credits)\b/.test(lower)) {
    return { type: 'open_deals' };
  }
  if (/\b(guide|guides|blog|article|compare|comparison|vs)\b/.test(lower)) {
    return { type: 'open_guides' };
  }

  let matchedCategory = null;
  let bestScore = 0;
  for (const [cat, words] of Object.entries(CATEGORY_SYNONYMS)) {
    let score = 0;
    for (const w of words) {
      if (lower.includes(w)) score += w.includes(' ') ? 3 : 2;
    }
    if (score > bestScore) {
      bestScore = score;
      matchedCategory = cat;
    }
  }

  const wantsFree = /\b(free|no cost|zero cost|gratis|freemium|open source|cheap)\b/.test(lower);
  const wantsPaid = /\b(enterprise|paid|premium|pro)\b/.test(lower) && !wantsFree;

  return {
    type: 'search',
    category: matchedCategory,
    wantsFree,
    wantsPaid
  };
}

function scoreService(service, tokens, intent) {
  let score = 0;
  const nameLower = (service.name || '').toLowerCase();
  const descLower = (service.description || '').toLowerCase();
  const catLower = (service.category || '').toLowerCase();
  const pricingLower = (service.pricing_model || 'freemium').toLowerCase();

  for (const tok of tokens) {
    if (tok.length < 2) continue;
    if (nameLower === tok) score += 25;
    else if (nameLower.includes(tok)) score += 12;
    if (catLower.includes(tok)) score += 6;
    if (descLower.includes(tok)) score += 3;
  }

  if (intent.category && service.category === intent.category) {
    score += 10;
  }
  if (intent.wantsFree && (pricingLower === 'free' || pricingLower === 'freemium' || pricingLower === 'open source')) {
    score += 8;
  }
  if (intent.wantsPaid && pricingLower === 'paid') {
    score += 4;
  }
  if (service.is_featured) score += 2;
  if (service.is_deal && intent.type === 'open_deals') score += 15;
  score += Number(service.rating || 4.5) * 0.5;

  return score;
}

async function generateLLMRagReply(query, topTools) {
  const openaiKey = process.env.OPENAI_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!openaiKey && !geminiKey) return null;

  const context = topTools.map((t, i) =>
    `${i + 1}. ${t.name} (${t.category}, ${t.pricing_model}, ★ ${t.rating}): ${(t.description || '').slice(0, 180)}`
  ).join('\n');

  const prompt = `You are the AI Entity Directory Assistant inside a Windows-style desktop OS.
Answer the user's question concisely (2-3 sentences max) using ONLY these matching tools from our live database:
${context}

User question: "${query}"
Mention the top 2-3 tool names in bold (**ToolName**) and tell them you've opened the matching folder in AI Entity Explorer.`;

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
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.4,
          max_tokens: 180
        })
      });
      if (resp.ok) {
        const data = await resp.json();
        return data.choices?.[0]?.message?.content?.trim() || null;
      }
    } else if (geminiKey) {
      const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
      const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 180 }
        })
      });
      if (resp.ok) {
        const data = await resp.json();
        return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
      }
    }
  } catch (e) {
    console.warn('RAG LLM call failed, using deterministic retrieval reply:', e.message);
  }
  return null;
}

router.post('/query', async (req, res) => {
  try {
    const query = String(req.body?.query || '').trim();
    if (!query) {
      return res.status(400).json({ error: 'Query is required' });
    }

    const db = getDb();
    const allServices = await db.all(
      'SELECT id, name, slug, description, url, category, logo_url, pricing_model, pricing_details, rating, is_featured, is_deal, deal_badge FROM services WHERE status = "approved"'
    );

    const intent = detectIntent(query);
    const lower = query.toLowerCase();

    // Direct exact tool name match check first
    const exactTool = allServices.find(s => lower.includes(s.name.toLowerCase()) && s.name.length >= 3);
    if (exactTool && intent.type !== 'open_deals' && intent.type !== 'open_guides') {
      return res.json({
        reply: `I found **${exactTool.name}** (${exactTool.category} · ${exactTool.pricing_model} · ★ ${Number(exactTool.rating || 4.7).toFixed(1)}) in our live database and opened its Service Properties window for you!`,
        tools: [exactTool],
        action: { type: 'open_tool', id: exactTool.id, slug: exactTool.slug, name: exactTool.name }
      });
    }

    if (intent.type === 'help_bookmark') {
      return res.json({
        reply: 'To bookmark any AI service, click the **★** icon on its card. All saved tools appear in your **Favorites Folder** on the desktop and sidebar.',
        tools: [],
        action: null
      });
    }

    if (intent.type === 'help_submit') {
      return res.json({
        reply: 'Standard tool submissions are **100% free** via the **📝 Submit AI** wizard. Launch pricing (85% OFF) is live: **Fast-Track (£6)** for 48h review + do-follow backlink, **Featured Spotlight (£12)**, **Pinned Start App (£37/mo)**, and **Sponsored Desktop Shortcut (£59/mo)**.',
        tools: [],
        action: { type: 'open_sponsor_info' }
      });
    }

    if (intent.type === 'open_deals') {
      const deals = allServices.filter(s => s.is_deal).slice(0, 4);
      return res.json({
        reply: `I've opened the **🎁 Deals & Offers** folder for you! There are **${deals.length}+ active AI software deals**, free trials, and promo codes ready to claim.`,
        tools: deals,
        action: { type: 'open_deals' }
      });
    }

    if (intent.type === 'open_guides') {
      const guides = await db.all('SELECT id, slug, title, excerpt FROM guides WHERE is_published = 1 ORDER BY id DESC LIMIT 4');
      return res.json({
        reply: `I've opened the **📚 Guides & Comparisons** hub in Explorer so you can browse side-by-side comparisons and "Best Of" breakdowns.`,
        tools: [],
        guides,
        action: { type: 'open_guides' }
      });
    }

    // Perform weighted RAG retrieval across the database
    const stopWords = new Set(['find', 'me', 'a', 'an', 'the', 'for', 'to', 'best', 'good', 'top', 'ai', 'tool', 'tools', 'service', 'services', 'please', 'can', 'you', 'show', 'i', 'want', 'need', 'recommend', 'with', 'that', 'is', 'are', 'of', 'in']);
    const tokens = lower.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(t => t && !stopWords.has(t));

    let candidates = allServices;
    if (intent.category) {
      const catMatches = candidates.filter(s => s.category === intent.category);
      if (catMatches.length > 0) candidates = catMatches;
    }
    if (intent.wantsFree) {
      const freeMatches = candidates.filter(s => ['free', 'freemium', 'open source'].includes((s.pricing_model || '').toLowerCase()));
      if (freeMatches.length > 0) candidates = freeMatches;
    }

    const scored = candidates
      .map(s => ({ service: s, score: scoreService(s, tokens, intent) }))
      .sort((a, b) => b.score - a.score);

    const topTools = scored.slice(0, 4).map(x => x.service);

    // Determine OS action to execute automatically
    let action = null;
    if (intent.category && intent.wantsFree) {
      action = { type: 'filter', category: intent.category, pricing: 'free-or-freemium', search: '' };
    } else if (intent.category) {
      action = { type: 'open_category', category: intent.category };
    } else if (intent.wantsFree) {
      action = { type: 'filter', category: 'all', pricing: 'free-or-freemium', search: tokens.slice(0, 2).join(' ') };
    } else if (tokens.length > 0 && scored[0] && scored[0].score >= 8) {
      action = { type: 'filter', category: 'all', pricing: 'all', search: tokens[0] };
    }

    const llmReply = topTools.length > 0 ? await generateLLMRagReply(query, topTools) : null;
    let reply = llmReply;
    if (!reply) {
      if (topTools.length > 0) {
        const names = topTools.slice(0, 3).map(t => `**${t.name}** (${t.pricing_model})`).join(', ');
        const folderLabel = intent.category ? `the **${intent.category} AI** folder` : 'the matching results';
        const pricingNote = intent.wantsFree ? ' filtered for **Free & Freemium** plans' : '';
        reply = `I searched our live directory and opened ${folderLabel}${pricingNote}. Top picks for you: ${names}. Click any tool below to open its Properties window!`;
      } else {
        reply = `I couldn't find an exact match for that yet, but you can explore our folders or contact the developer at **s.arsov@gmail.com** to request a new category or tool!`;
      }
    }

    res.json({ reply, tools: topTools, action });
  } catch (err) {
    console.error('Assistant RAG error:', err);
    res.status(500).json({ error: 'Assistant failed to process request' });
  }
});

module.exports = router;
