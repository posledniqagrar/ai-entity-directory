// Curated metadata enrichment, programmatic Best-Of landing pages, and Content Hub guides

const SERVICE_METADATA_DEFAULTS = {
  'ChatGPT': {
    pricing_model: 'Freemium',
    pricing_details: 'Free tier available; Plus from $20/mo',
    rating: 4.9,
    rating_count: 342,
    is_sponsored: 1,
    sponsor_tier: 'pinned_start',
    is_deal: 1,
    deal_badge: 'Free Tier + Plus',
    deal_description: 'Start free with GPT-4o mini and upgrade to Plus for higher limits, image generation, and voice mode.',
    deal_code: 'FREE-START'
  },
  'Claude': {
    pricing_model: 'Freemium',
    pricing_details: 'Free tier available; Pro from $20/mo',
    rating: 4.9,
    rating_count: 286,
    is_sponsored: 1,
    sponsor_tier: 'desktop_shortcut',
    is_deal: 1,
    deal_badge: 'Free Plan Available',
    deal_description: 'Access Claude with generous context windows for writing, coding, and document analysis at zero upfront cost.',
    deal_code: 'CLAUDE-FREE'
  },
  'Gemini': {
    pricing_model: 'Freemium',
    pricing_details: 'Free tier; Google One AI Premium $19.99/mo',
    rating: 4.8,
    rating_count: 254,
    is_sponsored: 1,
    sponsor_tier: 'pinned_start',
    is_deal: 1,
    deal_badge: '1 Month Free Trial',
    deal_description: 'Try Google One AI Premium with Gemini Advanced and 2 TB cloud storage free for the first month.',
    deal_code: 'TRIAL-30'
  },
  'Perplexity AI': {
    pricing_model: 'Freemium',
    pricing_details: 'Free searches; Pro $20/mo',
    rating: 4.8,
    rating_count: 198,
    is_sponsored: 1,
    sponsor_tier: 'desktop_shortcut',
    is_deal: 1,
    deal_badge: '$10 Off Pro',
    deal_description: 'Real-time cited AI answer engine with multi-model Pro search and file analysis.',
    deal_code: 'AIENTITY10'
  },
  'Jasper': {
    pricing_model: 'Paid',
    pricing_details: '7-day free trial; Creator from $39/mo',
    rating: 4.6,
    rating_count: 145,
    is_deal: 1,
    deal_badge: '7-Day Free Trial',
    deal_description: 'Try Jasper Brand Voice and Campaign Builder free for 7 days with full marketing templates.',
    deal_code: 'JASPER7'
  },
  'Grammarly': {
    pricing_model: 'Freemium',
    pricing_details: 'Free extension; Pro from $12/mo',
    rating: 4.8,
    rating_count: 312,
    is_deal: 1,
    deal_badge: '20% Off Annual',
    deal_description: 'Save on annual Grammarly Pro plans for real-time tone, clarity, and generative rewrites.',
    deal_code: 'WRITE20'
  },
  'Midjourney': {
    pricing_model: 'Paid',
    pricing_details: 'Basic from $10/mo',
    rating: 4.9,
    rating_count: 278
  },
  'Runway ML': {
    pricing_model: 'Freemium',
    pricing_details: 'Free 125 credits; Standard from $12/mo',
    rating: 4.8,
    rating_count: 164,
    is_deal: 1,
    deal_badge: '125 Free Credits',
    deal_description: 'Generate cinematic AI videos and edit footage online with free starter credits.',
    deal_code: 'RUNWAYFREE'
  },
  'ElevenLabs': {
    pricing_model: 'Freemium',
    pricing_details: 'Free 10k chars/mo; Starter from $5/mo',
    rating: 4.9,
    rating_count: 215,
    is_deal: 1,
    deal_badge: '80% Off 1st Month',
    deal_description: 'Lifelike AI voice synthesis, cloning, and dubbing with 10,000 free monthly characters.',
    deal_code: 'VOICE80'
  },
  'GitHub Copilot': {
    pricing_model: 'Freemium',
    pricing_details: 'Free tier & Students; Pro $10/mo',
    rating: 4.8,
    rating_count: 267,
    is_deal: 1,
    deal_badge: 'Free for Students',
    deal_description: 'AI pair programmer directly inside VS Code and JetBrains with a generous free tier.',
    deal_code: 'COPILOTFREE'
  },
  'Notion AI': {
    pricing_model: 'Freemium',
    pricing_details: 'Free trial responses; Add-on $8/member/mo',
    rating: 4.7,
    rating_count: 189,
    is_deal: 1,
    deal_badge: 'Startups Credit',
    deal_description: 'Automate docs, wikis, and meeting summaries right inside your Notion workspace.',
    deal_code: 'NOTIONAI'
  },
  'Canva AI': {
    pricing_model: 'Freemium',
    pricing_details: 'Free tier; Pro from $12.99/mo',
    rating: 4.8,
    rating_count: 230,
    is_deal: 1,
    deal_badge: '30-Day Pro Trial',
    deal_description: 'Unlock Magic Design, Magic Eraser, and AI video tools free for 30 days.',
    deal_code: 'MAGIC30'
  }
};

