/**
 * Little B...ch — Background Service Worker
 * Manages storage, stale data cleanup, nomination syncing
 */
const STALE_AGE_MS = 24 * 60 * 60 * 1000; // 24h

// Load nominations module for service worker use
importScripts('data/nominations.js');

chrome.runtime.onInstalled.addListener(() => {
  // Create daily cleanup alarm
  chrome.alarms.create('cleanup-stale', { periodInMinutes: 60 });
  console.log('[Little B] Extension installed');
});

// ─── Handle messages from content script / popup ───
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.action) {
    case 'get-cached-score':
      getCachedScore(message.handle).then(sendResponse);
      return true;

    case 'nominate':
      handleNomination(message.handle, message.voterId, message.reason).then(sendResponse);
      return true;

    case 'vote-immunity':
      handleImmunityVote(message.handle, message.voterId).then(sendResponse);
      return true;

    case 'get-profile-data':
      getProfileData(message.handle).then(sendResponse);
      return true;

    case 'get-all-nominations':
      getAllNominations().then(sendResponse);
      return true;
  }
});

// ─── Alarm handler ───
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'cleanup-stale') {
    cleanupStaleData();
  }
});

// ─── Handlers ───

async function getCachedScore(handle) {
  const key = `lb_${handle.replace('@', '')}`;
  return new Promise((resolve) => {
    chrome.storage.local.get(key, (result) => {
      const data = result[key];
      if (data && Date.now() - data.timestamp < STALE_AGE_MS) {
        resolve(data);
      } else {
        resolve(null);
      }
    });
  });
}

async function handleNomination(handle, voterId, reason) {
  try {
    const result = await Nominations.nominate(handle, voterId, reason || '');
    return result;
  } catch (e) {
    return { success: false, reason: e.message };
  }
}

async function handleImmunityVote(handle, voterId) {
  try {
    const result = await Nominations.voteImmunity(handle, voterId);
    return result;
  } catch (e) {
    return { success: false, reason: e.message };
  }
}

async function getProfileData(handle) {
  const key = `lb_${handle.replace('@', '')}`;
  return new Promise((resolve) => {
    chrome.storage.local.get(key, (result) => {
      resolve(result[key] || null);
    });
  });
}

async function getAllNominations() {
  return new Promise((resolve) => {
    chrome.storage.local.get('little_b_nominations', (result) => {
      resolve(result.little_b_nominations || {});
    });
  });
}

// ─── Cleanup ───
async function cleanupStaleData() {
  return new Promise((resolve) => {
    chrome.storage.local.get(null, (all) => {
      const now = Date.now();
      let removed = 0;
      for (const [key, value] of Object.entries(all)) {
        if (key.startsWith('lb_') && value.timestamp && now - value.timestamp > STALE_AGE_MS) {
          chrome.storage.local.remove(key);
          removed++;
        }
      }
      if (removed > 0) console.log(`[Little B] Cleaned ${removed} stale entries`);
      resolve();
    });
  });
}
