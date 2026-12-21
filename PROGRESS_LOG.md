# GitWrap progress log

Runtime date for live validation in cycle 1: **2026-12-21** (UTC). Branch: `cursor/gitwrap-2026-wrapped-222a`. Pull request #1 was not merged.

---

## Cycle 3 — polish pass (2026-12-21)

### Root cause: Next.js “1 Issue” badge

- Console error in `nexts.dev` was React’s development `eval()` blocked by CSP `script-src` without `'unsafe-eval'`.
- Fix: `lib/securityHeaders.ts` adds `'unsafe-eval'` only when `NODE_ENV !== "production"`. Production CSP stays strict (no `unsafe-eval`).
- Verified: `nexts.dev` → 0 console errors, 0 issue badge. Final Playwright captures run against **`npm run build && npm run start`** (production) with 0 console errors and 0 overlays.

### Layout fixes

1. **Project DNA timeline** — Active ~18–24 month window (earliest repo clamped into lookback); 14px labels with word-aware truncation; ~16–20px bars; language labels with RIGHT gutter; fills desktop evidence column (`lg:min-h-[460px]`).
2. **Collaboration network** — SVG viewBox height 620; owner nodes centered with ≥52px vertical gaps; labels placed beside nodes (`start` anchor); `lg:min-h-[520px]`.
3. **Poster takeaway** — `lib/visual/posterCopy.ts` formats complete before/after sentences (e.g. `Before Feb 23: 8.3/week. After: 45.1/week — …`). Never mid-sentence `…` truncation. Unit-tested.
4. **Mobile fingerprint** — Emblem (~176×176) under title/tagline; trait bars always `grid-cols-2` so title + art + 8 bars fit above the fold on 390×844.
5. **Finale** — Left: large vertically centered square poster preview. Right: Top Discovery hero + takeaway + Square/Story/Landscape exports + Copy/Share + Replay. Height chain fixed so the preview centers in the content column.

### Verification

- `npx eslint app components lib --max-warnings=0`
- `npx tsc --noEmit`
- `npm test` — 49 tests
- `npm run build` + `npm run start`
- Production Playwright artifacts (0 console errors):

| File |
| --- |
| `/opt/cursor/artifacts/01-desktop-landscape-mutasim.png` |
| `/opt/cursor/artifacts/02-desktop-fingerprint-mutasim.png` |
| `/opt/cursor/artifacts/03-desktop-project-dna-mutasim.png` |
| `/opt/cursor/artifacts/04-desktop-collab-network-mutasim.png` |
| `/opt/cursor/artifacts/05-desktop-discovery-poster-finale-mutasim.png` |
| `/opt/cursor/artifacts/06-mobile-landscape-mutasim.png` |
| `/opt/cursor/artifacts/07-mobile-fingerprint-mutasim.png` |
| `/opt/cursor/artifacts/08-desktop-fingerprint-torvalds-steady-craft.png` |
| `/opt/cursor/artifacts/09-share-square.png` |
| `/opt/cursor/artifacts/10-share-story.png` |

---

## Cycle 2 — visual storytelling (2026-12-21)

### Design decisions

- **Full-bleed widescreen shell.** Removed the phone-width card floating in a black void on desktop. `WrapExperience` now fills the viewport with a max-width editorial frame (`1440px`), archetype-tinted radial washes, a crisp segmented progress bar, and tactile Prev/Next + keyboard navigation. Mobile stays edge-to-edge vertical.
- **Three-question contract on every intelligence slide.** `StoryFrame` structures discovery (oversized hero / `HeroStat`), why (16–19px editorial serif against the personal baseline), and evidence (purpose-built viz + expandable `HOW THIS WAS CALCULATED` drawer that surfaces before/after, p-value, and effect size).
- **Four reinvented visualizations.**
  1. **Contribution Landscape** — SVG ribbon with path draw-in, shaded before/after regime bands, absolute means (`Before X/wk → After Y/wk`), inflection marker, outlier peaks, week scrub.
  2. **Generative fingerprint art** — deterministic procedural SVG from the 8 orthogonal axes + archetype motif seed (`lib/visual/fingerprintArt.ts`), paired with full-label trait bars (Cadence, Intensity, Breadth, Collaboration, Longevity, Exploration, Focus, Momentum). No cryptic 4-letter labels.
  3. **Project DNA lifecycle timeline** — horizontal lifespan bands with repo names, languages, status legend (launched / maintained / revived), right-censoring called out for nascent launches.
  4. **Labeled collaboration network** — owner and repo labels visible by default, weighted edges, summary of external counts; still skipped under 3 external nodes.
