'use strict';

const SITES = ['nasabet.org', 'betlahze.com', 'parsiga.co', 'aliencdn.com'];
const isSupportedHost = host => SITES.some(site => host === site || host.endsWith('.' + site));

function TacticalEstimator() {
  let round = 0;
  let ema = null;
  const history = [];

  function observe(v) {
    if (!Number.isFinite(v) || v < 1) return false;
    round++;
    ema = ema === null ? v : 0.3 * v + 0.7 * ema;
    history.push(v);
    if (history.length > 10) history.shift();
    return true;
  }

  function nextEstimate() {
    if (round < 3) return { round, estimate: null, median: null };
    const sorted = history.slice().sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    const median = sorted.length % 2 ? sorted[mid] : sorted[mid - 1] / 2 + sorted[mid] / 2;
    const mean = history.reduce((total, v) => total + v / history.length, 0);
    return { round, estimate: 0.5 * ema + 0.3 * median + 0.2 * mean, median };
  }

  function reset() {
    round = 0;
    ema = null;
    history.length = 0;
  }
  return { observe, nextEstimate, reset };
}

// ─── Crash Round Detection (read-only) ───────────────────────────
/**
 * Watches the page for crash round results. Nasabet/Aliencdn games expose
 * last-round multipliers in the DOM (history chips like "1.62x"). We parse
 * the most recent "last round" value so the estimator has fresh data.
 *
 * This only READS the DOM; it never writes to inputs.
 */
function parseMultiplier(text) {
  const normalized = text.trim()
    .replace(/[۰-۹]/g, c => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c))
    .replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c))
    .replace(/٫/g, '.');
  const match = /^(\d+(?:\.\d+)?)\s*[x×]?$/i.exec(normalized);
  const value = match ? Number(match[1]) : NaN;
  return Number.isFinite(value) && value >= 1 ? value : null;
}

function detectLastCrashValue(root = document) {
  const patterns = [
    '.crash-history .item .multiplier',
    '[class*="lastRound"] [class*="multiplier"]',
    '[data-crash-result]',
  ];
  for (const selector of patterns) {
    const el = root.querySelector(selector);
    if (!el) continue;
    const value = parseMultiplier(el.textContent || '');
    if (value !== null) return value;
  }
  return null;
}

// ─── HUD (display only) ─────────────────────────────────────────
var HUD_ID = 'enfejarbot-estimator-hud';

function createEstimatorHud() {
  if (document.getElementById(HUD_ID)) return null;

  var hud = document.createElement('div');
  hud.id = HUD_ID;
  hud.className = 'enfejarbot-estimator-hud';
  hud.setAttribute('aria-label', 'Enfejar tactical crash estimator (display only)');

  var nextBadge = document.createElement('span');
  nextBadge.className = 'eb-estimator-badge next-badge';
  nextBadge.textContent = 'تخمین تاریخی ×—';

  var safeBadge = document.createElement('span');
  safeBadge.className = 'eb-estimator-badge safe-badge';
  safeBadge.textContent = 'میانه ×—';

  var roundsBadge = document.createElement('span');
  roundsBadge.className = 'eb-estimator-badge rounds-badge';
  roundsBadge.textContent = 'مشاهده‌ها: 0';

  var disclaimer = document.createElement('span');
  disclaimer.className = 'eb-estimator-disclaimer';
  disclaimer.textContent = 'آمار تاریخی؛ نه پیش‌بینی';

  var resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.textContent = 'پاک‌کردن آمار';
  resetBtn.className = 'eb-estimator-reset-btn';

  hud.appendChild(nextBadge);
  hud.appendChild(safeBadge);
  hud.appendChild(roundsBadge);
  hud.appendChild(disclaimer);
  hud.appendChild(resetBtn);

  function mount() {
    if (document.body) {
      document.body.appendChild(hud);
      return;
    }
    document.addEventListener('DOMContentLoaded', function() {
      document.body.appendChild(hud);
    }, { once: true });
  }

  mount();

  return {
    el: hud,
    update: function(est) {
      if (!est) {
        nextBadge.textContent = 'تخمین تاریخی ×—';
        safeBadge.textContent = 'میانه ×—';
        roundsBadge.textContent = 'مشاهده‌ها: 0';
        return;
      }
      nextBadge.textContent = 'تخمین تاریخی ×' + (est.estimate === null ? '—' : est.estimate.toFixed(2));
      safeBadge.textContent = 'میانه ×' + (est.median === null ? '—' : est.median.toFixed(2));
      roundsBadge.textContent = 'مشاهده‌ها: ' + est.round;
    },
    resetBtn: resetBtn,
  };
}

// ─── Main Entry ─────────────────────────────────────────────────
function init() {
  var host = window.location.hostname || '';

  if (!isSupportedHost(host)) return;

  var estimator = TacticalEstimator();
  var hud = createEstimatorHud();
  if (!hud) return;

  hud.resetBtn.addEventListener('click', function() {
    estimator.reset();
    hud.update(null);
  });

  // Poll for new crash results and update the display-only HUD
  var lastSeenValue = null;
  setInterval(function() {
    var v = detectLastCrashValue();
    if (v !== null && v !== lastSeenValue) {
      estimator.observe(v);
      lastSeenValue = v;
      hud.update(estimator.nextEstimate());
    }
  }, 1000);

  // Initial render
  hud.update(estimator.nextEstimate());
}

if (typeof module !== 'undefined') module.exports = { TacticalEstimator, isSupportedHost, parseMultiplier };

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
}