const CATEGORY_META = {
  'Text': {
    slug: 'text',
    label: 'Text & Writing AI',
    icon: '✍️',
    headline: 'Free AI Writing Tools & Chatbots Directory',
    title: 'Free AI Writing Tools & Chatbots Directory | AI Entity',
    description: 'Find the best free AI writing assistants, copy generators, and chatbots. Compare features, pricing tiers, and free limits across {count}+ top AI text tools.'
  },
  'Image': {
    slug: 'image',
    label: 'Image & Design AI',
    icon: '🖼️',
    headline: 'Free AI Image Generators & Design Tools',
    title: 'Free AI Image Generators & Design Tools | AI Entity',
    description: 'Create stunning visuals with our curated list of free AI image generators, logo makers, and photo editors. Filter by free credits and commercial rights.'
  },
  'Video': {
    slug: 'video',
    label: 'Video Creation AI',
    icon: '🎬',
    headline: 'Best Free AI Video Editors in 2026',
    title: 'Best Free AI Video Editors in 2026: Top Tools & Reviews',
    description: 'Compare the best free AI video editors in 2026. Discover top tools for automated editing, captions, and text-to-video generation without watermarks.'
  },
  'Audio': {
    slug: 'audio',
    label: 'Audio & Voice AI',
    icon: '🔊',
    headline: 'Free AI Voice, Speech & Music Generators',
    title: 'Free AI Voice, Speech & Music Generators | AI Entity',
    description: 'Discover the best free AI voice generators, text-to-speech tools, voice cloners, and AI music creators. Compare audio quality, pricing, and free tiers.'
  },
  'Code': {
    slug: 'code',
    label: 'Code & Developer AI',
    icon: '💻',
    headline: 'Free AI Coding Assistants & Developer Tools',
    title: 'Free AI Coding Assistants & Developer Tools | AI Entity',
    description: 'Compare top free and freemium AI coding assistants, IDE copilots, and app builders. Review code completion accuracy, pricing, and free developer plans.'
  },
  'Productivity': {
    slug: 'productivity',
    label: 'AI Productivity Tools',
    icon: '⚡',
    headline: 'Free AI Productivity & Workflow Automation Tools',
    title: 'Free AI Productivity & Workflow Automation Tools | AI Entity',
    description: 'Streamline meetings, emails, presentations, and team workflows with curated AI productivity tools. Compare ratings, pricing, and free plans in one place.'
  },
  'Data': {
    slug: 'data',
    label: 'Data & Analytics AI',
    icon: '📊',
    headline: 'Free AI Data Analytics & BI Tools Directory',
    title: 'Free AI Data Analytics & BI Tools Directory | AI Entity',
    description: 'Turn spreadsheets, SQL databases, and business metrics into insights with top AI data analytics tools. Compare BI features, ratings, and pricing tiers.'
  }
};

