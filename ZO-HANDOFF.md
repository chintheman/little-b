# Zo Handoff — Little B...ch Chrome Extension

## What's Ready

- **Source code:** `/home/workspace/little-b-extension/`
- **Publish zip:** `/home/workspace/little-b-v1.0.0.zip`
- **Git:** Local repo initialized (`git log` for history)

## What Zo Should Do

### 1. Load the extension in Chrome
```
1. Open Chrome on Zo desktop
2. Go to chrome://extensions
3. Enable Developer mode (toggle top-right)
4. Click "Load unpacked"
5. Select /home/workspace/little-b-extension/
```

### 2. Test on real X profiles
Visit a few profiles and verify:
- Badge appears next to display name (~1-2s delay)
- Different tier badges show for different profile types
- Popup (click red B icon) shows cached score

Good LB test targets: corny crypto influencers with "CEO/visionary/guru" bios, engagement farmers, high-follower low-engagement accounts

### 3. Push to GitHub
```bash
cd /home/workspace/little-b-extension/
gh repo create chintheman/little-b --public --push --source=. --remote=origin
```

### 4. Publish to Chrome Web Store (optional)
```bash
# Already zipped at /home/workspace/little-b-v1.0.0.zip
# Upload via https://chrome.google.com/webstore/devconsole
# Name: "Little B...ch" (censored for Store compliance)
# Category: Social & Communication
```

### To call back to Hermes
```bash
# Hermes API is at http://127.0.0.1:8642
bun run Skills/hermes-bridge/scripts/hermes.ts chat "I need help with the extension"
```

## Notes
- All vanilla JS — no build step needed. Edit → reload extension → refresh X tab.
- Core scoring algorithm in `data/algorithms.js`, DOM extraction in `data/signals.js`
- Known issue: MutationObserver CPU usage on heavy profiles (200ms throttle todo)
