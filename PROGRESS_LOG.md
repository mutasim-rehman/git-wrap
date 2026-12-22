# GitWrap progress log

Runtime date for live validation: **2026-12-22** (UTC). Branch: `cursor/gitwrap-2026-wrapped-222a`. Pull request #1 was not merged.

---

## Final visual refinement (2026-12-22)

### Artwork

- Replaced 16 photorealistic WebPs with Swiss modernist risograph plates in `public/artwork/{archetypes,collectibles}/`

### Chapters

1–2 Opening / Evolution — preserved
3 Peak — week-total–boosted `SeismicRidgeline` (sqrt/power amplitude, acid peak band + marker)
4 Universe — denser isometric faces, terraces, plaza lines, auto-framed viewBox
5 OSS — immersive electric cobalt `#2457ff` constellation sibling to Evolution; larger labels
6 Identity — risograph plates + archetype accent framing (`archetypeTheme`)
7 Collectibles — Swiss hairline trading-card frames on new plates
8 Share Studio — exhibition-print Year posters (username, year, total, archetype WebP, strongest stat badge) for 1080² / 1080×1920 / 1200×630

### Checks / artifacts

- `eslint` (clean of new warnings), `tsc --noEmit`, `npm test` (**86**), `npm run build`
- `/opt/cursor/artifacts/final-refinement/` — 8 mobile + 6 desktop + 3 export PNGs
- PR #1 kept open / unmerged

---

## Composition redesign V2 (2026-12-22)

### Story chapters (8)

1. Opening → `ActivityFingerprint` topographic contour canvas + editorial vignette
2. Evolution → monumental acid-field `12×` poster; `174 → 2,094` once; matched window micro-type
3. Peak → `SeismicRidgeline` Joy-Division stacked elevations from daily contributions
4. Universe → `UniverseSkyline` isometric buildings (tap detail strip); created vs active preserved
5. OSS → `OssStarChart` antique gold constellation; submitted-49 public note preserved
6. Identity → bespoke WebP plates from `public/artwork/archetypes/`
7. Collectibles → bespoke WebP trading cards from `public/artwork/collectibles/`
8. Share Studio → exports use topo band + archetype/collectible WebPs (`crossOrigin` preload)

### Analytics

- Language horizontal bars + rounded % + singular/plural repos
- Omit empty commits/reviews KPI cards; signed-in provenance banner
- Collaboration ecosystem ranked bars (replaces tiny mobile network)
- Collapsible **Methodology & statistical weights**; fingerprint scores rounded

### Checks / artifacts

- `eslint`, `tsc --noEmit`, `npm test` (**86**), `npm run build`
- `/opt/cursor/artifacts/v2-mobile-01` … `v2-mobile-08`, analytics ×2, desktop ×4, exports ×2

---

## Final Art Direction — Pass 2 (2026-12-22)

### Share Studio (preview-first)

- Mobile + desktop: large live artwork preview is the hero; compact Artwork / Format selectors + Download / Copy / Share sit below (mobile) or beside (desktop)
- Share links prefer public `/u/[username]` paths
- Artifact labels: Year in Review · Identity Artwork · Signature Discovery · Collectible Card

### Editorial export posters

- High-DPI Canvas exporters for Square `1080×1080`, Story `1080×1920`, Landscape `1200×630` across all four artifacts
- Art language: flow-field ribbon band (Year), architectural facade (Identity), split color-block discovery, foil collectible card; print-grain overlay; hairline rules; oversized display type; no text shadows
- Footers purged of `snapshot` / `verified` jargon → `GITWRAP · 2026 · @login`
- Public shares still strip private repos via `publicShareRepos`; totals from `WrapReportSnapshot`

### Public launch polish

- `/api/og` default landing card + `/api/og/[username]` (`next/og` ImageResponse, `1200×630`)
- Root `metadata` + `/u/[username]` `generateMetadata` with full `openGraph` + `twitter` (`summary_large_image`)
- Custom `app/icon.tsx` + `app/apple-icon.tsx`
- Landing routes to `/u/…`; loading / invalid-user / rate-limit ErrorState retained; icon buttons keep `aria-label`; `prefers-reduced-motion` in globals + viz

### Checks / artifacts

- `eslint`, `tsc --noEmit`, `npm test` (**86**), `npm run build` + production start
- Playwright `scripts/launch-pass2.mjs`: **0** console errors, **0** horizontal overflow @ `390×844` + `1440×900`

