// 50 additional genuine AI services (Part 1: Text, Image, Video, and Audio)
// Each description is strictly 100-200 words and crafted with natural SEO-friendly directory keywords.

const extraServicesPart1 = [
  // ======================== TEXT (15) ========================
  {
    name: "DeepSeek",
    category: "Text",
    url: "https://chat.deepseek.com",
    logo_url: "https://ui-avatars.com/api/?name=DeepSeek&background=2563eb&color=fff",
    pricing_model: "Free",
    pricing_details: "Free web & mobile chat; low-cost developer API",
    is_featured: 1,
    description: "DeepSeek is a high-performance open-weight large language model and conversational AI assistant built for deep logical reasoning, software engineering, mathematical problem solving, and long-form writing. Featuring specialized reasoning architectures such as DeepSeek-R1 alongside general-purpose chat models, the platform delivers transparent step-by-step thought chains that help users verify complex conclusions in real time. Developers, researchers, and content creators choose DeepSeek as a powerful free AI tool for debugging code, drafting technical documentation, summarizing research papers, and brainstorming business strategies. With generous free web access, mobile apps, and an affordable OpenAI-compatible API, DeepSeek makes frontier-level artificial intelligence accessible to startups and independent builders worldwide. Organizations can also self-host open-source DeepSeek weights on private infrastructure for strict data privacy and predictable inference costs."
  },
  {
    name: "Mistral Le Chat",
    category: "Text",
    url: "https://chat.mistral.ai",
    logo_url: "https://ui-avatars.com/api/?name=Mistral&background=f97316&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free tier available; Pro from $14.99/mo",
    description: "Mistral Le Chat is the official conversational AI assistant created by European artificial intelligence lab Mistral AI, combining ultra-fast response speeds with multilingual fluency and enterprise-grade privacy controls. Powered by Mistral Large and open-weight models, Le Chat excels at copywriting, code generation, document analysis, real-time web search with citations, and interactive canvas editing for live drafts. Teams across Europe and globally rely on Mistral Le Chat as a fast AI writing and research companion that handles English, French, German, Spanish, Italian, and technical programming languages with crisp accuracy. Users can upload PDFs, spreadsheets, and images for instant synthesis or generate visuals directly inside a conversation. Offering a generous free plan alongside Pro and enterprise tiers, Mistral Le Chat stands out as a lightweight, transparent alternative among leading AI chat platforms."
  },
  {
    name: "Grok",
    category: "Text",
    url: "https://grok.com",
    logo_url: "https://ui-avatars.com/api/?name=Grok&background=111827&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free access with limits; SuperGrok & X Premium tiers",
    description: "Grok is an advanced conversational AI assistant developed by xAI, engineered to combine deep analytical reasoning with real-time web and social trend awareness. Designed for users who need up-to-the-minute news synthesis, market sentiment tracking, coding assistance, and creative brainstorming, Grok offers dedicated modes such as DeepSearch for multi-step online research and Think for transparent logic breakdowns. Content creators, journalists, and developers use Grok to draft articles, inspect code snippets, summarize breaking topics, and generate photorealistic visuals directly within the chat interface. Its direct, witty tone and low-friction interface make it an engaging daily AI productivity companion across web and mobile apps. Available with a free tier as well as higher-capacity paid subscriptions, Grok delivers fast real-time answers alongside strong technical reasoning."
  },
  {
    name: "Poe",
    category: "Text",
    url: "https://poe.com",
    logo_url: "https://ui-avatars.com/api/?name=Poe&background=6366f1&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free daily compute points; subscriptions from $19.99/mo",
    description: "Poe, developed by Quora, is an all-in-one multi-model AI chat platform that lets users compare and interact with dozens of leading artificial intelligence models from a single clean workspace. Instead of juggling separate subscriptions, writers, developers, and researchers can switch instantly between OpenAI GPT models, Anthropic Claude, Google Gemini, DeepSeek, Llama, and specialized image or video generators inside the same thread. Poe also empowers creators to build custom prompt bots and server-powered AI tools tailored to niche workflows such as SEO copywriting, language tutoring, or code review, with built-in monetization options for popular bots. With synchronized web, desktop, and mobile apps plus a flexible daily compute allowance on the free plan, Poe is one of the easiest ways to benchmark multiple AI assistants side by side."
  },
  {
    name: "NotebookLM",
    category: "Text",
    url: "https://notebooklm.google.com",
    logo_url: "https://ui-avatars.com/api/?name=NotebookLM&background=3b82f6&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free tier available; Plus included in Google One AI Premium",
    is_featured: 1,
    description: "NotebookLM is Google's AI-powered research notebook and source-grounded study assistant built specifically to analyze your own documents without hallucinating outside facts. Users can upload PDFs, Google Docs, Slides, web URLs, YouTube transcripts, and audio files into organized notebooks, then ask natural-language questions that return concise answers linked directly to exact inline citations. A standout feature is Audio Overviews, which transforms dense reports, textbooks, or meeting transcripts into engaging two-host podcast-style discussions that you can listen to on the go or interactively question. Students, analysts, journalists, and product managers use NotebookLM to build briefing guides, FAQs, timelines, and study decks in seconds. Completely free to start with generous source limits, NotebookLM has quickly become an essential AI research and knowledge synthesis platform."
  },
  {
    name: "Rytr",
    category: "Text",
    url: "https://rytr.me",
    logo_url: "https://ui-avatars.com/api/?name=Rytr&background=dc2626&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free 10k chars/mo; Unlimited from $9/mo",
    description: "Rytr is a lightweight, budget-friendly AI writing assistant built for freelancers, solo founders, bloggers, and small marketing teams who need fast, polished copy across everyday channels. Supporting over 40 structured writing templates and more than 30 languages, Rytr helps users generate blog outlines, SEO meta titles, product descriptions, cold outreach emails, social media captions, and landing page copy in seconds. Its built-in tone selector lets writers match 20 distinct brand voices—from convincing and professional to casual and enthusiastic—while the MyVoice feature mirrors your own writing samples for natural consistency. Rytr also includes an integrated plagiarism checker, paragraph expander, and browser extension so you can edit directly inside Gmail, WordPress, or Google Docs. With a forever-free monthly tier and affordable unlimited plans, Rytr is a dependable AI copywriting tool."
  },
  {
    name: "Sudowrite",
    category: "Text",
    url: "https://www.sudowrite.com",
    logo_url: "https://ui-avatars.com/api/?name=Sudowrite&background=7c3aed&color=fff",
    pricing_model: "Paid",
    pricing_details: "Free trial credits; Hobby & Student from $10/mo",
    description: "Sudowrite is a dedicated AI creative writing partner designed specifically for novelists, screenwriters, fiction authors, and storytellers looking to overcome writer's block without sacrificing their personal voice. Unlike generic business copywriters, Sudowrite includes purpose-built fiction tools such as Story Bible for tracking characters, worldbuilding lore, and chapter outlines across full-length books. Its Write, Rewrite, and Describe features generate sensory details, dialogue variations, pacing adjustments, and plot twists that stay consistent with earlier chapters. Authors also rely on Brainstorm and Feedback modes to test character motivations, sharpen cliffhangers, and polish prose draft by draft. Built with fiction craft at its core and strict privacy commitments that never train models on user manuscripts, Sudowrite is a top AI writing studio for creative authors."
  },
  {
    name: "Surfer SEO",
    category: "Text",
    url: "https://surferseo.com",
    logo_url: "https://ui-avatars.com/api/?name=Surfer+SEO&background=ea580c&color=fff",
    pricing_model: "Paid",
    pricing_details: "Essential plans starting from $79/mo",
    description: "Surfer SEO is a data-driven AI content optimization and organic search platform built for SEO agencies, niche publishers, and growth marketing teams aiming to rank higher on Google. By analyzing hundreds of on-page signals from top-ranking competitor articles in real time, Surfer's Content Editor provides an interactive Content Score, ideal word count targets, semantic NLP keywords, and structured heading recommendations as you write. Its built-in Surfer AI writer can research, outline, and draft ready-to-optimize long-form articles in minutes, while Topical Map and Audit tools reveal content gaps and internal linking opportunities across existing domains. Integrating smoothly with Google Docs, WordPress, and Jasper, Surfer SEO streamlines the entire search-engine copywriting workflow from keyword research to final publication."
  },
  {
    name: "Frase",
    category: "Text",
    url: "https://www.frase.io",
    logo_url: "https://ui-avatars.com/api/?name=Frase&background=0d9488&color=fff",
    pricing_model: "Paid",
    pricing_details: "Free trial available; Solo plans from $15/mo",
    description: "Frase is an AI-powered SEO research, content brief, and writing platform that helps digital marketers and editorial teams turn search intent into high-ranking articles faster. When you enter a target keyword, Frase automatically scans top search engine results to extract competitor headings, common user questions from Google People Also Ask, key statistics, and topical entities into a structured content brief. Writers can then use Frase's built-in AI writer and real-time topic scoring panel to draft comprehensive guides that cover every subtopic readers and search algorithms expect. Frase also integrates with Google Search Console to spot decaying pages and quick-win ranking opportunities before traffic drops. Affordable for solo bloggers yet scalable for content agencies, Frase bridges SEO strategy and AI writing cleanly."
  },
  {
    name: "Writer",
    category: "Text",
    url: "https://writer.com",
    logo_url: "https://ui-avatars.com/api/?name=Writer&background=1e1b4b&color=fff",
    pricing_model: "Paid",
    pricing_details: "14-day free trial; Team plans from $18/user/mo",
    description: "Writer is a full-stack enterprise generative AI platform powered by its proprietary Palmyra large language models, purpose-built to keep large organizations accurate, compliant, and on-brand at scale. Companies connect Writer directly to internal knowledge graphs, product documentation, approved terminology glossaries, and editorial style guides so every generated blog post, support response, RFP proposal, or press release adheres strictly to corporate standards. Its AI Studio allows business teams to deploy custom no-code AI apps and automated multi-step content workflows across marketing, HR, legal, and operations. Backed by SOC 2 Type II, HIPAA, and zero data-retention guarantees, Writer ensures proprietary company data is never used to train external models, making it a premier AI text platform for regulated enterprises."
  },
  {
    name: "Cohere Coral",
    category: "Text",
    url: "https://cohere.com",
    logo_url: "https://ui-avatars.com/api/?name=Cohere&background=39594d&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free trial API & Playground; usage-based enterprise pricing",
    description: "Cohere is an enterprise-focused artificial intelligence platform specializing in retrieval-augmented generation (RAG), semantic search, multilingual reasoning, and secure knowledge assistants through its Command, Embed, and Rerank model families. Through Cohere's Coral workspace and developer APIs, businesses can connect internal wikis, PDFs, CRM databases, and cloud storage to generate citation-backed answers grounded strictly in verified company sources. Developers widely adopt Cohere Rerank and Embed models to dramatically boost search relevance and cut hallucination rates inside custom AI assistants and SaaS products. Supporting flexible deployment across major cloud providers or private VPC environments, Cohere offers strong data sovereignty and predictable production performance for organizations building reliable AI text search and chat pipelines."
  },
  {
    name: "You.com",
    category: "Text",
    url: "https://you.com",
    logo_url: "https://ui-avatars.com/api/?name=You.com&background=4f46e5&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free search & chat; Pro from $15/mo",
    description: "You.com is an AI-powered productivity and conversational search engine designed to combine live web citations with instant access to multiple frontier language models in one customizable workspace. Users can choose specialized modes such as Smart, Research, Genius, and Custom Agents to tackle everything from rapid fact-checking and academic literature reviews to Python data analysis and marketing copywriting. Every web-grounded answer includes inline clickable references so professionals, students, and analysts can verify claims in seconds rather than sifting through cluttered ad-heavy search results. Pro subscribers unlock seamless switching among top models from OpenAI, Anthropic, Google, and Meta alongside file uploads and custom team agents. Fast, privacy-conscious, and versatile, You.com is a strong AI research and writing hub."
  },
  {
    name: "Elicit",
    category: "Text",
    url: "https://elicit.com",
    logo_url: "https://ui-avatars.com/api/?name=Elicit&background=059669&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free basic research credits; Plus from $10/mo",
    description: "Elicit is an AI research assistant built specifically for academics, scientists, analysts, and evidence-driven teams conducting systematic literature reviews and empirical research. Searching across more than 125 million peer-reviewed academic papers, Elicit automatically finds relevant studies even when exact keywords do not match, then organizes findings into structured comparison tables. Researchers can extract custom columns such as sample size, methodology, intervention outcomes, limitations, and funding sources across dozens of PDFs simultaneously, saving days of manual reading. Every extracted insight links directly back to the exact highlighted passage inside the source paper for transparent academic verification. With a free starter tier and structured export tools for Zotero and CSV, Elicit accelerates high-trust literature discovery and synthesis."
  },
  {
    name: "Consensus",
    category: "Text",
    url: "https://consensus.app",
    logo_url: "https://ui-avatars.com/api/?name=Consensus&background=0284c7&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free searches; Premium from $8.99/mo",
    description: "Consensus is an AI-powered scientific search engine that extracts and synthesizes direct evidence exclusively from peer-reviewed academic research papers. Instead of returning generic blog articles or unverified web snippets, Consensus lets students, clinicians, journalists, and curious readers ask natural-language questions and instantly view a visual Consensus Meter showing what percentage of published studies agree, disagree, or remain mixed. Its Study Snapshot and Pro Analysis features summarize study design, population size, journal quality, and key takeaways in plain English so complex findings become clear within seconds. Users can filter by publication year, study type such as randomized controlled trials, and open-access availability. Free to start with generous search access, Consensus brings trustworthy scientific AI discovery to everyday research."
  },
  {
    name: "ProWritingAid",
    category: "Text",
    url: "https://prowritingaid.com",
    logo_url: "https://ui-avatars.com/api/?name=ProWritingAid&background=0891b2&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free 500-word checks; Premium from $10/mo",
    description: "ProWritingAid is a comprehensive AI writing editor, style coach, and deep manuscript analysis tool trusted by authors, academics, copywriters, and business communicators worldwide. Going far beyond basic grammar and spell checking, ProWritingAid generates over 25 detailed writing reports covering readability, sentence length variety, overused words, passive voice, pacing, dialogue tags, and sticky sentences. Its AI-powered Sparks and Rephrase features suggest smoother phrasing, sensory detail improvements, and tone adjustments while preserving the author's original style and intent. ProWritingAid integrates seamlessly with Microsoft Word, Google Docs, Scrivener, Chrome, and desktop apps, making it practical for both short business emails and 100,000-word books. With a free browser version and lifetime or monthly upgrades, it is a top-tier AI editing suite."
  },

  // ======================== IMAGE (15) ========================
  {
    name: "Ideogram",
    category: "Image",
    url: "https://ideogram.ai",
    logo_url: "https://ui-avatars.com/api/?name=Ideogram&background=18181b&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free weekly credits; Basic from $7/mo",
    is_featured: 1,
    description: "Ideogram is a leading AI image generator celebrated for industry-best typography and accurate text rendering directly inside generated artwork, logos, posters, social media graphics, and T-shirt designs. While many image models struggle with misspelled letters, Ideogram consistently produces crisp headlines, stylized lettering, and balanced graphic layouts from simple natural-language prompts. Its Magic Prompt engine automatically enriches short concepts into richly detailed art direction, while Canvas editing tools allow creators to outpaint, inpaint, remix, and match custom brand color palettes seamlessly. Marketers, print-on-demand sellers, indie game designers, and YouTube thumbnail creators rely on Ideogram for commercial-ready visuals in seconds. With a free weekly allowance and affordable creator tiers, Ideogram is a standout AI design generator."
  },
  {
    name: "Flux",
    category: "Image",
    url: "https://blackforestlabs.ai",
    logo_url: "https://ui-avatars.com/api/?name=Flux+AI&background=0f172a&color=fff",
    pricing_model: "Open Source",
    pricing_details: "Open-weight Schnell/Dev models; Pro API usage-based",
    is_featured: 1,
    description: "Flux, developed by Black Forest Labs, is a breakthrough family of next-generation text-to-image AI models renowned for photorealistic lighting, accurate human anatomy, intricate prompt adherence, and crisp embedded typography. Available in open-weight variants like FLUX.1 Schnell and FLUX.1 Dev for local self-hosting alongside commercial FLUX Pro and Ultra APIs, the model powers creative studios, indie app builders, and enterprise marketing pipelines globally. Designers appreciate Flux for generating natural skin textures, realistic camera depth of field, and clean text on signs or packaging without heavy prompt engineering. Its massive open-source ecosystem supports custom LoRA fine-tuning, ControlNet guidance, and ComfyUI workflows for repeatable character and brand consistency. Whether run locally for free or via cloud APIs, Flux sets a modern benchmark in AI image generation."
  },
  {
    name: "Krea AI",
    category: "Image",
    url: "https://www.krea.ai",
    logo_url: "https://ui-avatars.com/api/?name=Krea+AI&background=111827&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free daily generations; Basic from $8/mo",
    description: "Krea AI is a real-time generative AI canvas, image upscaler, and creative design suite built for art directors, architects, illustrators, and visual storytellers. Its signature Real-Time Generation workspace lets artists move shapes, brush strokes, or reference images on one side of the screen and watch photorealistic renders update instantaneously as they draw. Krea's acclaimed AI Enhancer transforms low-resolution images, 3D blockouts, or rough sketches into crisp ultra-HD artwork with controllable hallucination and texture detail. Users can also train custom style or product models in minutes, generate short AI videos, and create optical illusion logo patterns. Offering a generous free daily tier alongside Pro creative plans, Krea AI turns generative imagery into an interactive, tactile design experience."
  },
  {
    name: "Recraft",
    category: "Image",
    url: "https://www.recraft.ai",
    logo_url: "https://ui-avatars.com/api/?name=Recraft&background=2563eb&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free daily credits; Basic from $10/mo",
    description: "Recraft is a professional AI design and vector illustration platform engineered specifically for graphic designers, UI/UX teams, and brand agencies. Unlike raster-only AI art tools, Recraft natively generates clean, scalable SVG vector graphics, cohesive icon sets, 3D illustrations, photorealistic mockups, and brand-consistent artwork across an infinite collaborative canvas. Designers can upload exact hex color palettes and custom style references so every asset in a landing page, mobile app, or pitch deck looks visually unified. Recraft also includes precision mockup placement, background removal, inpainting, and high-resolution upscaling right inside the browser. With free daily credits for testing and commercial ownership on paid tiers, Recraft is a top AI image and vector generator for modern product design teams."
  },
  {
    name: "Photoroom",
    category: "Image",
    url: "https://www.photoroom.com",
    logo_url: "https://ui-avatars.com/api/?name=Photoroom&background=4338ca&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free app & web plan; Pro from $9.99/mo",
    description: "Photoroom is a wildly popular AI photo editor and product photography studio tailored for e-commerce sellers, Shopify brands, marketers, and social media creators. Using instant AI background removal and realistic AI Backgrounds, anyone can snap a smartphone photo of a product and transform it into a studio-lit commercial shot with accurate shadows, reflections, and lifestyle scenes in seconds. Photoroom also offers batch editing for hundreds of catalog SKUs at once, AI object retouching, smart resizing for Amazon, Etsy, and Instagram, and customizable brand templates. Available across iOS, Android, web, and developer APIs, Photoroom saves online businesses thousands in traditional photography costs while dramatically improving click-through and conversion rates."
  },
  {
    name: "Remove.bg",
    category: "Image",
    url: "https://www.remove.bg",
    logo_url: "https://ui-avatars.com/api/?name=Remove.bg&background=0ea5e9&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free preview cutouts; HD credits & subscriptions from $9/mo",
    description: "Remove.bg is a fast, specialized AI background removal tool that isolates people, products, vehicles, and graphic elements with clean edge detection around tricky details like hair and fur in under five seconds. Built for marketers, e-commerce teams, photographers, and developers, it eliminates tedious manual pen-tool masking in Photoshop. Users can drag and drop images on the web, replace backgrounds with solid colors or AI-generated studio scenes, or process thousands of product photos automatically using desktop bulk apps and REST APIs. Direct integrations with Figma, Canva, Adobe Photoshop, Shopify, and Zapier make Remove.bg effortless to drop into any creative or e-commerce pipeline. Free standard cutouts let anyone test results instantly before upgrading for full HD downloads."
  },
  {
    name: "Magnific AI",
    category: "Image",
    url: "https://magnific.ai",
    logo_url: "https://ui-avatars.com/api/?name=Magnific&background=7e22ce&color=fff",
    pricing_model: "Paid",
    pricing_details: "Pro plans starting from $39/mo",
    description: "Magnific AI is a high-end generative AI image upscaler, enhancer, and relighting studio widely used by digital artists, VFX specialists, architects, and advertising agencies. Unlike traditional sharpening filters that merely smooth pixels, Magnific uses advanced diffusion models guided by text prompts and creativity sliders to hallucinate hyper-realistic micro-textures—such as skin pores, fabric weave, foliage, and architectural materials—while scaling images up to 16x resolution. Its Precision Relight and Style Transfer tools allow creators to completely transform lighting moods, match photographic styles, and elevate rough 3D renders or AI art drafts into print-ready masterpieces. For professionals seeking maximum visual fidelity and fine-grained creative control, Magnific AI is a premier image enhancement powerhouse."
  },
  {
    name: "Freepik Pikaso",
    category: "Image",
    url: "https://www.freepik.com/pikaso",
    logo_url: "https://ui-avatars.com/api/?name=Freepik+AI&background=0284c7&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free daily generations; Essential from $5.75/mo",
    description: "Freepik Pikaso is an all-in-one AI image and video creation suite integrated directly into the Freepik creative ecosystem, combining multiple leading generative models like Flux, Mystic, and Ideogram under one affordable subscription. Creators can sketch ideas on a real-time canvas, generate ultra-detailed photography, create consistent brand characters, upscale images with Magnific technology, remove backgrounds, and animate still shots into short marketing clips without leaving the browser. Because it connects directly to millions of stock vectors, icons, and mockup templates, Pikaso is especially valuable for social media managers, marketing agencies, and presentation designers who need fast turnaround on campaign assets. A free daily quota makes exploring its multi-model studio easy for anyone."
  },
  {
    name: "Kittl",
    category: "Image",
    url: "https://www.kittl.com",
    logo_url: "https://ui-avatars.com/api/?name=Kittl&background=0f766e&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free starter plan; Pro from $10/mo",
    description: "Kittl is a browser-based graphic design platform supercharged with AI vector generation, logo creation, typography effects, and print-ready templates for brand designers and print-on-demand entrepreneurs. Using Kittl AI, creators can generate custom vector illustrations, vintage badges, sticker art, seamless patterns, and photorealistic apparel mockups directly on an intuitive drag-and-drop canvas. Its advanced text transformation tools, curated display fonts, and one-click color palette swaps make crafting professional posters, packaging labels, YouTube banners, and merchandise graphics remarkably quick compared to steep-learning-curve desktop tools. Offering a free plan to test layouts alongside commercial licensing on Pro tiers, Kittl blends human graphic polish with generative AI speed."
  },
  {
    name: "Looka",
    category: "Image",
    url: "https://looka.com",
    logo_url: "https://ui-avatars.com/api/?name=Looka&background=4f46e5&color=fff",
    pricing_model: "Paid",
    pricing_details: "Free logo preview; Logo packages from $20 one-time",
    description: "Looka is an AI-powered logo maker and complete brand identity generator built for startups, small business owners, and solo entrepreneurs launching new ventures on a budget. By answering a few quick questions about industry, preferred visual styles, color psychology, and symbols, founders receive dozens of tailored logo concepts in under a minute. Looka's visual editor makes it easy to refine typography, spacing, icons, and color variations until the mark feels right, then automatically generates a full Brand Kit featuring SVG vector files, social media profile graphics, business cards, email signatures, and brand guidelines. Ideal for founders who want a crisp, cohesive visual identity quickly without hiring a design agency, Looka turns branding into a fast self-serve workflow."
  },
  {
    name: "Lexica",
    category: "Image",
    url: "https://lexica.art",
    logo_url: "https://ui-avatars.com/api/?name=Lexica&background=ec4899&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free search & exploration; Starter from $8/mo",
    description: "Lexica is both a massive visual search engine for AI-generated artwork and a fast, stylized image generation studio powered by its proprietary Aperture model family. Designers, bloggers, and prompt engineers use Lexica's searchable gallery of millions of curated AI visuals to discover prompt formulas, lighting references, and artistic styles before generating their own custom images. Its Aperture generator specializes in crisp, vibrant photography and editorial illustrations with strong lighting coherence, custom aspect ratios, and negative prompt controls right out of the box. Simple, clean, and fast, Lexica is an ideal AI art discovery hub and image creator for content teams seeking polished blog headers, thumbnails, and visual inspiration."
  },
  {
    name: "SeaArt AI",
    category: "Image",
    url: "https://www.seaart.ai",
    logo_url: "https://ui-avatars.com/api/?name=SeaArt+AI&background=0ea5e9&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free daily stamina credits; VIP from $2.99/mo",
    description: "SeaArt AI is a feature-rich cloud AI art generator and creative community offering instant browser access to thousands of fine-tuned Stable Diffusion, SDXL, and Flux checkpoints, LoRAs, and ControlNet workflows without requiring a powerful local GPU. Hobbyists, anime illustrators, game concept artists, and digital creators use SeaArt to produce character art, photorealistic portraits, stylized posters, and short image-to-video animations with granular parameter control. Beyond standard text-to-image prompts, the platform features AI face swaps, background removal, smart upscaling, sketch-to-image rendering, and reusable community workflow templates. With a generous daily free credit refresh and mobile apps for iOS and Android, SeaArt AI makes advanced open-model image generation approachable for everyone."
  },
  {
    name: "Tensor.Art",
    category: "Image",
    url: "https://tensor.art",
    logo_url: "https://ui-avatars.com/api/?name=Tensor.Art&background=8b5cf6&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free daily credits; Pro from $9.90/mo",
    description: "Tensor.Art is an online AI image generation workspace and model-hosting hub where creators can run, remix, and share thousands of open-source Flux, SDXL, and Stable Diffusion models directly in the browser. Tailored for creators who want fine-grained control over checkpoints, LoRA weights, samplers, ControlNet poses, and ComfyUI pipelines without paying for expensive cloud GPU rentals, Tensor.Art delivers fast cloud inference with a clean web interface. Users can also train custom LoRA models on personal characters or brand aesthetics and publish them for the community to use. With free daily generation credits and transparent parameter recipes on every gallery image, Tensor.Art is a favorite AI art platform for power users and learners alike."
  },
  {
    name: "Scenario",
    category: "Image",
    url: "https://www.scenario.com",
    logo_url: "https://ui-avatars.com/api/?name=Scenario&background=6d28d9&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free starter plan; Starter from $15/mo",
    description: "Scenario is an AI image and game-asset generation platform built specifically for game studios, indie developers, and interactive media teams that demand strict artistic consistency across hundreds of visuals. Creators can train custom AI models on their own concept art, characters, props, isometric tiles, or UI icons in minutes, then generate endless on-style variations ready for Unity, Unreal Engine, or mobile games. Scenario offers precision composition controls including depth maps, pose guidance, seamless texture tiling, skybox generation, and background removal, plus a developer API for live in-game asset pipelines. By keeping visual style cohesive across an entire art team, Scenario dramatically accelerates game prototyping and production."
  },
  {
    name: "Civitai",
    category: "Image",
    url: "https://civitai.com",
    logo_url: "https://ui-avatars.com/api/?name=Civitai&background=2563eb&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free model hub & Buzz credits; memberships from $10/mo",
    description: "Civitai is the world's largest community hub and open-source model repository for generative AI image and video creators, hosting tens of thousands of custom checkpoints, LoRAs, textual inversions, and workflows for Flux, Stable Diffusion, and Pony models. Artists, technical directors, and developers browse Civitai to download specialized art styles, compare sample prompts side by side, and study exact generation metadata shared by community creators. In addition to free downloads for local tools like ComfyUI and Automatic1111, Civitai provides an on-site cloud generator and browser-based LoRA trainer so anyone can experiment without local GPU hardware. Essential for open-source AI art enthusiasts, Civitai anchors the modern generative imagery ecosystem."
  },

  // ======================== VIDEO (15) ========================
  {
    name: "OpusClip",
    category: "Video",
    url: "https://www.opus.pro",
    logo_url: "https://ui-avatars.com/api/?name=OpusClip&background=7c3aed&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free 60 mins/mo; Starter from $15/mo",
    is_featured: 1,
    description: "OpusClip is an industry-leading AI video repurposing tool that automatically transforms long-form podcasts, YouTube videos, webinars, and interviews into viral vertical short clips for TikTok, YouTube Shorts, and Instagram Reels. Powered by multimodal AI curation, OpusClip identifies high-retention hooks, reframes active speakers cleanly into 9:16 vertical framing, adds animated dynamic captions with keyword highlights, inserts relevant AI B-roll, and scores every clip with a Virality Score so creators know which moments to publish first. Social media teams, podcasters, and agencies save hours of tedious timeline cutting every week while multiplying organic reach across platforms. With 60 free processing minutes per month and direct social scheduling on paid plans, OpusClip is a must-have AI video editor."
  },
  {
    name: "HeyGen",
    category: "Video",
    url: "https://www.heygen.com",
    logo_url: "https://ui-avatars.com/api/?name=HeyGen&background=6366f1&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free 3 videos/mo; Creator from $29/mo",
    is_featured: 1,
    description: "HeyGen is a premier AI video avatar and localization platform that lets businesses, educators, and creators produce studio-quality spokesperson videos directly from text scripts—no cameras, microphones, or studio lighting required. Users can choose from hundreds of lifelike stock avatars or record a two-minute clip to clone their own personal Digital Twin complete with natural hand gestures, facial expressions, and voice synthesis. HeyGen's breakthrough Video Translate feature automatically dubs existing footage into over 175 languages with realistic lip-sync alignment, enabling global marketing, onboarding, and e-learning campaigns at a fraction of traditional production costs. Offering a free starter plan alongside Creator and Team subscriptions, HeyGen leads the AI presenter video category."
  },
  {
    name: "Kling AI",
    category: "Video",
    url: "https://klingai.com",
    logo_url: "https://ui-avatars.com/api/?name=Kling+AI&background=10b981&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free monthly credits; Standard from $6.99/mo",
    is_featured: 1,
    description: "Kling AI is a cutting-edge text-to-video and image-to-video generative AI studio praised by filmmakers, advertisers, and social creators for remarkably smooth physical motion, realistic human movement, and cinema-grade lighting. Supporting both 5-second and 10-second 1080p clips, Kling AI gives directors granular creative control through start-and-end keyframe anchoring, custom motion brush paths, virtual camera movements, and lip-sync voice tools. Creators can animate product photography into sleek commercials, bring Midjourney or Flux stills to life, or storyboard entire sci-fi sequences straight from text prompts. With recurring free credits to test generations and budget-friendly monthly tiers, Kling AI stands among the strongest AI video generators available today."
  },
  {
    name: "Hailuo AI",
    category: "Video",
    url: "https://hailuoai.video",
    logo_url: "https://ui-avatars.com/api/?name=Hailuo+AI&background=ec4899&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free starter credits; Standard from $9.99/mo",
    description: "Hailuo AI, powered by MiniMax's generative video models, is a fast-growing AI text-to-video and image-to-video generator recognized for expressive character acting, fluid cinematic camera work, and dramatic visual storytelling. Filmmakers, marketers, and digital artists use Hailuo AI to animate storyboards, produce music video B-roll, generate eye-catching social media ads, and preserve subject consistency across multiple shots using its Subject Reference mode. Its intuitive prompt-enhancement engine transforms brief ideas into richly directed scenes with realistic lighting, motion blur, and atmospheric depth. Offering free daily starter credits alongside affordable monthly subscriptions for watermark-free HD exports, Hailuo AI makes studio-caliber generative video accessible straight from any browser."
  },
  {
    name: "Sora",
    category: "Video",
    url: "https://sora.com",
    logo_url: "https://ui-avatars.com/api/?name=Sora&background=000000&color=fff",
    pricing_model: "Paid",
    pricing_details: "Included with ChatGPT Plus ($20/mo) & Pro plans",
    description: "Sora is OpenAI's flagship generative AI video creation platform capable of turning text prompts, reference images, and existing clips into imaginative, photorealistic, or stylized 1080p videos. Built with a dedicated web studio for creative professionals, Sora features an interactive Storyboard timeline for sequencing multi-beat prompts, Remix for modifying specific elements within a clip, Blend for smoothly merging two scenes together, and Loop for seamless background visuals. Designers, ad agencies, filmmakers, and educators use Sora to pitch visual concepts, build B-roll packages, and explore creative directions in minutes rather than weeks. Included directly with ChatGPT Plus and Pro subscriptions, Sora brings frontier text-to-video synthesis to millions of creators."
  },
  {
    name: "InVideo AI",
    category: "Video",
    url: "https://invideo.io",
    logo_url: "https://ui-avatars.com/api/?name=InVideo+AI&background=2563eb&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free 10 mins/week; Plus from $25/mo",
    description: "InVideo AI is a prompt-to-video production platform built for YouTube creators, affiliate marketers, and small businesses who want complete, publish-ready videos generated from a single topic idea. Simply type a brief describing your target audience, length, and tone, and InVideo AI automatically writes the script, records a natural AI voiceover, selects matching licensed stock footage or generative scenes, adds background music, and synchronizes subtitles. Even better, users can edit the finished video using plain-English text commands—such as changing the narrator's accent, swapping a scene, or tightening the intro—without touching a complex timeline editor. With a free weekly starter allowance and commercial stock libraries on paid tiers, InVideo AI streamlines faceless video creation end to end."
  },
  {
    name: "CapCut",
    category: "Video",
    url: "https://www.capcut.com",
    logo_url: "https://ui-avatars.com/api/?name=CapCut&background=18181b&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free web, desktop & mobile apps; Pro from $9.99/mo",
    description: "CapCut is an all-in-one AI video editing suite across web, desktop, iOS, and Android, loved by millions of TikTok creators, YouTubers, and social media marketers for its speed and viral-ready templates. Its integrated AI toolkit includes one-click auto-captions in dozens of languages, AI background removal without a green screen, script-to-video generation, AI characters, voice changers, smart beat-sync music matching, and instant long-to-short video clipping. Beginners can assemble polished vertical reels in minutes using trending transitions and text animations, while advanced editors get multi-track timelines, keyframe animation, and color grading. Generously featured on its free tier with cloud sync across devices, CapCut is one of the most versatile free AI video editors available."
  },
  {
    name: "Veed.io",
    category: "Video",
    url: "https://www.veed.io",
    logo_url: "https://ui-avatars.com/api/?name=Veed.io&background=3b82f6&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free plan with watermark; Lite from $12/mo",
    description: "Veed.io is a browser-based AI video editor and collaborative production studio built for marketing teams, trainers, podcasters, and social creators who want fast cloud editing with zero software installation. Its comprehensive AI feature set includes ultra-accurate automatic subtitles and multi-language translation, Eye Contact correction so presenters always look directly at the lens, Magic Cut to strip silences and filler words automatically, AI voice dubbing, and Clean Audio noise removal. Teams can record webcam and screen walkthroughs, apply custom brand kits, and review cuts with timestamped comments right in the browser. Offering a free entry tier and scalable team workspaces, Veed.io simplifies professional business and social video workflows."
  },
  {
    name: "Kapwing",
    category: "Video",
    url: "https://www.kapwing.com",
    logo_url: "https://ui-avatars.com/api/?name=Kapwing&background=7c3aed&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free starter workspace; Pro from $16/mo",
    description: "Kapwing is a collaborative cloud-based AI video editor tailored for distributed marketing teams, social media agencies, and content creators producing multi-channel campaigns. Featuring Google Docs-style real-time collaboration alongside a powerful browser timeline, Kapwing accelerates editing through Smart Cut silence removal, transcript-based text editing, automatic subtitle styling, AI video dubbing, and one-click aspect-ratio resizing for YouTube, LinkedIn, TikTok, and Instagram. Its Repurpose Studio automatically extracts high-impact highlight clips from webinars and interviews, while Brand Kits lock fonts, logos, and colors across every team member. Accessible from any desktop or Chromebook with a free tier to test workflows, Kapwing keeps modern video teams moving fast."
  },
  {
    name: "Fliki",
    category: "Video",
    url: "https://fliki.ai",
    logo_url: "https://ui-avatars.com/api/?name=Fliki&background=ec4899&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free 5 mins/mo; Standard from $21/mo",
    description: "Fliki is an intuitive AI text-to-video and text-to-speech platform that turns blog articles, PowerPoint decks, product URLs, and scripts into narrated videos in minutes. Offering over 2,000 ultra-realistic AI voices across 80+ languages and regional dialects, Fliki pairs lifelike narration with automatically matched stock media, generative AI visuals, animated captions, and expressive AI presenter avatars. Content marketers, course creators, and e-commerce stores use Fliki to convert written tutorials, Amazon listings, and newsletters into engaging YouTube explainers and social reels without touching complex editing software. With a free monthly plan and voice cloning on paid tiers, Fliki is a fast bridge between written content and video marketing."
  },
  {
    name: "Colossyan",
    category: "Video",
    url: "https://www.colossyan.com",
    logo_url: "https://ui-avatars.com/api/?name=Colossyan&background=4338ca&color=fff",
    pricing_model: "Paid",
    pricing_details: "Free trial available; Starter from $19/mo",
    description: "Colossyan is an enterprise AI video creation platform built specifically for learning and development (L&D), HR onboarding, sales enablement, and corporate compliance training teams. Trainers can upload PDFs, PowerPoint slides, or SOP documents and instantly convert them into presenter-led training modules featuring diverse AI actors, multi-avatar workplace roleplay scenarios, and interactive in-video quizzes. Colossyan also supports one-click auto-translation into 70+ languages and native SCORM exports so finished lessons upload straight into corporate learning management systems. By cutting traditional training video turnaround from weeks to hours and making policy updates as easy as editing text, Colossyan helps global companies scale consistent workplace education."
  },
  {
    name: "D-ID",
    category: "Video",
    url: "https://www.d-id.com",
    logo_url: "https://ui-avatars.com/api/?name=D-ID&background=f59e0b&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free trial; Lite plans from $4.70/mo",
    description: "D-ID is a pioneering generative AI video and interactive digital-human platform that animates still portraits and custom avatars into natural, talking presenters powered by text or audio scripts. Through D-ID's Creative Reality Studio and real-time Agents API, companies build lifelike face-to-face AI customer support representatives, interactive sales concierges, personalized marketing videos, and engaging educational hosts. Its low-latency streaming engine pairs smoothly with large language models and voice synthesis so digital humans can hold live two-way conversations directly on websites or inside mobile apps. Affordable for solo creators on Lite plans and scalable via enterprise APIs, D-ID leads interactive talking-avatar innovation."
  },
  {
    name: "Wondershare Filmora AI",
    category: "Video",
    url: "https://filmora.wondershare.com",
    logo_url: "https://ui-avatars.com/api/?name=Filmora+AI&background=0d9488&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free download with watermark; plans from $49.99/yr",
    description: "Wondershare Filmora AI is a beginner-friendly yet deeply capable desktop and mobile video editor enhanced with dozens of built-in artificial intelligence tools for YouTubers, vloggers, and small marketing teams. Alongside a smooth multi-track editing timeline, Filmora integrates AI Copilot Editing, Smart Short Clips for viral social repurposing, AI text-based editing, automatic silence detection, AI vocal removal, custom AI music generation, and smart object masking. Creators can also generate thumbnails, translate captions across languages, and apply cinematic LUTs or motion tracking without the steep learning curve of heavy Hollywood suites. Available across Windows, macOS, iOS, and Android, Filmora AI delivers fast, polished video editing at an accessible price."
  },
  {
    name: "Captions",
    category: "Video",
    url: "https://www.captions.ai",
    logo_url: "https://ui-avatars.com/api/?name=Captions&background=111827&color=fff",
    pricing_model: "Paid",
    pricing_details: "Pro plans starting from $9.99/mo",
    description: "Captions is a mobile-first and web AI video studio engineered for talking-head creators, solo founders, coaches, and brand marketers who film regular vertical content. Beyond its signature animated word-by-word captions, the app automates tedious post-production with AI Eye Contact correction, automatic zoom cuts and B-roll insertion, studio audio enhancement, AI Twin avatars, and lip-synced multilingual dubbing. Creators can even generate complete UGC-style ad variations using AI actors from a product link or brief, dramatically speeding up creative testing for TikTok and Meta Ads. Clean, fast, and purpose-built for modern smartphone creators, Captions turns raw selfie clips into polished social videos in minutes."
  },
  {
    name: "Vizard.ai",
    category: "Video",
    url: "https://vizard.ai",
    logo_url: "https://ui-avatars.com/api/?name=Vizard.ai&background=4f46e5&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free 60 mins/mo; Creator from $14.50/mo",
    description: "Vizard.ai is an AI video clipping and social media repurposing platform designed to help podcasters, marketers, agencies, and webinar hosts turn one long recording into dozens of ready-to-post short clips. After pasting a YouTube link or uploading a Zoom recording, Vizard's AI automatically identifies the most engaging highlights, applies smart speaker layout tracking, generates styled captions in 30+ languages, and writes accompanying social media post copy for LinkedIn, TikTok, and Instagram. Users can fine-tune cuts simply by editing the text transcript, apply custom brand templates, and schedule clips directly to connected social channels. With a free monthly quota and fast cloud rendering, Vizard.ai makes consistent short-form video publishing effortless."
  },

  // ======================== AUDIO (5 of 13 here) ========================
  {
    name: "Suno",
    category: "Audio",
    url: "https://suno.com",
    logo_url: "https://ui-avatars.com/api/?name=Suno&background=dc2626&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free 50 credits/day; Pro from $8/mo",
    is_featured: 1,
    description: "Suno is a groundbreaking AI music and song generator that creates radio-quality, full-length tracks complete with realistic vocals, instrumentation, harmonies, and custom lyrics directly from a short text prompt. Musicians, YouTube creators, podcast producers, and indie game developers use Suno to compose bespoke background scores, catchy jingles, acoustic ballads, hip-hop beats, and electronic anthems in seconds across virtually every genre. Custom Mode gives songwriters control over exact lyrics, song structure tags like verse and chorus, instrumental-only exports, audio extensions, and cover remixes. Offering 50 free daily credits for personal exploration and full commercial rights on Pro and Premier plans, Suno has redefined AI music creation."
  },
  {
    name: "Udio",
    category: "Audio",
    url: "https://www.udio.com",
    logo_url: "https://ui-avatars.com/api/?name=Udio&background=e11d48&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free monthly credits; Standard from $10/mo",
    description: "Udio is an advanced AI music generation studio founded by former Google DeepMind researchers, renowned for lush sonic fidelity, expressive vocal performances, and authentic genre production across rock, jazz, orchestral, pop, and electronic styles. Creators can generate tracks from simple mood prompts or enter custom lyrics, then iteratively build complete songs using section extensions, inpainting to fix specific lyric lines, remix sliders, and stem downloads for mixing inside DAWs like Ableton or Logic Pro. Content creators, filmmakers, and songwriters praise Udio for its rich audio clarity and fine-grained creative steering. With a free monthly credit tier and commercial licensing on paid plans, Udio is a top-tier AI audio and music platform."
  },
  {
    name: "Speechify",
    category: "Audio",
    url: "https://speechify.com",
    logo_url: "https://ui-avatars.com/api/?name=Speechify&background=2563eb&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free listening tier; Premium from $11.58/mo",
    description: "Speechify is a leading AI text-to-speech reader and voiceover studio built to turn PDFs, web articles, emails, Google Docs, and printed book pages into natural, high-speed audio listening experiences. Widely loved by students, busy executives, researchers, and readers with dyslexia or ADHD, Speechify lets users listen at up to 4.5x speed using lifelike AI voices—including celebrity narrators and 60+ languages—across Chrome, iOS, Android, and macOS. Beyond personal reading, Speechify Studio equips creators and businesses with voice cloning, AI video dubbing, and commercial voiceover generation for podcasts, ads, and e-learning courses. Free to start with seamless cross-device library sync, Speechify transforms reading into effortless listening."
  },
  {
    name: "WellSaid Labs",
    category: "Audio",
    url: "https://www.wellsaidlabs.com",
    logo_url: "https://ui-avatars.com/api/?name=WellSaid&background=1d4ed8&color=fff",
    pricing_model: "Paid",
    pricing_details: "Free 1-week trial; Creative plans from $49/mo",
    description: "WellSaid Labs is an enterprise-grade AI voiceover platform designed specifically for corporate training teams, e-learning instructional designers, marketing studios, and media producers who require broadcast-ready narration. Trained exclusively on ethically licensed studio voice actors, WellSaid delivers remarkably clear, warm, and consistent human-like speech with granular control over pronunciation respellings, pacing, emphasis, and pauses. Teams can collaborate inside shared workspaces, maintain unified brand voice libraries across thousands of course modules, and update audio scripts in seconds instead of re-booking studio recording sessions. Backed by commercial rights and enterprise security compliance, WellSaid Labs is a trusted AI speech solution for professional narration."
  },
  {
    name: "Lovo AI",
    category: "Audio",
    url: "https://lovo.ai",
    logo_url: "https://ui-avatars.com/api/?name=Lovo+AI&background=7c3aed&color=fff",
    pricing_model: "Freemium",
    pricing_details: "Free 14-day trial; Basic from $24/mo",
    description: "Lovo AI (Genny) is an award-winning AI voice generator, text-to-speech engine, and online video production workspace tailored for marketers, advertisers, educators, and indie content creators. Featuring a library of over 500 expressive AI voices across 100+ languages with distinct emotional styles such as excited, empathetic, hesitant, or authoritative, Lovo makes it simple to produce compelling ad voiceovers, audiobook chapters, explainer narration, and character dialogue. Its integrated Genny studio pairs voice generation directly with timeline video editing, automatic subtitles, AI script writing, royalty-free sound effects, and instant voice cloning. Offering a free trial to preview studio voices alongside commercial rights on paid plans, Lovo AI is a versatile audio creation hub."
  }
];

module.exports = { extraServicesPart1 };