- **Archetype visual system.** `lib/visual/archetypeTheme.ts` maps each archetype to accent/secondary colors, desktop layout (`split-left` / `split-right` / `band-hero` / `poster-stack`), and a procedural motif so Serial Launcher and Steady Craft (and the rest) visibly differ.
- **Discovery-led poster.** Share cards (`1080×1080`, `1080×1920`, `1200×630`) lead with the #1 surprising discovery (`heroMetric` + takeaway) and the generative fingerprint emblem, then verified metrics and language bar — not a generic 5-stat card.
- **CSP.** `connect-src` allows `https://avatars.githubusercontent.com` so `html-to-image` can paint avatars into PNG exports without violating the policy.
- **Archetype copy.** Rationales are human editorial lines; formulas stay in the evidence drawer / `FINGERPRINT_GUIDE`, not in the hero narrative.

### Critique iterations

1. First desktop pass eliminated the phone card; landscape hero (`+446%`) and before/after bands read clearly at 1440×900.
2. Fingerprint slide initially dumped formula strings from `fingerprint.evidence.*` into the why column — replaced with archetype editorial rationales; trait bars keep the numeric proof.
3. Finale poster preview collapsed to an empty void (flex height → scale 0) and PNG export failed under CSP (`connect-src 'self'` blocked avatar fetch). Fixed preview sizing + CSP; re-verified square/story/landscape downloads with zero clipping.
4. Motifs for Steady Craft vs Serial Launcher were too similar (both heavy horizontal bands). Steady Craft now uses ledger lines; Serial Launcher keeps launch-step stripes; Flagship keeps the cross-axis; Burst keeps rays.
5. Mobile (390×844) landscape and fingerprint re-checked for overflow and touch targets; story remains a vertical stack with the same three-question order.

### Accessibility / contrast

- Progress segments, Prev/Next, Pause (`aria-pressed`), evidence (`aria-expanded`), and network/timeline nodes remain keyboard-reachable.
- Hero numbers and body copy sit on ink/paper with acid or vermilion accents; supporting text bumped to ~16–19px.
- Fingerprint SVG exposes an `aria-label` listing the strongest axes; landscape and timeline name their data.
- `prefers-reduced-motion` still short-circuits Framer Motion path draw-in.
- Focus ring remains the acid outline via `:focus-visible`.

### Visual verification artifacts

Playwright, desktop `1440×900` and mobile `390×844`, profiles `mutasim-rehman` (Serial Launcher) and `torvalds` (Steady Craft):

| File | What |
| --- | --- |
| `/opt/cursor/artifacts/01-desktop-landscape-mutasim.png` | Contribution Landscape, +% hero, regime bands |
| `/opt/cursor/artifacts/02-desktop-fingerprint-mutasim.png` | Generative fingerprint + trait bars |
| `/opt/cursor/artifacts/03-desktop-project-dna-mutasim.png` | Project DNA lifecycle timeline |
| `/opt/cursor/artifacts/04-desktop-collab-network-mutasim.png` | Labeled collaboration network |
| `/opt/cursor/artifacts/05-desktop-discovery-poster-finale-mutasim.png` | Discovery-led finale + poster preview |
| `/opt/cursor/artifacts/06-mobile-landscape-mutasim.png` | Mobile landscape |
| `/opt/cursor/artifacts/07-mobile-fingerprint-mutasim.png` | Mobile fingerprint |
| `/opt/cursor/artifacts/08-desktop-fingerprint-torvalds-steady-craft.png` | Contrasting Steady Craft composition |
| `/opt/cursor/artifacts/09-desktop-landscape-torvalds.png` | Torvalds landscape (steady, no pace-shift band) |
| `/opt/cursor/artifacts/10-share-square.png` | 1080×1080 discovery poster export |

PNG exports for story and landscape formats also rendered cleanly during the same pass. Dev-only Next.js “1 Issue” badge is React `eval` under CSP in development; production builds do not need `unsafe-eval`.

### Verification

- `npx eslint app components lib --max-warnings=0`
- `npx tsc --noEmit`
- `npm test` — 47 tests
- `npm run build`

---

## Cycle 1 — statistics, API, validation (summary)

Cycle 1 locked the analytical contract: matched YoY windows, gated pace shifts with effect size + permutation p, orthogonal fingerprint axes, Kaplan–Meier lifespan with right-censoring, personal baselines, insight fields (`discovery`, `whyItMatters`, `evidence`, `heroMetric`, `archetypeTheme`), Search cut to ≤2 public / 0 token, LRU + singleflight, security headers. Synthetic + 20-profile live tables remain the ground truth for those modules. See git history `085bf03` / `471de48` for the full cycle 1 audit notes.
