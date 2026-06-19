/**
 * Little B...ch — Popup Logic
 * All dynamic content uses safe DOM methods (no innerHTML)
 */
(function () {
  'use strict';

  const TIERS = [
    { id: 'nb-the-one', label: 'THE ONE ⛪' },
    { id: 'nb-deity', label: 'Deity ✨' },
    { id: 'nb-legendary', label: 'Legendary 🏆' },
    { id: 'nb-respected', label: 'Respected 🤝' },
    { id: 'nb-certified', label: 'Not a Bitch ✅' },
    { id: 'lb-verified', label: 'LB Verified' },
    { id: 'lb-professional', label: 'Pro LB ⚡' },
    { id: 'lb-senior', label: 'Senior LB 🔥' },
    { id: 'lb-staff', label: 'Staff LB 🛑' },
    { id: 'lb-executive', label: 'Executive LB ⭐' },
    { id: 'unrated', label: 'Unrated ❓' },
  ];

  document.addEventListener('DOMContentLoaded', () => {
    renderTierPreview();
    document.getElementById('checkBtn').addEventListener('click', checkProfile);
    document.getElementById('handleInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') checkProfile();
    });
    document.getElementById('nominateBtn').addEventListener('click', nominateProfile);
    document.getElementById('immunityBtn').addEventListener('click', voteImmunity);
  });

  function sanitizeHandle(str) {
    return str.trim().replace(/[^a-zA-Z0-9_]/g, '');
  }

  function renderTierPreview() {
    const container = document.getElementById('tierPreview');
    TIERS.forEach(t => {
      const span = document.createElement('span');
      span.className = `preview-item lb-badge--${t.id}`;
      span.textContent = t.label;
      container.appendChild(span);
    });
  }

  function showMsg(area, type, text) {
    area.textContent = '';
    const div = document.createElement('div');
    div.className = `msg msg-${type}`;
    div.textContent = text;
    area.appendChild(div);
  }

  function showStatus(area, text) {
    area.textContent = '';
    const div = document.createElement('div');
    div.className = 'status';
    div.textContent = text;
    area.appendChild(div);
  }

  async function checkProfile() {
    const input = document.getElementById('handleInput');
    const area = document.getElementById('resultArea');
    const rawHandle = sanitizeHandle(input.value);

    if (!rawHandle) {
      showMsg(area, 'error', 'Enter a username');
      return;
    }

    showStatus(area, 'Looking up...');

    const key = `lb_${rawHandle}`;
    chrome.storage.local.get(key, (result) => {
      area.textContent = '';
      const data = result[key];

      if (data && data.tier) {
        const tierClass = data.tier.startsWith('nb-') ? 'tier-nb' :
                          data.tier.startsWith('lb-') ? 'tier-lb' : 'tier-none';

        const display = document.createElement('div');
        display.className = 'tier-display';

        const inner = document.createElement('div');
        const lbl = document.createElement('div');
        lbl.className = `tier-label ${tierClass}`;
        lbl.textContent = data.tierLabel || data.tier;
        inner.appendChild(lbl);

        const sc = document.createElement('div');
        sc.className = 'tier-score';
        sc.textContent = `Score: ${data.score}/100 · ${data.handle}`;
        inner.appendChild(sc);
        display.appendChild(inner);
        area.appendChild(display);

        // Reasons
        if (data.reasons && data.reasons.length > 0) {
          const rDiv = document.createElement('div');
          rDiv.style.cssText = 'margin-top: 8px; font-size: 11px; color: #555;';
          data.reasons.slice(0, 3).forEach(r => {
            const li = document.createElement('div');
            li.textContent = `• ${r}`;
            rDiv.appendChild(li);
          });
          area.appendChild(rDiv);
        }

        // Timestamp
        const ts = document.createElement('div');
        ts.style.cssText = 'margin-top: 8px; font-size: 10px; color: #333;';
        ts.textContent = `Last checked: ${new Date(data.timestamp).toLocaleString()}`;
        area.appendChild(ts);

      } else {
        showMsg(area, 'error', `No cached data for @${rawHandle}`);
        showStatus(area, `Visit x.com/${rawHandle} in a tab to score them first.`);
      }
    });
  }

  function getVoterId() {
    let id = localStorage.getItem('lb_voter_id');
    if (!id) {
      id = 'user_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
      localStorage.setItem('lb_voter_id', id);
    }
    return id;
  }

  async function nominateProfile() {
    const input = document.getElementById('nominateInput');
    const msgArea = document.getElementById('actionMsg');
    const rawHandle = sanitizeHandle(input.value);

    if (!rawHandle) {
      showMsg(msgArea, 'error', 'Enter a username');
      return;
    }

    msgArea.textContent = '';
    showStatus(msgArea, 'Nominating...');

    const voterId = getVoterId();

    try {
      const result = await chrome.runtime.sendMessage({
        action: 'nominate',
        handle: `@${rawHandle}`,
        voterId
      });

      if (result && result.success) {
        showMsg(msgArea, 'success', `👇 @${rawHandle} nominated! Total: ${result.total}`);
      } else if (result && result.reason === 'already_voted') {
        showMsg(msgArea, 'error', `You already nominated @${rawHandle}`);
      } else {
        showMsg(msgArea, 'error', `Could not nominate (${result?.reason || 'unknown'})`);
      }
    } catch (e) {
      showMsg(msgArea, 'error', `Error: ${e.message}`);
    }
  }

  async function voteImmunity() {
    const input = document.getElementById('immunityInput');
    const msgArea = document.getElementById('actionMsg');
    const rawHandle = sanitizeHandle(input.value);

    if (!rawHandle) {
      showMsg(msgArea, 'error', 'Enter a username');
      return;
    }

    msgArea.textContent = '';
    showStatus(msgArea, 'Voting...');

    const voterId = getVoterId();

    try {
      const result = await chrome.runtime.sendMessage({
        action: 'vote-immunity',
        handle: `@${rawHandle}`,
        voterId
      });

      if (result && result.success) {
        showMsg(msgArea, 'success', `🛡️ Voted to clear @${rawHandle}. Total: ${result.total}`);
      } else if (result && result.reason === 'already_voted') {
        showMsg(msgArea, 'error', `You already voted to clear @${rawHandle}`);
      } else {
        showMsg(msgArea, 'error', `Could not vote (${result?.reason || 'unknown'})`);
      }
    } catch (e) {
      showMsg(msgArea, 'error', `Error: ${e.message}`);
    }
  }
})();