const DEALS_META = {
  headline: 'Exclusive AI Software Deals, Discounts & Promo Codes',
  title: 'Exclusive AI Software Deals, Discounts & Lifetime Offers',
  description: 'Save on top artificial intelligence software with verified AI deals, free trials, and exclusive promo codes for creators, developers, and UK businesses.'
};

const GUIDES_HUB_META = {
  headline: 'AI Guides, Best-Of Lists & Tool Comparisons',
  title: 'AI Guides, Best-Of Lists & Tool Comparisons | AI Entity',
  description: 'Read practical AI buyer guides, Best-Of roundups, and side-by-side comparisons like ChatGPT vs Claude vs Gemini to pick the right AI tool in 2026.'
};

function buildHomeMeta(total) {
  return {
    title: 'Free AI Services, Tools Directory & Software Deals | AI Entity',
    description: `Discover ${total}+ free and freemium AI tools for writing, video, images, audio, coding & productivity. Compare ratings, pricing & verified AI software deals.`
  };
}

function resolveCategoryMeta(category, count = 0) {
  const base = CATEGORY_META[category];
  if (!base) {
    return {
      slug: String(category || '').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      label: `${category} AI`,
      icon: '📁',
      headline: `Best ${category} AI Tools`,
      title: `Free ${category} AI Tools & Reviews | AI Entity`,
      description: `Compare ${count ? `${count}+ ` : ''}free and freemium ${category} AI tools and software platforms. Filter by pricing tier, rating, and features on AI Entity.`
    };
  }
  const safeCount = Number(count) > 0 ? Number(count) : 25;
  return {
    ...base,
    description: base.description.replace(/\{count\}/g, String(safeCount))
  };
}

