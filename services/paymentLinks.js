// Live Stripe Payment Links for AI Entity (AIE — GBP 85% Off Launch Pricing)
const STRIPE_PAYMENT_LINKS = {
  fast_track: {
    url: process.env.STRIPE_LINK_FAST_TRACK || 'https://buy.stripe.com/00w5kFdjv7mB6fHbUZ8g000',
    priceGbp: 6,
    originalGbp: 39,
    billing: 'one-time',
    label: 'Fast-Track Listing (£6)'
  },
  featured: {
    url: process.env.STRIPE_LINK_FEATURED || 'https://buy.stripe.com/4gM4gB5R336lcE5f7b8g001',
    priceGbp: 12,
    originalGbp: 79,
    billing: '30 days one-time',
    label: 'Featured Spotlight (£12)'
  },
  pinned_start: {
    url: process.env.STRIPE_LINK_PINNED_START || 'https://buy.stripe.com/00w4gB5R39uJeMd2kp8g002',
    priceGbp: 37,
    originalGbp: 249,
    billing: '/month',
    label: 'Pinned Start Menu App (£37/mo)'
  },
  desktop_shortcut: {
    url: process.env.STRIPE_LINK_DESKTOP_SHORTCUT || 'https://buy.stripe.com/4gMaEZfrDgXbdI92kp8g003',
    priceGbp: 59,
    originalGbp: 399,
    billing: '/month',
    label: 'Sponsored Desktop Shortcut (£59/mo)'
  }
};

module.exports = { STRIPE_PAYMENT_LINKS };
