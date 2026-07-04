/**
 * Little B...ch — Scoring Algorithm
 * Maps raw profile signals -> badge tier
 */
const Algorithms = (() => {
  'use strict';

  // Bio keywords weighted by cringe level
  const LB_KEYWORDS = [
    { word: 'ceo', weight: 3 }, { word: 'founder', weight: 2 },
    { word: 'co-founder', weight: 2 }, { word: 'visionary', weight: 4 },
    { word: 'hustle', weight: 4 }, { word: 'grind', weight: 3 },
    { word: 'influencer', weight: 5 }, { word: 'guru', weight: 5 },
    { word: 'expert', weight: 2 }, { word: 'coach', weight: 2 },
    { word: 'disruptor', weight: 5 }, { word: 'thought leader', weight: 5 },
    { word: '#1', weight: 3 }, { word: 'investor', weight: 2 },
    { word: 'entrepreneur', weight: 2 }, { word: 'building', weight: 1 },
    { word: 'alpha', weight: 3 }, { word: 'based', weight: 3 },
    { word: 'gm', weight: 2 }, { word: 'ser', weight: 4 },
    { word: 'mentor', weight: 3 }, { word: 'angel', weight: 2 },
    { word: 'advisor', weight: 2 }, { word: 'x-founder', weight: 3 }
  ];

  /**
   * Compute a bitch-score between 0 (least bitchy) and 100 (most bitchy).
   * High score = Little Bitch territory
   * Low score = Not a Bitch territory
   */
  function computeScore(signals) {
    let score = 50; // neutral midpoint
    let reasons = [];

    // 1. Followers:Following ratio (weight: 20%)
    if (signals.followingCount > 0 && signals.followerCount > 0) {
      const ratio = signals.followerCount / signals.followingCount;
      if (ratio < 1) { score += 12; reasons.push('follower farmer (low f/f ratio)'); }
      else if (ratio > 50) { score -= 10; reasons.push('legit reach (high f/f ratio)'); }
      else if (ratio > 10) { score -= 5; }
    } else if (signals.followingCount > 0 && signals.followerCount === 0) {
      score += 8; reasons.push('nobody follows back');
    }

    // 2. Bio keyword hits (weight: 15%)
    const bio = (signals.bio || '').toLowerCase();
    let bioScore = 0;
    for (const kw of LB_KEYWORDS) {
      if (bio.includes(kw.word)) {
        bioScore += kw.weight;
      }
    }
    score += Math.min(bioScore, 15);
    if (bioScore >= 5) reasons.push(`bio keywords hit (${bioScore} pts)`);
    if (bio.includes('nft') || bio.includes('web3')) score += 3;
    if (bio.includes('dao')) score += 2;

    // 3. Verified status (weight: 10%)
    if (signals.isVerified) {
      // Verified users are slightly less likely to be LB
      score -= 5;
    }

    // 4. Account age (weight: 10%) — approximate via join year
    if (signals.joinDate) {
      const yearMatch = signals.joinDate.match(/(\d{4})/);
      if (yearMatch) {
        const year = parseInt(yearMatch[1]);
        const monthsAgo = (new Date().getFullYear() - year) * 12 + (new Date().getMonth() - 0);
        if (monthsAgo < 6) { score += 8; reasons.push('fresh account'); }
        else if (monthsAgo < 24) { score += 3; }
        else { score -= 3; } // older accounts get benefit of doubt
      }
    }

    // 5. Post frequency (weight: 10%) — infer from tweet count / account age
    // Rough: very high tweet counts for new accounts = chronic poster
    if (signals.tweetCount > 0 && signals.joinDate) {
      const yearMatch = signals.joinDate.match(/(\d{4})/);
      if (yearMatch) {
        const ageYears = Math.max(1, new Date().getFullYear() - parseInt(yearMatch[1]));
        const postsPerYear = signals.tweetCount / ageYears;
        if (postsPerYear > 3650) { score += 8; reasons.push('chronic poster (>10/day)'); }
        else if (postsPerYear > 1000) { score += 3; }
        else if (postsPerYear < 50) { score -= 3; } // infrequent = less LB
      }
    }

    // 6. Vanity ratio — high likes but low retweets = self-congratulatory (weight: 15%)
    // (Computed from recent posts)
    // Note: this is best-effort from the content script. content.js passes recentPosts.

    // 7. Website in bio with generic domain (extra)
    if (signals.website && signals.website.includes('linktr.ee')) {
      score += 5; reasons.push('linktree detected');
    }
    if (signals.website && signals.website.includes('beacons.ai')) {
      score += 4;
    }

    return {
      score: Math.round(Math.max(0, Math.min(100, score))),
      reasons
    };
  }

  /**
   * Enhance base score with recent post engagement data
   */
  function computeEngagementBoost(recentPosts) {
    if (!recentPosts || recentPosts.length === 0) return { boost: 0, reason: '' };
    
    const withReplies = recentPosts.filter(p => p.replyCount > 0);
    const withLikes = recentPosts.filter(p => p.likeCount > 0);
    
    let boost = 0;
    let reasons = [];

    // High reply ratio = terminally online argument haver
    const replyRatio = withReplies.length / recentPosts.length;
    if (replyRatio > 0.7) { boost += 8; reasons.push('high reply ratio (argument haver)'); }
    else if (replyRatio > 0.4) { boost += 3; }

    // High likes but low retweets — vanity pattern
    const tweetWithEng = recentPosts.filter(p => p.likeCount > 0 && p.retweetCount > 0);
    if (tweetWithEng.length > 0) {
      const avgLikes = recentPosts.reduce((s, p) => s + p.likeCount, 0) / recentPosts.length;
      const avgRetweets = recentPosts.reduce((s, p) => s + p.retweetCount, 0) / recentPosts.length;
      if (avgLikes > 50 && avgRetweets / avgLikes < 0.1) {
        boost += 5; reasons.push('vanity engagement (likes >> retweets)');
      }
    }

    return { boost, reason: reasons.join(' • ') };
  }

  /**
   * Map a score (0-100) to a badge tier
   */
  function scoreToTier(score) {
    if (score < 20) return { id: 'unrated', label: 'Unrated', category: 'none', emoji: '❓' };
    if (score >= 20 && score < 35) return { id: 'nb-the-one', label: 'THE ONE', category: 'nb', emoji: '⛪' };
    if (score >= 35 && score < 45) return { id: 'nb-deity', label: 'Deity Tier', category: 'nb', emoji: '✨' };
    if (score >= 45 && score < 55) return { id: 'nb-legendary', label: 'Legendary Status', category: 'nb', emoji: '🏆' };
    if (score >= 55 && score < 65) return { id: 'nb-respected', label: 'Respected by Peers', category: 'nb', emoji: '🤝' };
    if (score >= 65 && score < 72) return { id: 'nb-certified', label: 'Not a Bitch', category: 'nb', emoji: '✅' };

    if (score >= 72 && score < 78) return { id: 'lb-verified', label: 'Little Bitch (Verified)', category: 'lb', emoji: '' };
    if (score >= 78 && score < 83) return { id: 'lb-professional', label: 'Professional Little Bitch', category: 'lb', emoji: '⚡' };
    if (score >= 83 && score < 88) return { id: 'lb-senior', label: 'Senior Little Bitch', category: 'lb', emoji: '🔥' };
    if (score >= 88 && score < 94) return { id: 'lb-staff', label: 'Staff Little Bitch', category: 'lb', emoji: '🛑' };
    return { id: 'lb-executive', label: 'Executive Little Bitch (Honorary)', category: 'lb', emoji: '⭐' };
  }

  function getBadgeClass(tierId) {
    const map = {
      'unrated': 'lb-badge--unrated',
      'nb-certified': 'lb-badge--nb-certified',
      'nb-respected': 'lb-badge--nb-respected',
      'nb-legendary': 'lb-badge--nb-legendary',
      'nb-deity': 'lb-badge--nb-deity',
      'nb-the-one': 'lb-badge--nb-the-one',
      'lb-verified': 'lb-badge--lb-verified',
      'lb-professional': 'lb-badge--lb-professional',
      'lb-senior': 'lb-badge--lb-senior',
      'lb-staff': 'lb-badge--lb-staff',
      'lb-executive': 'lb-badge--lb-executive',
    };
    return map[tierId] || 'lb-badge--unrated';
  }

  return { computeScore, computeEngagementBoost, scoreToTier, getBadgeClass };
})();
