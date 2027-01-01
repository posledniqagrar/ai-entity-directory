const { getDb } = require('../database');

let isRunningCheck = false;

async function checkSingleService(service) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  let status = 'ok';
  let httpStatus = 0;
  let pricingChangedFlag = 0;

  try {
    let resp = await fetch(service.url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': 'AIEntityHealthBot/1.0 (+https://aientity.co.uk)' }
    });

    // Some sites reject HEAD (405/403), fallback to lightweight GET
    if (resp.status === 405 || resp.status === 403 || resp.status === 400) {
      resp = await fetch(service.url, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers: { 'User-Agent': 'AIEntityHealthBot/1.0 (+https://aientity.co.uk)' }
      });
    }

    httpStatus = resp.status;
    if (resp.status >= 200 && resp.status < 400) {
      status = resp.redirected ? 'redirect' : 'ok';
      // Optional pricing shift heuristic for tools marked Free
      if ((service.pricing_model || '').toLowerCase() === 'free' && resp.headers.get('content-type')?.includes('text/html')) {
        try {
          const html = (await resp.text()).slice(0, 30000).toLowerCase();
          if (/\b(credit card required|no free plan|starting at \$\d+|paid plans only)\b/.test(html)) {
            pricingChangedFlag = 1;
          }
        } catch (e) {}
      }
    } else if (resp.status === 403 || resp.status === 429) {
      // Bot-protected but alive
      status = 'ok';
    } else {
      status = 'broken';
    }
  } catch (err) {
    status = err.name === 'AbortError' ? 'timeout' : 'broken';
    httpStatus = 0;
  } finally {
    clearTimeout(timeout);
  }

  return { id: service.id, name: service.name, url: service.url, status, httpStatus, pricingChangedFlag };
}

async function runLinkHealthCheck({ limit = 50, onlyStale = false } = {}) {
  if (isRunningCheck) {
    return { alreadyRunning: true, checked: 0, results: [] };
  }

  isRunningCheck = true;
  const db = getDb();
  const results = [];

  try {
    const query = onlyStale
      ? `SELECT id, name, url, pricing_model FROM services WHERE status = 'approved' AND (last_checked_at IS NULL OR last_checked_at < datetime('now', '-7 days')) ORDER BY last_checked_at ASC LIMIT ?`
      : `SELECT id, name, url, pricing_model FROM services WHERE status = 'approved' ORDER BY last_checked_at ASC LIMIT ?`;

    const services = await db.all(query, [limit]);

    // Check in batches of 10 for politeness & speed across 50-URL runs
    const batchSize = 10;
    for (let i = 0; i < services.length; i += batchSize) {
      const batch = services.slice(i, i + batchSize);
      const batchResults = await Promise.all(batch.map(checkSingleService));
      for (const r of batchResults) {
        results.push(r);
        await db.run(
          `UPDATE services SET link_status = ?, http_status = ?, last_checked_at = CURRENT_TIMESTAMP, pricing_changed_flag = ? WHERE id = ?`,
          [r.status, r.httpStatus, r.pricingChangedFlag, r.id]
        );
      }
    }
  } finally {
    isRunningCheck = false;
  }

  const summary = {
    checked: results.length,
    ok: results.filter(r => r.status === 'ok' || r.status === 'redirect').length,
    broken: results.filter(r => r.status === 'broken').length,
    timeout: results.filter(r => r.status === 'timeout').length,
    pricingAlerts: results.filter(r => r.pricingChangedFlag === 1).length,
    results
  };

  return summary;
}

function scheduleWeeklyLinkCheck() {
  const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;
  // Run weekly in background without blocking startup
  setInterval(() => {
    console.log('[LinkHealth] Starting scheduled weekly link & pricing check...');
    runLinkHealthCheck({ limit: 100, onlyStale: true })
      .then(s => console.log('[LinkHealth] Weekly check completed:', { checked: s.checked, ok: s.ok, broken: s.broken, pricingAlerts: s.pricingAlerts }))
      .catch(err => console.error('[LinkHealth] Weekly check failed:', err.message));
  }, ONE_WEEK_MS);
}

module.exports = { checkSingleService, runLinkHealthCheck, scheduleWeeklyLinkCheck };
