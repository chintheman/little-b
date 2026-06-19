# Little B...ch 🅱️

> *The internet's most honest profile badging system*

A Chrome extension that automatically analyzes Twitter/X profiles and assigns a badge — **Little Bitch** with escalating tiers of shame, or **Not a Bitch** with increasingly over-the-top (condescending) praise.

## How It Works

1. Visit any profile on `x.com` — the extension reads public profile data from the DOM
2. A weighted algorithm scores the profile (0–100) based on signals like follower ratio, bio cringe keywords, account age, and verification status
3. A badge appears next to the display name: 🅱️ **Little Bitch** (warm/shame spectrum) or ✅ **Not a Bitch** (cool/praise spectrum)

### Badge Tiers

| Score | Badge | Vibe |
|-------|-------|------|
| < 20 | ❓ Unrated | Not enough signals |
| 20–34 | ⛪ THE ONE | Maximum ridiculous praise |
| 35–44 | ✨ Deity Tier | Nobody is this good |
| 45–54 | 🏆 Legendary Status | Sounds nice... but who measures respect this way? |
| 55–64 | 🤝 Respected by Peers | Clean profile |
| 65–71 | ✅ Not a Bitch | Legitimately not a bitch |
| 72–77 |  Little Bitch (Verified) | Dry mockery of verification |
| 78–82 | ⚡ Professional Little Bitch | Promoted, like LinkedIn Premium |
| 83–87 | 🔥 Senior Little Bitch | Corporate title nobody wants |
| 88–93 | 🛑 Staff Little Bitch | Organisational baggage |
| 94–100 | ⭐ Executive Little Bitch (Honorary) | Looks prestigious — the punchline is "honorary" |

## Installation (Dev Mode)

1. Open Chrome → `chrome://extensions`
2. Enable **Developer mode** (toggle top-right)
3. Click **"Load unpacked"**
4. Select the `little-b-extension/` folder
5. Visit any `x.com` profile — badge appears in ~1–2 seconds

## Development

All files are vanilla JS — no build tools needed.

```
little-b-extension/
├── manifest.json          # MV3 manifest
├── content.js             # Profile detection + badge injection
├── background.js          # Service worker — storage routing, cleanup
├── popup.html / popup.js  # Toolbar popup — check, nominate, preview
├── data/
│   ├── signals.js         # DOM extraction (IIIE module)
│   ├── algorithms.js      # Scoring engine (IIFE module)
│   └── nominations.js     # Crowd-sourced nomination storage
├── styles/badges.css      # Injection CSS — badge look & feel
├── assets/*.svg           # 11 SVG badge assets
└── icons/                 # Extension icons (16/48/128)
```

**Edit → Reload flow:** Make changes, go to `chrome://extensions`, click 🔄 on the extension card, reload the x.com tab.

## Architecture

```
User visits x.com/{handle}
        │
  content.js detects profile page
        │
  Signals.extractAll() reads DOM
        │
  Algorithms.computeScore() → 0–100
        │
  Badge injected next to display name
        │
  Result cached in chrome.storage.local
```

## Tech Stack

- **Manifest V3** — Chrome Extensions platform
- **Vanilla JS** — No frameworks, no build step, ~34KB total
- **MutationObserver** — SPA route detection (Twitter/X)
- **chrome.storage.local** — Zero-infra data persistence
- **IIFE modules** — Simple dependency injection between files

## Roadmap

- [x] MVP v1.0.0 — Profile scoring + badge injection
- [ ] GitHub repo + CI
- [ ] Chrome Web Store publishing
- [ ] Paid immunity ($2.99/month)
- [ ] Leaderboard / nomination browser
- [ ] Multi-platform (IG, TikTok, LinkedIn)

## License

MIT
