# Little B...ch — Logic, Intent & Rationale

## Why This Exists

The extension exists to weaponise social curiosity as a distribution mechanism. The core insight: if you badge someone's profile with a funny/offensive rating, they will ask about it, install the extension to see their own, and the cycle repeats. No ad spend, no influencer marketing — the badge IS the marketing.

The secondary layer is cultural commentary. Twitter/X has a pattern of performative profiles — bio keyword density (CEO, visionary, investor, based, ser, gm), engagement farming, follower ratio manipulation. The scoring algorithm is a mirror held up to the worst impulses of the platform.

## Intent

Three goals, in order:

1. **Viral distribution** — every badged profile is a walking ad. The badge tells the viewer "you could see this person rated." To see your own, you install it. To rate others, you use the popup. The loop is self-sustaining.

2. **Cultural commentary through mechanics** — the LB/NB split is designed to be read both ways. A "Not a Bitch" badge at the highest tier (THE ONE) is intentionally ridiculous (⛪ nobody is this good). A "Little Bitch" badge at the top tier (Executive LB Honorary ⭐) looks prestigious until you read the subtext. There is no clean win. The system is reflecting the absurdity of rating human beings algorithmically.

3. **Community-owned reputation** — the nomination and immunity system creates a lightweight, zero-infra social consensus layer. Anyone can nominate (+2 to LB score) or vote to clear (-2). No moderation, no appeals, no central authority. Pure crowdsourced chaos.

## Core Architecture Decisions

### Vanilla JS, no build step

Intentional constraint. The extension is ~20KB of JS across 4 files. A bundler would add complexity for zero performance benefit. MV3 also bans remote code — every byte must ship in the package. Bundling would just concatenate files that already load in order via `manifest.json`.

The tradeoff: global IIFE modules (`Signals`, `Algorithms`, `Nominations`) as the dependency injection pattern. This is fragile (script load order is critical) but simple enough for a codebase this small. Scale past ~50KB and it should be bundled.

### chrome.storage.local instead of a backend

Radical simplicity. No server, no database, no API, no auth, no cost, no maintenance, offline-capable. The tradeoff: nomination data is per-device. User A and User B see different nomination totals because they each hold their own copy. This is intentionally broken for v1.0 — fixing it would require a backend (Cloudflare Worker + Durable Objects or Supabase) which adds cost and complexity before the extension has product-market fit.

The immunity system is designed with this constraint in mind: individual device->device consensus is fragile, but for a joke extension it's good enough.

### MutationObserver for SPA detection

Twitter/X is a single-page app that does not fire standard navigation events on route changes. The content script fires once per full page load; subsequent navigations are invisible to Chrome's content script API. `MutationObserver` on `<body>` watching for `location.href` changes is the only reliable way to detect profile page navigations.

The tradeoff: watching `<body>` subtree on an infinite-scroll page is CPU-heavy. The observer currently lacks a throttle — on heavy profiles with hundreds of tweets, this means unnecessary work. Fix deferred because it hasn't caused real-world issues yet.

### DOM scraping instead of Twitter API

The Twitter API requires OAuth, rate limits at 15 requests per 15 minutes on the free tier, and doesn't expose follower ratio or bio keywords in a usable shape anyway. DOM scraping is free, unbounded, and gives us exactly the signals we need (display name, bio, follower/following counts, join date, verification status).

The tradeoff: fragile. Twitter restructures its DOM periodically. The selectors use `data-testid` attributes (stable-ish internal testing hooks), not class names, which reduces breakage risk but doesn't eliminate it.

## Scoring Algorithm Rationale

### Signal weighting philosophy

The algorithm starts at 50 (neutral midpoint) and adjusts based on signals. This is deliberate: the default answer is "unable to determine," not "guilty until proven otherwise."

### Follower:Following ratio (20%)

The strongest signal. A ratio below 1.0 means the profile follows more people than follow them — classic follower-farming behaviour. Above 50 means genuine reach (celebrities, media accounts, established creators). The threshold tuning (1.0 for LB, 50 for NB) is aggressive — most genuine accounts land between 1-10.

### Bio keyword detection (15%)

The weighted keyword list is the most subjective component of the algorithm. Every keyword was chosen because it's observed on profiles that are performative. "Visionary" (+4) and "influencer" (+5) are the heaviest hitters because they're almost exclusively self-applied. "CEO" (+3) is common enough that it's lighter. "Building" (+1) is near-neutral — everyone builds something.

The keyword list is the primary tuning lever. Currently 26 keywords. If real-world testing shows too many false positives (e.g., legitimate CEOs getting LB), the weights need adjusting. If too few profiles trigger LB, the list needs expanding.