// Programmatic "Best Of" landing pages (rendered as pre-filtered Explorer windows + indexable SEO HTML)
const BEST_OF_PAGES = [
  {
    slug: 'free-ai-video-editors',
    aliases: ['best-free-ai-video-editors'],
    title: 'Best Free AI Video Editors & Generators (2026)',
    h1: 'Best Free AI Video Editors & Generators',
    description: 'Compare the top free and freemium AI video editing and text-to-video tools. Filter, inspect properties, and launch directly inside AI Entity Explorer.',
    category: 'Video',
    pricing: ['Free', 'Freemium'],
    icon: '🎬',
    intro: 'Looking for free AI video editors to create short-form clips, animations, and studio-grade social videos without an upfront subscription? Below is our live-filtered collection of free and freemium Video AI tools.'
  },
  {
    slug: 'ai-writing-tools',
    aliases: ['best-ai-writing-tools'],
    title: 'Best AI Writing & Copywriting Tools (2026)',
    h1: 'Best AI Writing & Copywriting Tools',
    description: 'Discover the highest-rated AI writing assistants, blog generators, grammar checkers, and marketing copywriters.',
    category: 'Text',
    pricing: null,
    icon: '✍️',
    intro: 'From general-purpose LLMs like ChatGPT and Claude to conversion-focused marketing writers, explore our curated Text & Writing AI directory.'
  },
  {
    slug: 'free-ai-image-generators',
    aliases: ['best-free-ai-image-generators'],
    title: 'Best Free AI Image Generators & Art Tools (2026)',
    h1: 'Best Free AI Image Generators',
    description: 'Create stunning art, photography, and marketing visuals with the best free and freemium AI image generators.',
    category: 'Image',
    pricing: ['Free', 'Freemium', 'Open Source'],
    icon: '🖼️',
    intro: 'Generate illustrations, photorealistic product shots, and brand visuals at zero cost with these free and freemium AI image tools.'
  },
  {
    slug: 'ai-coding-assistants',
    aliases: ['best-ai-coding-assistants'],
    title: 'Best AI Coding Assistants for Developers (2026)',
    h1: 'Best AI Coding Assistants',
    description: 'Compare top AI pair programmers, code generators, IDE copilots, and full-stack app builders.',
    category: 'Code',
    pricing: null,
    icon: '💻',
    intro: 'Ship faster with AI coding tools that autocomplete, refactor, write unit tests, and explain complex codebases directly in your editor.'
  },
  {
    slug: 'ai-voice-generators',
    aliases: ['best-ai-voice-generators'],
    title: 'Best AI Voice, Text-to-Speech & Music Tools (2026)',
    h1: 'Best AI Voice & Audio Generators',
    description: 'Explore lifelike AI voiceovers, podcast cleanup tools, voice cloning, and royalty-free AI music generators.',
    category: 'Audio',
    pricing: null,
    icon: '🔊',
    intro: 'Produce studio-quality narration, multilingual dubbing, and custom soundtracks using the highest-rated Audio AI platforms.'
  },
  {
    slug: 'free-ai-tools',
    aliases: ['best-free-ai-tools'],
    title: 'Best Free AI Tools Across All Categories (2026)',
    h1: 'Best Free & Freemium AI Tools',
    description: 'Browse every free and freemium AI service in the AI Entity Directory — covering writing, images, video, audio, code, data, and productivity.',
    category: 'all',
    pricing: ['Free', 'Freemium', 'Open Source'],
    icon: '🌟',
    intro: 'Build a complete AI workflow without paying a penny up front. Every tool in this pre-filtered folder offers a free tier or open-source license.'
  },
  {
    slug: 'ai-productivity-tools',
    aliases: ['best-ai-productivity-tools'],
    title: 'Best AI Productivity & Automation Tools (2026)',
    h1: 'Best AI Productivity & Workflow Tools',
    description: 'Automate meeting notes, slide decks, email triage, and research with the top AI productivity apps.',
    category: 'Productivity',
    pricing: null,
    icon: '⚡',
    intro: 'Reclaim hours every week with AI workspaces, note-takers, scheduling assistants, and automated workflow builders.'
  }
];

