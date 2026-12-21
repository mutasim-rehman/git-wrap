# GitWrap

GitWrap turns any GitHub username into a full-screen **2026 Wrapped** story: contributions, streaks, languages, shipped repositories, collaboration, a deterministic developer archetype, earned achievements, and share-ready PNG cards.

No sign-in is required for public data. Optional GitHub OAuth can include private contribution counts for the signed-in user.

## Product

- Enter a username on the landing page and unwrap 2026, 2025, or 2024.
- The story player is a **full-bleed editorial composition** on desktop and an edge-to-edge vertical story on mobile. Tap left/right, swipe, arrow keys, Space to pause, Prev/Next, jump-to-summary, and replay.
- Every intelligence slide answers three questions: **what we discovered** (oversized hero metric), **why it matters** against that developer's own baseline, and **what evidence supports it** (interactive viz + expandable calculation drawer).
- Slides skip themselves when a profile has no verified data for that chapter. Empty years get a dedicated quiet-year wrap instead of blank charts.
- Archetypes get distinct layout geometry, accent colors, and procedural fingerprint motifs so two developers do not share one template.
- The finale downloads a **discovery-led poster** (hero insight + generative fingerprint art + verified metrics):
  - **1080×1080** square for Instagram / X
  - **1080×1920** story for Instagram Stories
  - **1200×630** landscape for LinkedIn / X
- Copy-link and the Web Share API are included.

Every number on screen is computed from GitHub. GitWrap does not invent missing metrics.

## Developer Intelligence Engine

The analytical modules live in `lib/intelligence/`. Each reported insight carries `method`, `sampleSize`, `dataCoverage`, `confidence`, `observation`, and `interpretation`, plus a story contract for the next visual pass: `discovery`, `whyItMatters`, `evidence` (numbers, test, sample, coverage, method), `heroMetric`, and `archetypeTheme`. Claims below their sample gates are omitted.

- **Rhythm.** Monday-start weekly totals, including zero weeks. Gini coefficient and coefficient of variation describe concentration. The six busiest weeks give the peak-week share. A week or day is an outlier only when its modified Z-score, using the median absolute deviation, is above 3.5. A comeback requires at least 14 quiet days followed by a rebound week of at least 8 contributions and at least the median active week. Weekdays and months are compared with the rest of this developer's days (Mann–Whitney). A personal deviation is reported only when the lift versus their own daily mean is at least 40% and p ≤ 0.05. Pattern labels need at least 12 weeks, 6 active weeks, and 40 contributions.
- **Evolution.** Quarterly contribution totals, repositories launched, and languages on those launches. A pace shift needs at least 6 weeks on each side, a weekly-mean change of at least 40% (or a rise out of a near-zero mean), a Mann–Whitney rank-biserial effect of at least 0.35, a two-sided Mann–Whitney p-value ≤ 0.05, and a conditional permutation p-value ≤ 0.05 (499 shuffles of that split). The reported percent is `(after − before) / before`. Momentum compares daily rates and totals, and only when each half has at least 60 observed days, 20 contributions, and 4 active weeks.
- **Project DNA.** Original repositories only. Language breadth uses Shannon entropy, normalized by the number of languages. Work concentration uses commit counts when GraphQL provides them. Stars are current counts, not stars earned in the selected year, and they are not used as a substitute for commit share. Lifespan is a Kaplan–Meier median: a repository is abandoned only after 180 days of age and 180 days since the last push. Anything younger is right-censored and is never called short-lived. Short-lived also requires at least 90 days of observation. A revival requires a previous push timestamp at least 180 days before a push this year. Commitment is the share of this year's launches, observable for at least 30 days, that stayed active at least 30 days. Context switching is `exp(H)` of commit weights.
- **Collaboration.** External repositories are kept only when the owner and author are not bots. Bot matching covers `[bot]` suffixes and logins such as `dependabot`, `renovate`, and `github-actions`. The constellation is drawn only when at least 3 external repositories remain. With a token, those repositories come from GraphQL contribution-by-repository groups. Without a token, they come from one Search request.
- **Year over year.** The current year is compared with the same month-and-day window of the prior year when daily counts cover that cutoff. If the prior calendar ends too early, the report says the totals are full-year and not a matched window, and that comparison is not promoted to a story insight. Language shift uses original repositories created inside the same window.
- **Fingerprint.** Eight axes from 0 to 100: Cadence, Intensity, Breadth, Collaboration, Longevity, Exploration, Focus, and Momentum. Formulas are in `FINGERPRINT_GUIDE`. Intensity is a log scale of the median active-day count against a fixed reference of 20, not a percentile. Focus is the largest repository's share of commit counts, or the midpoint when those counts are missing. Longevity is the age of the oldest repository pushed this year, not the streak. The archetype is chosen from this vector and the rhythm and project labels.
- **Selection.** Candidate insights are scored on novelty, personal relevance, statistical strength, data coverage, uniqueness, and storytelling potential. Overlapping dimensions are collapsed. Under 40 contributions the story stays short. A quiet year stays on the empty-year path. A comeback or a quiet-month deviation is not promoted when the year is already a burst (top six weeks hold at least half the contributions).

