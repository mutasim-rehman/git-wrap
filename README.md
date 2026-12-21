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
