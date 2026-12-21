# GitWrap

GitWrap turns any GitHub username into a full-screen **2026 Wrapped** story: contributions, streaks, languages, shipped repositories, collaboration, a deterministic developer archetype, earned achievements, and share-ready PNG cards.

No sign-in is required for public data. Optional GitHub OAuth can include private contribution counts for the signed-in user.

## Product

- Enter a username on the landing page and unwrap 2026, 2025, or 2024.
- The story player supports tap left/right, swipe, arrow keys, Space to pause, jump-to-summary, and replay.
- Slides skip themselves when a profile has no verified data for that chapter. Empty years get a dedicated quiet-year wrap instead of blank charts.
- The finale can download:
  - **1080×1080** square for Instagram / X
  - **1080×1920** story for Instagram Stories
  - **1200×630** landscape for LinkedIn / X
- Copy-link and the Web Share API are included.

Every number on screen is computed from GitHub. GitWrap does not invent missing metrics.

## Developer Intelligence Engine

The analytical modules live in `lib/intelligence/`. Each reported insight carries `method`, `sampleSize`, `dataCoverage`, `confidence`, `observation`, and `interpretation`. Claims below their sample gates are omitted.

- **Rhythm.** Monday-start weekly totals, including zero weeks. Gini coefficient and coefficient of variation describe concentration. The six busiest weeks give the peak-week share. A week or day is an outlier only when its modified Z-score, using the median absolute deviation, is above 3.5. A comeback requires at least 14 quiet days followed by a rebound week of at least 8 contributions and at least the median active week. Pattern labels need at least 12 weeks, 6 active weeks, and 40 contributions.
- **Evolution.** Quarterly contribution totals, repositories launched, and languages on those launches. The change-point is the week split with the largest standardized mean shift, with at least 8 weeks on each side, a score of at least 3, and a relative change of at least 40%. The story reports the two averages only. Momentum is second-half contributions divided by first-half contributions, and only when each half has at least 20 contributions and 4 active weeks.
- **Project DNA.** Original repositories only. Language diversity uses Shannon entropy, normalized by the number of languages. Concentration uses the Herfindahl index of commit counts by repository when GraphQL provides them; otherwise it uses current star totals and says so. Stars are current counts, not stars earned in the selected year. A revived repository was created at least two years earlier and pushed during the selected year.
- **Collaboration.** External pull-request repositories are kept only when the owner and author are not bots. Bot matching covers `[bot]` suffixes and logins such as `dependabot`, `renovate`, and `github-actions`. The constellation is drawn only when at least 3 external repositories remain.
- **Year over year.** For 2025 and 2026, the prior calendar is loaded with one extra GraphQL query or one public calendar request. If that request fails, the comparison is omitted. Language shift compares primary languages of original repositories created in each year, and only when each year has at least two such languages.
- **Fingerprint.** Eight axes from 0 to 100: consistency, intensity, diversity, collaboration, persistence, exploration, focus, and momentum. Intensity is a log scale of the median active-day count against a fixed reference of 20, not a percentile. The archetype is chosen from this vector and the rhythm and project labels, and the slide shows the observed evidence.
- **Selection.** Candidate insights are scored on novelty, personal relevance, statistical strength, data coverage, uniqueness, and storytelling potential. Overlapping dimensions are collapsed. Under 40 contributions the story stays short. A quiet year stays on the empty-year path.

- **Hidden achievements.** Phoenix Comeback (comeback gate above, at least 40 contributions); Outlier Week (weekly modified Z above 3.5); Time Traveler (a repository at least two years old at the start of the year, pushed during it); Weekend Architect (over 40% weekend share, at least 40 contributions); Polyglot Shift (at least 2 primary languages new versus older repositories); Open-Source Bridge (at least 3 external repositories).

### Formulas