- **Hidden achievements.** Phoenix Comeback (comeback gate above, at least 40 contributions); Outlier Week (weekly modified Z above 3.5); Time Traveler (a repository at least two years old at the start of the year, pushed during it); Weekend Architect (over 40% weekend share, at least 40 contributions); Polyglot Shift (at least 2 primary languages new versus older repositories); Open-Source Bridge (at least 3 external repositories).

### Formulas

- Modified Z = `0.6745 × (x − median) / MAD`; undefined when MAD is 0.
- CV = `standard deviation / mean` of weekly counts. Gini = `2 Σ i·xᵢ / (n Σ x) − (n + 1) / n` over ascending weekly counts.
- Normalized entropy = `−Σ pᵢ ln pᵢ / ln k`. Herfindahl = `Σ pᵢ²`.
- Fingerprint axes, each clamped to 0–100 and rounded:
  - Cadence = `100 × active weeks / weeks`
  - Intensity = `100 × log2(median active day + 1) / log2(21)`
  - Breadth = `100 × normalized language entropy` (0 when there is one language)
  - Collaboration = `50·min(1, external repos / 8) + 25·min(1, PRs / 40) + 25·min(1, reviews / 20)`
  - Longevity = `100 × min(1, oldest pushed repo age / 6)`
  - Exploration = `70·min(1, new repos / 6) + 30·min(1, new languages / 3)`
  - Focus = `100 × largest commit share`, or 50 when commit weights are missing
  - Momentum = `50 + 25·log2(H2 daily rate / H1 daily rate)`; 50 when the momentum gate is not met
- Rank-biserial effect = `2 × U_after / (n_before × n_after) − 1`
- Effective repositories = `exp(Shannon entropy of commit shares)`
- Insight score = `0.22 novelty + 0.18 relevance + 0.22 strength + 0.14 coverage + 0.12 uniqueness + 0.12 storytelling`. Strength follows confidence; novelty, relevance, uniqueness, and storytelling are fixed editorial weights per insight type, not measurements.

### Statistical integrity

- No global percentiles or rankings against other developers. Axis reference values above are fixed design constants.
- The fingerprint has no minimum sample gate, so read it cautiously for quiet years.
- Change-points report an observed difference in averages, never a cause.
- Bot repository owners and authors are filtered from collaboration data.
- Current star totals are labeled as current, not as stars earned in the year.

"How this was calculated" on an insight slide shows the method, sample size, coverage, confidence, and — when present — before/after means, p-value, and effect size.

### Visual storytelling

- **Contribution Landscape** — animated weekly ribbon with before/after regime bands and week scrub when a gated pace shift exists.
- **Generative fingerprint** — deterministic geometric emblem from the eight axes and archetype motif, with human-readable trait bars (never cryptic abbreviations).
- **Project DNA timeline** — labeled lifespan bands for launches, maintained repos, and verified revivals; nascent launches stay right-censored.
- **Collaboration network** — labeled owners and repositories with weighted edges when ≥ 3 external repos remain after bot filtering.
- **Share posters** lead with the top discovery and the fingerprint emblem rather than a generic stat grid.

GitHub contribution counts are not hours worked, productivity, intelligence, or code quality.

## Architecture

- **Next.js App Router + TypeScript + Tailwind CSS**
- Server-only GitHub access in `app/api/wrap` and `lib/github/*`
- Client story UI in `components/story/*`
- Optional OAuth routes in `app/api/auth/*`

```
Browser  →  /wrap/:username?year=2026
                ↓
         GET /api/wrap
                ↓
     GitHub GraphQL + one profile request
     or public REST + at most two Search calls + contribution calendar
                ↓
         Wrap JSON  →  story slides + PNG export
```

## GitHub API and rate-limit strategy

GitWrap uses two data modes.

### Authenticated mode

When `GITHUB_TOKEN` is set, or when the signed-in user wraps **their own** username, the server uses:

- One GraphQL `contributionsCollection` query for the daily calendar, commits, pull requests, issues, reviews, commit weights, and external repositories (pull request and review contributions by repository)
- Repository pages on that same query
- One extra GraphQL query for the prior-year calendar
- No Search API calls

Private contribution counts are included only when the viewer is signed in and wrapping their own login. The OAuth scope is `read:user`.

### Zero-config public mode

If no token is configured, GitWrap still works:

