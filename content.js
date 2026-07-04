/**
 * Little B...ch — Content Script
 * Injected into x.com/twitter.com — reads profile DOM, computes score, injects badge
 */
(function () {
  'use strict';

  let currentHandle = '';
  let lastUrl = location.href;
  let injectedProfiles = new Set();

  // ─── Initialisation ───
  init();

  // ─── SPA Route Detection ───
  const routeObserver = new MutationObserver(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      setTimeout(onRouteChange, 500); // Wait for DOM to settle
    }
  });
  routeObserver.observe(document.querySelector('body') || document.documentElement, {
    childList: true,
    subtree: true
  });

  // ─── Core Logic ───

  function init() {
    setTimeout(onRouteChange, 1000);
  }

  function onRouteChange() {
    const path = location.pathname;
    const parts = path.split('/').filter(Boolean);

    // Profile page: /username (no extra segments except /status/N)
    if (parts.length === 1 && !parts[0].startsWith('home') && !parts[0].startsWith('explore') && !parts[0].startsWith('search') && !parts[0].startsWith('notifications') && !parts[0].startsWith('messages') && !parts[0].startsWith('i') && !parts[0].startsWith('settings') && !parts[0].startsWith('compose')) {
      const handle = parts[0];
      if (handle && handle !== currentHandle) {
        currentHandle = handle;
        setTimeout(() => processProfile(handle), 1500);
      }
    } else {
      currentHandle = '';
    }
  }

  async function processProfile(handle) {
    // Wait for profile data to render
    const retries = 5;
    let signals = null;

    for (let i = 0; i < retries; i++) {
      await sleep(800);
      signals = Signals.extractAll();
      if (signals.displayName && signals.followerCount > 0) break;
    }

    if (!signals || !signals.displayName) {
      console.log('[Little B] Could not extract profile data');
      return;
    }

    // Get recent posts for engagement signals
    const recentPosts = Signals.getRecentPosts(20);

    // Compute score
    let result = Algorithms.computeScore(signals);
    const engagement = Algorithms.computeEngagementBoost(recentPosts);
    result.score += engagement.boost;
    if (engagement.reason) result.reasons.push(engagement.reason);

    // Get nomination adjustment
    let nomAdjustment = 0;
    try {
      nomAdjustment = await Nominations.getNominationAdjustment(`@${handle}`);
      result.score += nomAdjustment;
      if (nomAdjustment > 0) result.reasons.push(`nominated (+${nomAdjustment})`);
      if (nomAdjustment < 0) result.reasons.push(`immunity votes (${nomAdjustment})`);
    } catch (e) {
      // nominations module may not be available on first load
    }

    // Clamp and map
    result.score = Math.max(0, Math.min(100, result.score));
    const tier = Algorithms.scoreToTier(result.score);

    // Check immunity status (paid, or vote-based: immunity votes > nominations)
    let isImmune = false;
    try {
      const status = await Nominations.getImmuneStatus(`@${handle}`);
      isImmune = status.immune;
    } catch (e) {}

    // Inject badge
    injectBadge(handle, tier, result.score, result.reasons, isImmune);

    // Store result
    const cacheKey = `lb_${handle}`;
    chrome.storage.local.set({
      [cacheKey]: {
        handle: `@${handle}`,
        signals,
        score: result.score,
        tier: tier.id,
        tierLabel: `${tier.emoji} ${tier.label}`,
        reasons: result.reasons,
        timestamp: Date.now()
      }
    });
  }

  function injectBadge(handle, tier, score, reasons, isImmune) {
    const profileNameEl = document.querySelector('div[data-testid="UserName"]');
    if (!profileNameEl) return;

    // Don't inject twice
    const existing = profileNameEl.querySelector('.lb-badge-container');
    if (existing) {
      existing.remove();
    }

    const container = document.createElement('span');
    container.className = 'lb-badge-container';

    const badge = document.createElement('span');
    badge.className = `lb-badge ${Algorithms.getBadgeClass(tier.id)}`;

    if (isImmune) {
      badge.textContent = '🛡️ Immune';
      badge.className = 'lb-badge lb-badge--nb-certified';
      badge.setAttribute('data-tooltip', `Shielded by the community`);
    } else {
      badge.textContent = `${tier.emoji} ${tier.label}`;
    }

    if (!isImmune && reasons.length > 0) {
      badge.setAttribute('data-tooltip', reasons.slice(0, 3).join(' • '));
    }

    container.appendChild(badge);

    // Append badge after the UserName div's first child (the display name span)
    const nameSpan = profileNameEl.querySelector('span');
    if (nameSpan && nameSpan.parentNode === profileNameEl) {
      profileNameEl.insertBefore(container, nameSpan.nextSibling);
    } else {
      profileNameEl.appendChild(container);
    }

    injectedProfiles.add(handle);
    console.log(`[Little B] ${handle}: ${tier.label} (score: ${score})`);
  }

  function sleep(ms) {
    return new Promise(r => setTimeout(r, ms));
  }
})();