- Modified Z = `0.6745 × (x − median) / MAD`; undefined when MAD is 0.
- CV = `standard deviation / mean` of weekly counts. Gini = `2 Σ i·xᵢ / (n Σ x) − (n + 1) / n` over ascending weekly counts.
- Normalized entropy = `−Σ pᵢ ln pᵢ / ln k`. Herfindahl = `Σ pᵢ²`.
- Fingerprint axes, each clamped to 0–100 and rounded:
  - consistency = `100 × active weeks / weeks`
  - intensity = `100 × log2(median active day + 1) / log2(21)`
  - diversity = `100 × normalized language entropy` (raw entropy, so 0, when there is one language)
  - collaboration = `50·min(1, external repos / 8) + 25·min(1, PRs / 40) + 25·min(1, reviews / 20)`
  - persistence = `70·min(1, longest streak / 60) + 30·min(1, oldest pushed repo age / 6)`
  - exploration = `60·min(1, new repos / 6) + 40·min(1, new languages / 3)`
  - focus = `100 × Herfindahl`
  - momentum = `50 + 25·log2(H2 / H1)`; 50 when the momentum gate is not met
- Insight score = `0.22 novelty + 0.18 relevance + 0.22 strength + 0.14 coverage + 0.12 uniqueness + 0.12 storytelling`. Strength follows confidence; novelty, relevance, uniqueness, and storytelling are fixed editorial weights per insight type, not measurements.

### Statistical integrity

- No global percentiles or rankings against other developers. Axis reference values above are fixed design constants.
- The fingerprint has no minimum sample gate, so read it cautiously for quiet years.
- Change-points report an observed difference in averages, never a cause.
- Bot repository owners and authors are filtered from collaboration data.
- Current star totals are labeled as current, not as stars earned in the year.

"How this was calculated" on an insight slide shows the method, sample size, coverage, and confidence.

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
     GitHub GraphQL + REST + Search
     or public REST + Search + contribution calendar
                ↓
         Wrap JSON  →  story slides + PNG export
```

## GitHub API and rate-limit strategy

GitWrap uses two data modes.

### Authenticated mode

When `GITHUB_TOKEN` is set, or when the signed-in user wraps **their own** username, the server uses:

- GraphQL `contributionsCollection` for the daily calendar, total contributions, commits, pull requests, issues, and reviews
- GraphQL/REST repository lists for languages, stars, and repos created in the selected year
- Search API for merged PRs, external PRs, and review counts that GraphQL does not fully cover

Private contribution counts are included only when the viewer is signed in and wrapping their own login. The OAuth scope is `read:user`.

### Zero-config public mode

If no token is configured, GitWrap still works:

- `GET /users/:username` for the profile
- `GET /users/:username/repos` for public repositories
- GitHub Search API for PRs, merged PRs, issues, reviews, and external PRs
- GitHub’s public contribution calendar HTML (`/users/:username/contributions?from=&to=`) for daily counts and streaks

Public mode does **not** invent commit totals. Commit counts appear only when GraphQL is available.

### Caching and limits

- In-memory TTL cache (15 minutes) keyed by username, year, and data mode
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
- Search API review counts (`reviewed-by`) can differ from GraphQL `totalPullRequestReviewContributions`. Authenticated wraps prefer GraphQL for the headline review metric.
- Repository language is the primary language of original (non-fork) repos, not a byte-level Linguist scan of every repository.
- Star totals are current stargazer counts on fetched original repositories, not stars earned only in the selected year.
- Very large accounts may have repository lists truncated; the wrap says so when that happens.
- The public calendar parser depends on GitHub’s current contribution HTML. If GitHub changes that markup, authenticated GraphQL mode remains the stable path.
- Public mode cannot see commit counts by repository, so project concentration falls back to current stars and is labeled that way.
- External collaboration is limited to the pull requests returned by Search. It is not a full list of every repository a person touched.
- Year-over-year comparison is skipped when the prior calendar cannot be loaded, including when GitHub rate-limits that extra request.
- Only the first 40 external pull requests from Search are examined, commit-by-repository data covers at most 25 repositories, and truncated repository lists affect project, language, and new-repository figures.
- Collaborators are grouped by repository owner. Individual co-authors and reviewers are not identified.
- The evolution view shows quarterly bars. It does not yet draw a prior-year ghost curve or an inflection marker.
- Each wrap makes five Search requests, so rate limits are reached quickly, especially without a token.
- Private contributions appear only for a signed-in user wrapping their own username. Other wraps describe public activity.