### Account age (10%)

Fresh accounts (< 6 months) get +8 because engagement farmers create new accounts frequently. Old accounts (> 24 months) get -3 as a benefit-of-doubt buffer. The pattern: new + aggressive bio = almost certainly LB. Old + mild bio = almost certainly NB.

### Post frequency (10%)

> 10 posts per day average across the account's lifespan flags as a chronic poster (+8). Under 1 per week gets -3. This catches the "I tweet 50 times a day about crypto" crowd.

### Verified status (10%)

Verified users get -5. This is deliberately generous — it assumes verified accounts are slightly less likely to be performative. The reality is many verified accounts are also LB material, which is why the weight is only 10%.

### Engagement metrics (15% + bonus)

Collected from the last 20 visible tweets. Two signals:
- **Reply ratio** (> 70% of posts have replies = +8): catches terminally online argument havers
- **Vanity ratio** (likes > 50 and retweet/like ratio < 0.1 = +5): catches self-congratulatory posting

Both are best-effort from DOM — Twitter doesn't reliably expose reply counts on timeline cards.

### Nomination adjustment (variable)

Each nomination adds +2; each immunity vote subtracts -2. This is a thin layer of social consensus over the algorithmic base score. The ±2 value is deliberately small (2% of the 0-100 range) — nominations influence but don't override the algorithm. A genuinely clean profile won't be pushed into LB territory by nominations alone.

## Badge Tier Design

### The 10-tier structure

6 NB tiers + 5 LB tiers = 11 total (including Unrated). The asymmetry is intentional: the NB spectrum is wider (scores 20-71) than the LB spectrum (72-100). This means most profiles land in NB, making an LB badge rarer and more notable.

### Visual design language

The colour spectrum communicates the rating direction:
- **NB spectrum:** Green → Teal → Gold → Divine Glow. Increasingly over-the-top praise that edges into mockery.
- **LB spectrum:** Grey → Yellow → Orange → Red → Gold. Escalating shame.

Both ends converge on gold at the extremes (NB5 THE ONE and LB5 Executive LB Honorary both use gold). This is intentional: at the extremes, the badge is visually indistinguishable — the system is asking "at what point does praise become mockery?"

### Why tiers are condescending on both sides

The NB tiers (THE ONE ⛪, Deity ✨, Legendary 🏆) are deliberately absurd. Nobody is THE ONE. The praise is itself a joke. The LB tiers (Executive LB Honorary ⭐) are mocking in the opposite direction — making a shame badge look prestigious.

There is no tier that is purely sincere. The system is a joke about the impossibility of algorithmic reputation.

## Nominations & Immunity

### Crowdsourced scoring as social layer

The nomination system exists to add a social dimension to a mechanical algorithm. An algorithmic scorer can be gamed (clean bio, high follower ratio, verified). Nominations add human judgement: someone who actually knows the profile can say "no, this person is definitely a Little Bitch."

### Per-voter uniqueness

Voter IDs are random UUIDs generated once per browser and stored in `localStorage`. This is weak identity (clearing browser data resets the voter), but strong enough for a joke extension. No login, no email, no friction.

### Immunity as tension mechanism

Immunity votes oppose nominations. This creates a tug-of-war: a popular profile with many nominations can be cleared by immunity votes. The badge flips to "Immune" when immunity > nominations.

The planned paid immunity ($2.99/month) in v1.1 would let a profile bypass the badge entirely by paying. This is the monetisation path and also a comment on how reputation is for sale everywhere.

### The viral loop

1. User visits profile → badge appears
2. Profile owner (or anyone else) asks "what's that badge?"
3. They install the extension to check their own score
4. They nominate other profiles → more badges → more questions
5. Each installation spreads through social curiosity alone

The loop relies on the badge being visible enough to trigger curiosity but not so prominent that profile owners find it and uninstall immediately. The current size (11px font, pill-style badge next to display name) is designed for visibility without annoyance.

## Why It Works as a Joke Extension

The extension succeeds if it makes people laugh and install it. It fails if it makes people feel genuinely attacked. The balance is:

- The algorithm is obviously subjective (bio keywords, follower ratio). Nobody can take a badge derived from "does their bio contain 'visionary'" as objective truth.
- The NB tiers are also ridiculous. Getting rated "THE ONE ⛪" is silly, not validating.
- The nomination system is transparent ("34 people said this profile is a Little Bitch").
- Paid immunity is the punchline — of course you can pay to remove a joke badge.

The worst outcome is someone feeling genuinely targeted. The best outcome is someone screenshotting their "Executive LB Honorary ⭐" badge and sharing it.