const DEFAULT_GUIDES = [
  {
    slug: 'best-free-ai-video-editors-2026',
    title: 'Best Free AI Video Editors in 2026: Complete Directory Guide',
    meta_title: 'Best Free AI Video Editors Guide (2026) | AI Entity',
    meta_description: 'Hands-on guide to the best free and freemium AI video editors in 2026 for YouTube, TikTok, and marketing teams, including captions and text-to-video tools.',
    excerpt: 'A hands-on breakdown of the best free and freemium AI video editors for YouTube, TikTok, and marketing teams — including text-to-video and automated captions.',
    category: 'Video',
    related_category: 'Video',
    reading_time: '6 min read',
    content: `<h3>Why AI Video Editing Changed Content Creation</h3>
<p>Traditional timeline editing used to take hours for a single 60-second clip. Modern AI video platforms handle script-to-video generation, automatic scene detection, filler-word removal, dynamic subtitles, and even lip-synced translation in minutes.</p>
<h3>Top Free & Freemium AI Video Picks</h3>
<ul>
<li><strong>Runway</strong> — Industry-leading generative video (Gen-3), green-screen removal, and motion brush with free starter credits.</li>
<li><strong>Descript / CapCut / Pika</strong> — Ideal for creators turning long podcasts or text prompts into punchy vertical clips.</li>
<li><strong>HeyGen & Synthesia</strong> — Best for presenter-led training videos, product demos, and multilingual localization using AI avatars.</li>
</ul>
<h3>How to Choose the Right Video AI</h3>
<p>Start by matching the tool to your output format: pick a generative studio like Runway for b-roll and visual effects, a clipping editor for social shorts, or an avatar platform for explainers. Open the <strong>Video AI</strong> folder in AI Entity Explorer to inspect pricing tiers and launch tools directly.</p>`
  },
  {
    slug: 'chatgpt-vs-claude-vs-gemini',
    title: 'ChatGPT vs Claude vs Gemini: Which AI Assistant Wins in 2026?',
    meta_title: 'ChatGPT vs Claude vs Gemini (2026): Which AI Is Best?',
    meta_description: 'A side-by-side comparison of ChatGPT, Claude, and Gemini in 2026. Compare coding accuracy, creative writing, pricing, and free tier limits before choosing.',
    excerpt: 'Side-by-side comparison of OpenAI ChatGPT, Anthropic Claude, and Google Gemini across writing quality, coding accuracy, context windows, and pricing.',
    category: 'Comparisons',
    related_category: 'Text',
    reading_time: '7 min read',
    content: `<h3>The Big Three AI Assistants Compared</h3>
<p>Choosing between <strong>ChatGPT</strong>, <strong>Claude</strong>, and <strong>Gemini</strong> comes down to your daily workflow. All three offer capable free tiers and ~$20/month pro plans, yet each shines in distinct areas.</p>
<h3>1. Writing & Tone</h3>
<p><strong>Claude</strong> is widely praised for nuanced, natural long-form prose that avoids robotic clichés. <strong>ChatGPT</strong> excels at rapid brainstorming, structured outlines, and versatile formatting. <strong>Gemini</strong> shines when drafting directly inside Google Docs and Gmail.</p>
<h3>2. Coding & Deep Reasoning</h3>
<p><strong>Claude</strong> leads on large-file refactoring and strict instruction-following across big codebases. <strong>ChatGPT</strong> pairs strong reasoning models with Python code execution and web browsing. <strong>Gemini</strong> brings massive multi-million-token context windows for ingesting entire repositories or hours of video.</p>
<h3>3. Multimodal & Ecosystem</h3>
<p>If you live in Google Workspace and Android, <strong>Gemini</strong> is unmatched for zero-friction integration. If you rely on custom GPTs, voice mode, and image generation in one chat, <strong>ChatGPT</strong> is a powerhouse. For deep document synthesis and coding precision, <strong>Claude</strong> is hard to beat.</p>`
  },
  {
    slug: 'best-ai-coding-assistants-developers',
    title: 'Best AI Coding Assistants for Developers in 2026',
    meta_title: 'Best AI Coding Assistants for Developers (2026) | AI Entity',
    meta_description: 'Compare top AI coding assistants, IDE copilots, and autonomous debugging tools in 2026 to accelerate full-stack development across VS Code and JetBrains.',
    excerpt: 'Compare IDE copilots, agentic editors, and autonomous debugging tools to accelerate full-stack software engineering.',
    category: 'Code',
    related_category: 'Code',
    reading_time: '5 min read',
    content: `<h3>From Autocomplete to Agentic Coding</h3>
<p>AI coding tools have evolved far beyond single-line tab completion. Today's best developer assistants understand entire repositories, write tests, explain stack traces, and scaffold production endpoints.</p>
<h3>What to Look For in a Coding AI</h3>
<ul>
<li><strong>IDE Integration:</strong> Native VS Code, JetBrains, or browser-based sandbox support.</li>
<li><strong>Context Awareness:</strong> Ability to index multiple files and respect your project's lint rules and architecture.</li>
<li><strong>Security & Privacy:</strong> Zero-data-retention options for proprietary enterprise repositories.</li>
</ul>
<p>Browse our <strong>Code</strong> folder inside AI Entity Explorer to compare GitHub Copilot, Cursor, Replit, Tabnine, and more.</p>`
  },
  {
    slug: 'best-ai-image-generators-guide',
    title: 'Best AI Image Generators for Designers, Marketers & Creators',
    meta_title: 'Best AI Image Generators Guide (2026) | AI Entity',
    meta_description: 'Compare Midjourney, DALL-E, Leonardo, Ideogram, and Stable Diffusion for photorealism, typography, commercial licensing, and free credits in 2026.',
    excerpt: 'How to pick between Midjourney, DALL-E, Leonardo, Ideogram, and Stable Diffusion for photorealism, typography, and brand consistency.',
    category: 'Image',
    related_category: 'Image',
    reading_time: '5 min read',
    content: `<h3>Matching the Generator to the Creative Brief</h3>
<p>Not every AI image generator solves the same problem. Aesthetic lighting, accurate text rendering on posters, and repeatable character consistency vary widely across models.</p>
<ul>
<li><strong>Photorealism & Art Direction:</strong> Midjourney and Flux-based studios deliver cinema-grade composition.</li>
<li><strong>Typography & Logos:</strong> Look for models specialized in clean lettering for thumbnails, stickers, and ad creatives.</li>
<li><strong>Full Control & Local Hosting:</strong> Open-source Stable Diffusion workflows let power users run custom LoRAs and ControlNet pipelines for free.</li>
</ul>
<p>Open the <strong>Images AI</strong> folder or visit our <strong>Deals</strong> folder to grab free starter credits.</p>`
  },
  {
    slug: 'how-to-build-an-ai-productivity-stack',
    title: 'How to Build a Free AI Productivity Stack for Small Teams',
    meta_title: 'Free AI Productivity Stack for Small Teams | AI Entity',
    meta_description: 'Build a zero-cost AI productivity stack for small teams by combining free and freemium AI tools for research, writing, meetings, design, and automation.',
    excerpt: 'Combine 5 free and freemium AI tools for research, writing, meetings, design, and automation without blowing your SaaS budget.',
    category: 'Productivity',
    related_category: 'Productivity',
    reading_time: '6 min read',
    content: `<h3>The 5-Tool Zero-Cost AI Stack</h3>
<p>You do not need ten $30/month subscriptions to get 80% of the leverage from modern AI. By pairing generous freemium tiers, solo founders and small teams can automate research, writing, visuals, and meetings for free:</p>
<ol>
<li><strong>Research & Cited Answers:</strong> Perplexity AI for instant source-backed market research.</li>
<li><strong>Drafting & Reasoning:</strong> ChatGPT, Claude, or Gemini for proposals, SOPs, and coding.</li>
<li><strong>Polishing Communication:</strong> Grammarly or DeepL Write across email and docs.</li>
<li><strong>Visual Assets:</strong> Canva Magic Studio or freemium image generators for social graphics.</li>
<li><strong>Knowledge & Notes:</strong> Notion AI or automated meeting note-takers to keep every action item searchable.</li>
</ol>
<p>Use the <strong>AI Entity Assistant</strong> orb in the bottom-right corner and ask for <em>"free productivity tools"</em> to open a live filtered view right inside the desktop.</p>`
  }
];

function inferPricingModel(name, description = '') {
  const meta = SERVICE_METADATA_DEFAULTS[name];
  if (meta && meta.pricing_model) return meta.pricing_model;
  const text = `${name} ${description}`.toLowerCase();
  if (text.includes('open-source') || text.includes('open source')) return 'Open Source';
  if (text.includes('free access') || text.includes('free tier') || text.includes('freemium') || text.includes('free plan') || text.includes('free version')) return 'Freemium';
  if (text.includes('100% free') || text.includes('completely free')) return 'Free';
  if (text.includes('enterprise') && !text.includes('free')) return 'Paid';
  return 'Freemium';
}

module.exports = {
  SERVICE_METADATA_DEFAULTS,
  CATEGORY_META,
  DEALS_META,
  GUIDES_HUB_META,
  BEST_OF_PAGES,
  DEFAULT_GUIDES,
  buildHomeMeta,
  resolveCategoryMeta,
  inferPricingModel
};
