# GitWrap progress log

Runtime date for live validation: **2026-12-22** (UTC). Branch: `cursor/gitwrap-2026-wrapped-222a`. Pull request #1 was not merged.

---

## Cycle 4 — product-level redesign (2026-12-22)

### Why

Cycle 3’s intelligence engine was strong, but the Wrapped story repeated `+446%` across Landscape / Evolution / What Stood Out / Poster, leaked statistical jargon into the primary experience, kept every slide on ink, and showed inconsistent contribution totals between slides and PNG exports.

### Architecture: Story ↔ Analytics

Two distinct modes, toggled from the wrap top bar and finale (`?mode=analytics`):

1. **Story Mode (default)** — color-blocked editorial chapters, personalized headlines, zero p-values / modified Z / rank-biserial / Gini / CV / 0–100 rating bars.
2. **Detailed Analytics Mode** — weekly landscape with before/after means, effect sizes, permutation p, fingerprint formulas, PR status table, lifecycle, methodology notes.

### Narrative planner (`lib/narrative/`)

- `planNarrative` builds a deduplicated chapter sequence with a hard anti-repetition rule: each primary `headlineKey` (e.g. `pace-shift`, `yoy-growth`, `peak-week`) headlines at most one chapter.
- For `@mutasim-rehman` 2026, YoY (`12×`) won the Evolution chapter; pace-shift did **not** also headline.
- Cross-metric links:
  - Peak week `2026-11-09`–`15` (207 contributions) → driving repos created that week.
  - External repos grouped into ecosystems (Python Data/ML includes PyTorch, pandas, SciPy, Polars; Systems/Infra includes Apache, NVIDIA).
  - PR status census in token mode: submitted / merged / open / closed (never conflated).
- Personalized headlines only — no “What stood out” / “Contribution Landscape”.

### Contribution total integrity

- Root cause: GraphQL `totalContributions` could disagree with year-filtered `days[]` sums used by YoY/rhythm/exports.
- Fix: `verifiedContributionTotal(days, headline)` prefers `sum(days)`; `buildWrap` assigns that to `contributions.total`; narrative, slides, analytics, and share cards all read the same helper.
- Live check for `@mutasim-rehman`: `total === daySum === narrative.verifiedTotal === 2090`.

### Visual system

- Color-blocked chapters: Acid opening/identity, Vermilion peak week, Bone universe, Ink+lime OSS, Cobalt collectibles, Paper interest.
- Radar chart replaced by sculptural generative `DeveloperEmblem` (orbital/spirograph rings seeded by fingerprint axes).
- Individually designed SVG `AchievementMedal` emblems per badge id.
- Share posters lead with distinct narrative highlights + emblem; complete sentences (no mid-cut `…`).
- Mobile: tap-to-inspect copy everywhere; finale uses `overflow-x-hidden` / `max-w-full` — Playwright asserted `scrollWidth <= innerWidth` on every mobile slide.

### PR status

- Token/OAuth: GraphQL `user.pullRequests` pagination (0 Search) → complete submitted/merged/open/closed + sample titles.
- Public: ≤2 Search calls; merged/open/closed from the sample page, labeled incomplete.

### Verification

- `npx eslint app components lib --max-warnings=0`
- `npx tsc --noEmit`
- `npm test` — 55 tests (planner anti-repetition, PR breakdown, contribution consistency)
- `npm run build` + `npm run start`
- Production Playwright: 0 console errors, 0 mobile horizontal overflows

### Artifacts

| File |
| --- |
| `/opt/cursor/artifacts/mobile-01-a-year-of-building.png` |
| `/opt/cursor/artifacts/mobile-02-12-your-previous-self.png` |
| `/opt/cursor/artifacts/mobile-03-the-week-you-went-into-overdrive.png` |
| `/opt/cursor/artifacts/mobile-04-24-new-repositories.png` |
| `/opt/cursor/artifacts/mobile-05-beyond-your-own-repos.png` |
| `/opt/cursor/artifacts/mobile-06-serial-launcher.png` |
| `/opt/cursor/artifacts/mobile-07-collectibles-unlocked.png` |
| `/opt/cursor/artifacts/mobile-finale-poster.png` |
| `/opt/cursor/artifacts/desktop-01-opening.png` |
| `/opt/cursor/artifacts/desktop-03-peak-week.png` |
| `/opt/cursor/artifacts/desktop-04-opensource.png` |
| `/opt/cursor/artifacts/desktop-05-identity.png` |
| `/opt/cursor/artifacts/desktop-07-analytics.png` |
| `/opt/cursor/artifacts/share-square.png` |
| `/opt/cursor/artifacts/share-story.png` |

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

See git history for Cycle 2 design decisions (full-bleed shell, three-question intelligence slides, generative fingerprint art, discovery-led posters).
