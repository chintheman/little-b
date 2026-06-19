/**
 * Little B...ch — Signal Extraction
 * Reads Twitter/X profile data from page DOM
 */
const Signals = (() => {
  'use strict';

  function getDisplayName() {
    const el = document.querySelector('div[data-testid="UserName"] span');
    return el ? el.textContent.trim() : '';
  }

  function getHandle() {
    const parts = location.pathname.split('/').filter(Boolean);
    return parts.length >= 1 ? `@${parts[0]}` : '';
  }

  function getBio() {
    const el = document.querySelector('div[data-testid="UserDescription"]');
    return el ? el.textContent.trim() : '';
  }

  function getFollowerCount() {
    const els = document.querySelectorAll('a[href$="/followers"] span');
    for (const el of els) {
      const text = el.textContent.trim();
      const num = parseCount(text);
      if (num > 0) return num;
    }
    return 0;
  }

  function getFollowingCount() {
    const els = document.querySelectorAll('a[href$="/following"] span');
    for (const el of els) {
      const text = el.textContent.trim();
      const num = parseCount(text);
      if (num > 0) return num;
    }
    return 0;
  }

  function getTweetCount() {
    const els = document.querySelectorAll('a[href*="/tweets"] span, a[href*="/tweets"]');
    for (const el of els) {
      const text = el.textContent.trim();
      const num = parseCount(text);
      if (num > 0) return num;
    }
    return 0;
  }

  function isVerified() {
    return !!document.querySelector('[data-testid="UserName"] svg[aria-label*="Verified"]');
  }

  function getJoinDate() {
    const spans = document.querySelectorAll('div[data-testid="UserProfileHeader_Items"] span');
    for (const span of spans) {
      if (span.textContent.includes('Joined')) {
        return span.textContent.replace('Joined', '').trim();
      }
    }
    return '';
  }

  function getRecentPosts(limit = 20) {
    const articles = document.querySelectorAll('article[data-testid="tweet"]');
    const posts = [];
    for (let i = 0; i < Math.min(articles.length, limit); i++) {
      const article = articles[i];
      const textEl = article.querySelector('div[data-testid="tweetText"]');
      const replyEl = article.querySelector('[data-testid="reply"]');
      const likeEl = article.querySelector('[data-testid="like"]');
      const retweetEl = article.querySelector('[data-testid="retweet"]');

      posts.push({
        text: textEl ? textEl.textContent.substring(0, 100) : '',
        replyCount: parseAttrCount(replyEl),
        likeCount: parseAttrCount(likeEl),
        retweetCount: parseAttrCount(retweetEl)
      });
    }
    return posts;
  }

  function parseCount(text) {
    if (!text) return 0;
    text = text.replace(/[^0-9.KkMmBb]/g, '').toUpperCase();
    if (text.includes('K')) return parseFloat(text) * 1000;
    if (text.includes('M')) return parseFloat(text) * 1000000;
    if (text.includes('B')) return parseFloat(text) * 1000000000;
    return parseInt(text) || 0;
  }

  function parseAttrCount(el) {
    if (!el) return 0;
    const text = el.getAttribute('aria-label') || el.textContent || '';
    return parseCount(text);
  }

  function getWebsite() {
    const el = document.querySelector('[data-testid="UserProfileHeader_Items"] a[rel="me"]');
    return el ? el.href : '';
  }

  function getLocation() {
    const spans = document.querySelectorAll('div[data-testid="UserProfileHeader_Items"] span');
    for (const span of spans) {
      const t = span.textContent.trim();
      if (t && t !== 'Joined ' && !t.startsWith('Joined') && !t.startsWith('$')) {
        // Check if it's the location (not join date, not a known pattern)
        if (span.closest('a')) continue;
        return t;
      }
    }
    return '';
  }

  function extractAll() {
    const displayName = getDisplayName();
    const bio = getBio();
    const followerCount = getFollowerCount();
    const followingCount = getFollowingCount();
    const tweetCount = getTweetCount();
    const verified = isVerified();
    const joinDate = getJoinDate();
    const website = getWebsite();
    const handle = getHandle();

    return {
      displayName,
      handle,
      bio,
      followerCount,
      followingCount,
      tweetCount,
      isVerified: verified,
      joinDate,
      website,
      url: location.href,
      timestamp: Date.now()
    };
  }

  return { extractAll, getRecentPosts };
})();