| File |
| --- |
| `/opt/cursor/artifacts/launch-01-mobile-opening.png` |
| `/opt/cursor/artifacts/launch-02-mobile-evolution.png` |
| `/opt/cursor/artifacts/launch-03-mobile-peak.png` |
| `/opt/cursor/artifacts/launch-04-mobile-universe.png` |
| `/opt/cursor/artifacts/launch-05-mobile-oss.png` |
| `/opt/cursor/artifacts/launch-06-mobile-identity.png` |
| `/opt/cursor/artifacts/launch-07-mobile-collectibles.png` |
| `/opt/cursor/artifacts/launch-08-mobile-share-studio.png` |
| `/opt/cursor/artifacts/launch-09-export-year-square.png` |
| `/opt/cursor/artifacts/launch-10-export-identity-story.png` |
| `/opt/cursor/artifacts/launch-11-export-discovery-landscape.png` |
| `/opt/cursor/artifacts/launch-12-og-card.png` |

### Known limitations

- PR #1 left open / unmerged per request; no external deploy

---

## Final Art Direction — Pass 1 (2026-12-22)

### Data integrity

- **Matched YTD YoY**: `analyzeYoy` always slices both years to `yearRange` Jan 1 → `toDate` (mirrored prior via `mirrorPriorDate`, leap-day clamped). Incomplete years never compare against Dec 31 priors and never label `Jan 1–Dec 31`. Live `@mutasim-rehman`: **174 → 2,094** on `Jan 1–Dec 22, 2025 vs. Jan 1–Dec 22, 2026`.
- **PR status invariant**: public Search keeps `submitted` total_count and **omits** sampled merged/open/closed. GraphQL census remains exact when complete. Unit tests enforce the invariant.
- **Copy distinctions**: repositories created vs activity; repo language classifications (not proficiency).

### Storytelling

- Dropped thin interest/languages slide unless ≥3 gained languages or ≥3 revivals
- Purged Story jargon (`snapshot total`, `verified contributions`, tapestry/disclaimer methodology language) — methodology stays in Analytics
- Human YoY beats use exact matched calendar labels

### Art direction

- Opening → `FlowFieldCanvas` Fidenza-style contribution flow-field
- Identity → large `ArchetypeArchitecture` (not a tiny crest)
- Collectibles → foil `CollectibleCard` carousel
- Removed HandInk ovals/arrows/extruded shadows from Evolution + Peak
- Compact SVG icon nav (Story/Analytics/sound/pause/share)
- Universe tight crop viewBox; OSS shows authored total only in public mode

### Checks / artifacts

- `eslint`, `tsc --noEmit`, `npm test` (**86**), `npm run build` + production start
- `/opt/cursor/artifacts/final-p1-01-opening.png` … `final-p1-08-desktop-identity.png`

---

## Phase 4 — Final visual polish pass (2026-12-22)

### Why

Visual inspection of Phase 2/3 PNGs caught three exact bugs: Year-in-Review crest clipped on right/bottom in Share Studio & exports; Project Universe labels overflowing tiny bubbles; OSS starburst bottom satellites kissing the SVG frame.

### Fixes

1. **Year in Review crest unclipped** (`ShareCards` `EmblemSvg`, `DeveloperEmblem`, `developerEmblem.sealChrome`)
   - Positive `viewBox` + `translate(pad)` (no negative origins — safer under html-to-image)
   - Layout box includes ~10% pad so shell `overflow:hidden` cannot shave the rim
   - Outer disc radius `0.42·size`; art clip `0.36·size`; Serial Launcher cubes shrunk to stay inside the patch
   - Square / Story / Landscape crest slots sized to the padded box

2. **Universe tiny-bubble labels** (`UniverseField`)
   - Suppress inside-bubble text when `r < 34` (Feltron dots; tap reveals details)
   - Larger bubbles keep ≥8px inner horizontal pad (`radius*2 − 16`) with Syne glyph estimate `0.78`
   - Live measure @mutasim-rehman: **0 overflows**, min pad **12.2px**, **0** labels on `r < 34`

3. **OSS starburst frame margin** (`OssConstellation`)
   - ViewBox margin **72**; outer satellite orbits tightened to **152–164**
   - Bottom-half satellite labels flip above the dot; decorative rings pulled in
   - Live measure: **outside = []**, **136px** room below lowest element

### Checks

- `eslint`, `tsc --noEmit`, `npm test` — **77** tests, `npm run build` + `GITWRAP_ALLOW_FIXTURES=1 npm start`
- Playwright Phase 4 script: 0 console errors, 0 mobile/desktop horizontal overflow