- `GET /users/:username` for the profile
- `GET /users/:username/repos` for public repositories
- At most two GitHub Search requests: pull-request total, then external pull requests. Issue, review, and merged counts are omitted. A failed Search call is skipped and does not fail the wrap.
- GitHub’s public contribution calendar HTML (`/users/:username/contributions?from=&to=`) for daily counts and streaks

Public mode does **not** invent commit totals. Commit counts appear only when GraphQL is available.

### Caching and limits

- Bounded in-memory LRU (400 entries) with a 15-minute fresh TTL and a 60-minute stale-while-revalidate window, keyed by username, year, and data mode
- In-flight deduplication so concurrent requests for the same key share one GitHub fetch
- HTTP `Cache-Control: public, s-maxage=300, stale-while-revalidate=3600` for unsigned wraps
- Signed-in wraps are `private, no-store`
- GitHub 403/429 responses become a friendly rate-limit screen with the reset time
- Unknown users get a `not_found` body (HTTP 200, so the browser console stays clean)
- Search and repository pagination are capped so a single wrap cannot exhaust the quota

Unauthenticated GitHub REST is limited to about 60 requests/hour per IP. Set `GITHUB_TOKEN` before sharing the app widely.

## Environment variables

Copy `.env.example` to `.env.local`.

| Variable | Required | Purpose |
| --- | --- | --- |
| `GITHUB_TOKEN` | No | Raises rate limits and unlocks GraphQL contribution breakdowns |
| `GITHUB_CLIENT_ID` | OAuth only | GitHub OAuth app client ID |
| `GITHUB_CLIENT_SECRET` | OAuth only | GitHub OAuth app secret |
| `AUTH_SECRET` | OAuth only | Encrypts the HTTP-only session cookie |
| `SESSION_SECRET` | No | Alias for `AUTH_SECRET` |

OAuth is shown only when `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, and `AUTH_SECRET` (or `SESSION_SECRET`) are all set. Otherwise GitWrap stays in username-only mode with no broken sign-in button.

OAuth callback URLs:

- Local: `http://localhost:3000/api/auth/callback`
- Production: `https://YOUR_DOMAIN/api/auth/callback`

Never expose tokens or secrets to the browser. All GitHub credentials stay on the server.

## Local setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Useful scripts:

```bash
npm run dev
npm run build
npm start
npm test
npm run typecheck
npm run lint
```

## Deploy on Vercel

1. Import `mutasim-rehman/git-wrap` into Vercel.
2. Framework preset: Next.js. Build command `npm run build`. Output is handled by Vercel.
3. Add environment variables:
   - `GITHUB_TOKEN` (recommended)
   - Optional OAuth trio: `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `AUTH_SECRET`
4. If OAuth is enabled, set the GitHub OAuth app callback to `https://YOUR_DOMAIN/api/auth/callback`.
5. Deploy.

The app is designed to run with zero environment variables, using public GitHub data only.

## Known limitations

- Without a token or sign-in, GitWrap can only see public activity. Commit totals are omitted rather than guessed.
- Public contribution calendars come from GitHub’s public profile calendar. Totals can differ slightly from GraphQL because of timezone windows and private-contribution display settings.
- Authenticated wraps take review and pull-request totals from GraphQL. Public mode does not request issue, review, or merged counts.
- Repository language is the primary language of original (non-fork) repos, not a byte-level Linguist scan of every repository.
- Star totals are current stargazer counts on fetched original repositories, not stars earned only in the selected year.
- Very large accounts may have repository lists truncated; the wrap says so when that happens.
- The public calendar parser depends on GitHub’s current contribution HTML. If GitHub changes that markup, authenticated GraphQL mode remains the stable path.
- Public mode cannot see commit counts by repository, so project concentration falls back to current stars and is labeled that way.
- External collaboration is the top repositories GitHub returns on the contribution collection (at most 25), or the first 20 external pull requests from Search in public mode. It is not a full social graph.
- Year-over-year comparison is skipped when the prior calendar cannot be loaded, including when GitHub rate-limits that extra request.
- Commit-by-repository data covers at most 25 repositories, and truncated repository lists affect project, language, and new-repository figures. Revival cannot be proven from `pushedAt` alone.
- Collaborators are grouped by repository owner. Individual co-authors and reviewers are not identified.
- The evolution slide shows quarterly bars plus the gated pace-shift story when one exists. A prior-year ghost curve on the landscape is not drawn yet.
- A token wrap makes no Search requests. A public wrap makes at most two. Core REST is still about 60 requests/hour per IP without a token.
- Private contributions appear only for a signed-in user wrapping their own username. Other wraps describe public activity.
- Share PNG export needs the browser to fetch GitHub avatars into canvas; the Content-Security-Policy `connect-src` allowlist includes `avatars.githubusercontent.com` for that path.
