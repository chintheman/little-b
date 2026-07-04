/**
 * Little B...ch — Nomination & Immunity Storage
 * chrome.storage.local CRUD with vote-based immunity
 */
const Nominations = (() => {
  'use strict';

  const STORAGE_KEY = 'little_b_nominations';
  const IMMUNITY_KEY = 'little_b_immunity';

  /**
   * Load all nominations from storage
   */
  function getAll() {
    return new Promise((resolve) => {
      chrome.storage.local.get(STORAGE_KEY, (result) => {
        resolve(result[STORAGE_KEY] || {});
      });
    });
  }

  /**
   * Save all nominations
   */
  function saveAll(nominations) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ [STORAGE_KEY]: nominations }, resolve);
    });
  }

  /**
   * Get nominations for a specific handle
   */
  async function getForHandle(handle) {
    const all = await getAll();
    return all[handle] || { count: 0, voters: [], nominations: [] };
  }

  /**
   * Nominate a handle as "Little B..."
   * @param {string} handle — @username
   * @param {string} voterId — unique voter identifier (extension user ID)
   * @param {string} reason — optional reason text
   */
  async function nominate(handle, voterId, reason = '') {
    const all = await getAll();
    if (!all[handle]) {
      all[handle] = { count: 0, voters: [], nominations: [] };
    }
    const entry = all[handle];

    // Already voted by this user
    if (entry.voters.includes(voterId)) {
      return { success: false, reason: 'already_voted' };
    }

    entry.count += 1;
    entry.voters.push(voterId);
    entry.nominations.push({
      voterId,
      reason,
      timestamp: Date.now()
    });

    await saveAll(all);
    return { success: true, total: entry.count };
  }

  /**
   * Vote AGAINST the "Little B..." label (immunity vote)
   * @param {string} handle
   * @param {string} voterId
   */
  async function voteImmunity(handle, voterId) {
    const immunity = await getImmunity(handle);
    
    if (immunity.voters.includes(voterId)) {
      return { success: false, reason: 'already_voted' };
    }

    immunity.votes += 1;
    immunity.voters.push(voterId);
    await saveImmunity(handle, immunity);

    return { success: true, total: immunity.votes };
  }

  /**
   * Load immunity data for a handle
   */
  async function getImmunity(handle) {
    return new Promise((resolve) => {
      chrome.storage.local.get(IMMUNITY_KEY, (result) => {
        const all = result[IMMUNITY_KEY] || {};
        resolve(all[handle] || { votes: 0, voters: [], paidUntil: null });
      });
    });
  }

  /**
   * Save immunity data
   */
  function saveImmunity(handle, data) {
    return new Promise((resolve) => {
      chrome.storage.local.get(IMMUNITY_KEY, (result) => {
        const all = result[IMMUNITY_KEY] || {};
        all[handle] = data;
        chrome.storage.local.set({ [IMMUNITY_KEY]: all }, resolve);
      });
    });
  }

  /**
   * Get total score adjustment from nominations for a handle
   * Each nomination adds +2 to LB score; each immunity vote subtracts -2
   * Returns net adjustment (positive = more LB, negative = less LB)
   */
  async function getNominationAdjustment(handle) {
    const noms = await getForHandle(handle);
    const imm = await getImmunity(handle);
    return (noms.count * 2) - (imm.votes * 2);
  }

  /**
   * Determine immunity status for a handle.
   * Vote-based (free) immunity: net immunity votes > nomination count.
   * Paid immunity: an active paidUntil timestamp.
   */
  async function getImmuneStatus(handle) {
    const noms = await getForHandle(handle);
    const imm = await getImmunity(handle);
    const paidImmune = !!(imm.paidUntil && imm.paidUntil > Date.now());
    const voteImmune = imm.votes > noms.count;
    return { immune: paidImmune || voteImmune, paidImmune, voteImmune };
  }

  return { getAll, getForHandle, nominate, voteImmunity, getImmunity, getNominationAdjustment, getImmuneStatus };
})();