### Artifacts

| File |
| --- |
| `/opt/cursor/artifacts/p4-01-desktop-universe-clean.png` |
| `/opt/cursor/artifacts/p4-02-desktop-oss-starburst-clean.png` |
| `/opt/cursor/artifacts/p4-03-desktop-share-studio-clean.png` |
| `/opt/cursor/artifacts/p4-04-export-year-square-clean.png` |
| `/opt/cursor/artifacts/p4-05-export-year-story-clean.png` |
| `/opt/cursor/artifacts/p4-06-export-achievement-square-clean.png` |

### Known limitations

- PR #1 left open / unmerged per request

---

## Phase 3 — Edge-case stress testing, discovery depth, a11y/motion, visual verification (2026-12-22)

### Why

Phase 2 locked the collectible visual language. Phase 3 proves it survives diverse profiles, synthetic extremes, reduced motion, keyboard/touch, and share safety — and fixes every glitch the harness finds.

### Edge-case matrix (Vitest `lib/testing/edgeCases.test.ts` + Playwright fixtures)

| # | Case | Fixture / live | Result |
| --- | --- | --- | --- |
| 1 | New mid-2026 user | `fixtureNewMidYearUser` / `fixture-new` | Partial-year opening; **no YoY chapter**; no `∞`/`0×` |
| 2a | Zero contributions | `fixtureZeroContributions` / `fixture-zero` | Quiet Year; slides `opening → empty → finale` |
| 2b | Near-zero (3) | `fixtureNearZeroContributions` / `fixture-quiet` | Quiet Year dignified; finite totals; no broken charts |
| 3 | 150 repos | `fixtureHighVolume150Repos` | Pack <250ms, ≥6px gap; explorer paginates (20/page) |
| 4 | Single-repo maintainer | `fixtureSingleRepoMaintainer` + live `@torvalds` | Steady Craft crest; non-empty slides; no empty OSS |
| 5 | Zero external PRs | `fixtureZeroExternalPrs` / `fixture-solo` | OSS chapter **omitted** from story |
| 6 | Extreme long names | `fixtureLongNames` / `fixture-long` | Truncation + `scrollWidth ≤ innerWidth` on Story/Analytics/exports |
| 7 | Missing profile | `fixtureMissingProfile` | null name/bio/location/company + fallback avatar OK |
| 8 | `prefers-reduced-motion` | Playwright `reducedMotion: 'reduce'` | No stuck opacity-0; Arrow/Space/sound clean |
| 9 | Private share safety | `fixturePrivateShareSafety` | `publicShareRepos` strips private; ShareCard reads safe universe; snapshot totals match |

### Fixes landed in Phase 3

- YoY requires prior>0 + finite percent; mid-year joins get partial-year copy and never invent multipliers
- Quiet Year covers totals 1–3 (not only zero); crest rim engraving `QUIET YEAR`
- Universe items carry `private`; public shares always strip them; Share Studio filters through `publicShareRepos`
- Universe explorer list up to 120 with pagination; `truncateLabel` across Analytics/Share/header
- Opt-in `GITWRAP_ALLOW_FIXTURES=1` + `fixture-*` API usernames for Playwright mocks

### Checks

- `eslint`, `tsc --noEmit`, `npm test` — **77** tests, `npm run build` + `GITWRAP_ALLOW_FIXTURES=1 npm start`
- Playwright: 0 console errors, 0 mobile/desktop horizontal overflow on fixtures + live `@torvalds`

### Artifacts

| File |
| --- |
| `/opt/cursor/artifacts/p2-02-desktop-universe-packed.png` |
| `/opt/cursor/artifacts/p2-03-desktop-oss-starburst.png` |
| `/opt/cursor/artifacts/p2-04-desktop-identity-curved-patch.png` |
| `/opt/cursor/artifacts/p2-05-desktop-share-studio.png` |
| `/opt/cursor/artifacts/p2-06-desktop-analytics-dashboard.png` |
| `/opt/cursor/artifacts/p2-08-mobile-identity-curved-patch.png` |
| `/opt/cursor/artifacts/p2-09-mobile-share-studio.png` |
| `/opt/cursor/artifacts/p2-10-export-year-square.png` |
| `/opt/cursor/artifacts/p2-11-export-identity-story.png` |
| `/opt/cursor/artifacts/p2-12-export-discovery-landscape.png` |
| `/opt/cursor/artifacts/p3-01-desktop-edge-long-names.png` |
| `/opt/cursor/artifacts/p3-02-mobile-edge-quiet-year.png` |
| `/opt/cursor/artifacts/p3-03-desktop-torvalds-or-sindresorhus.png` |
| `/opt/cursor/artifacts/p3-04-export-long-names-square.png` |

### Known limitations

- Fixture API is opt-in via env (never on by default in production hosts)
- Live Quiet Year profiles are rare — Playwright uses `fixture-quiet` for that visual
- PR #1 left open / unmerged per request

---

## Phase 2 — Visual flaw fixes, Multi-Artifact Share Studio, Analytics dashboard (2026-12-22)

### Why

Phase 1 screenshots exposed four concrete visual flaws (overlapping universe bubbles, horizontal crest rim text, sparse OSS cross, soft opening tapestry). Share Studio still read as a single poster dump, and Analytics needed provenance + repo exploration to become a true developer-intelligence surface.

### Part A — Exact visual fixes

1. **Universe circle pack** (`lib/visual/circlePack.ts` + `UniverseField`) — largest-first placement, ring candidates, shrink-to-fit, iterative relaxation; `circlesOverlap` asserts ≥6px gap. Lifecycle fills: Launched `#FF4D2A`, Maintained `#2563EB`, Revived `#C8F500`, Quiet `#262626`. Labels only when `r ≥ 28`; tap spotlight for any bubble. Live measure on @mutasim-rehman: **0 overlaps** (all launched → vermilion field is correct data coloring).
2. **Crest rim engraving** (`developerEmblem` textPath) — `GITWRAP · {ARCHETYPE}` curves along the dark inner track between stitch border and artwork (bottom arc, upright). Identity mobile spacing tightened so 4 habit tags clear `390×844`.
3. **OSS two-tier starburst** (`OssConstellation`) — center developer → ecosystem hubs with padding → outer satellites (PyTorch, pandas, SciPy, DuckDB, Apache arrow, NVIDIA physicsnemo, Polars, xla, …) with non-overlapping labels.
4. **Opening tapestry** (`DataTapestry`) — denser packed circles, obsidian/deep-olive intensity ramp on Acid Lime so the 365-day field reads as data artwork behind the extruded headline.

### Part B — Multi-Artifact Share Studio

Finale is a Share Studio reading `WrapReportSnapshot` only:
- Artwork: Year in Review / Identity Crest / Peak Discovery / Achievement Patch
- Formats with **independent layouts** (not stretched): Square `1080²`, Story `1080×1920`, Landscape `1200×630`
- Discovery landscape uses a vivid split color-block (vermilion or acid hero panel + ink detail panel)
- `lib/share/shareParity.test.ts` locks snapshot totals into share exports

### Part C — Analytics dashboard

`?mode=analytics` / Analytics tab:
- Provenance badges: **OBSERVED** / **DERIVED** / **INTERPRETATION**
- Interactive Repository Explorer — lifecycle pills + Recent/Stars/Age sort, descriptions, languages, dates
- Weekly Landscape inspector, PR status breakdown, language bytes, methodology & fingerprint definitions retained

### Checks

- `npx eslint app components lib --max-warnings=0`
- `npx tsc --noEmit`
- `npm test` — **67** tests (incl. `circlePack.test.ts`, `shareParity.test.ts`)
- `npm run build` + `npm run start`
- Playwright: 0 console errors, 0 mobile horizontal overflow

### Artifacts (12)

| File |
| --- |
| `/opt/cursor/artifacts/p2-01-desktop-opening-bold.png` |
| `/opt/cursor/artifacts/p2-02-desktop-universe-packed.png` |
| `/opt/cursor/artifacts/p2-03-desktop-oss-starburst.png` |
| `/opt/cursor/artifacts/p2-04-desktop-identity-curved-patch.png` |
| `/opt/cursor/artifacts/p2-05-desktop-share-studio.png` |
| `/opt/cursor/artifacts/p2-06-desktop-analytics-dashboard.png` |
| `/opt/cursor/artifacts/p2-07-mobile-universe-packed.png` |
| `/opt/cursor/artifacts/p2-08-mobile-identity-curved-patch.png` |
| `/opt/cursor/artifacts/p2-09-mobile-share-studio.png` |
| `/opt/cursor/artifacts/p2-10-export-year-square.png` |
| `/opt/cursor/artifacts/p2-11-export-identity-story.png` |
| `/opt/cursor/artifacts/p2-12-export-discovery-landscape.png` |

### Known limitations

- Serial Launcher profiles with many 2026 launches can still look mono-vermilion — lifecycle colors appear when Maintained/Revived/Quiet repos are in the pack
- Public-mode PR status sampling remains incomplete (documented on OSS slide)
- PR #1 left open / unmerged per request

---

## Phase 1 — Visual craftsmanship, data-as-artwork, heraldic identities (2026-12-22)

### Why

Cycle 4 still read as a well-designed report: heading + big number + rectangular cards, and the developer identity was tangled orbital/spirograph lines. Phase 1 reinvents the visual language so each major chapter has a distinct composition and data itself becomes artwork.

### Architectural decisions

1. **`WrapReportSnapshot` (`lib/wrap/snapshot.ts`)** — immutable provenance object covering UTC window bounds, prior-year mirror dates, authenticated/private flags, verified contribution total (= day-series sum), and PR status consistency checks. Story / Analytics / Poster continue to read `wrapContributionTotal` / `narrative.verifiedTotal`; unit tests assert they never diverge. `publicShareRepos` strips private repo names from share payloads.
2. **Heraldic crest system (`lib/visual/developerEmblem.ts`)** — deleted orbital lines. Seven fundamentally different crest architectures personalized by live metrics (new repos, languages, active weeks, peak intensity, external orgs, language shares):
   - `serial-launcher` — isometric modular cube stack
   - `steady-craft` — watchmaker topographic strata
   - `burst-sprinter` — kinetic chevron lightning ridges
   - `open-source-bridge` — interlocking truss / knot
   - `flagship-focuser` — concentric geological monolith
   - `wide-palette` — Bauhaus chromatic prism from language shares
   - `quiet-year` — compass-star ink seal
3. **Data-as-artwork components**
   - Opening: Canvas2D kinetic Feltron tapestry (`DataTapestry`) with typography cutting through
   - Evolution: extruded kinetic type + Nike-style hand-ink circle/arrow (`HandInk`)
   - Peak week: seismic stacked-bubble terrain (`SeismicBurst`) with driving-repo callouts
   - Universe: deterministic packed-circle field + tap-to-inspect drawer (`UniverseField`) — no repo grid
   - OSS: radial ecosystem constellation with PR status chips (`OssConstellation`)
4. **Collectible achievement patches** — embroidered circular/hexagonal seals with stitch rings (`AchievementMedal`)
5. **Web Audio sound** — `SOUND OFF / ON` (muted by default); pure synthesis, no audio files (`lib/audio/wrapSound.ts`)

### Live verification (@mutasim-rehman public mode)

- Verified total: **2094** (= daySum = narrative.verifiedTotal)
- Archetype: **Serial Launcher** isometric crest
- @torvalds identity: **Steady Craft** topographic medallion (fundamentally different geometry)
- Production Playwright: 0 console errors, 0 mobile horizontal overflow

### Checks

- `npx eslint app components lib --max-warnings=0`
- `npx tsc --noEmit`
- `npm test` — 63 tests
- `npm run build` + `npm run start`

### Best artifacts (12)

| File |
| --- |
| `/opt/cursor/artifacts/p1-01-desktop-opening-tapestry.png` |
| `/opt/cursor/artifacts/p1-02-desktop-evolution-extruded.png` |
| `/opt/cursor/artifacts/p1-03-desktop-peak-seismic.png` |
| `/opt/cursor/artifacts/p1-04-desktop-universe-bubbles.png` |
| `/opt/cursor/artifacts/p1-05-desktop-oss-constellation.png` |
| `/opt/cursor/artifacts/p1-06-desktop-identity-serial-launcher.png` |
| `/opt/cursor/artifacts/p1-07-desktop-achievements-patches.png` |
| `/opt/cursor/artifacts/p1-08-desktop-torvalds-steady-craft.png` |
| `/opt/cursor/artifacts/p1-09-mobile-opening-tapestry.png` |
| `/opt/cursor/artifacts/p1-10-mobile-peak-seismic.png` |
| `/opt/cursor/artifacts/p1-11-mobile-identity-serial-launcher.png` |
| `/opt/cursor/artifacts/p1-12-mobile-torvalds-steady-craft.png` |

### Known limitations / next opportunities

- Public mode PR merged/open/closed remain sample-page incomplete (documented on slide)
- Universe packing favors launched repos for serial launchers — quieter statuses appear when present
- Share posters still use crest artwork but compositions can go further toward collectible poster art in Phase 2
- Sound is subtle transition chimes only — room for contribution-rhythm grooves later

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
