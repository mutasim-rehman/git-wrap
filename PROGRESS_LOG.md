# GitWrap cycle 1 progress log

Runtime date for the live validation: **2026-12-21** (UTC). The year-over-year window follows the server clock, so this run compared 1 Jan–21 Dec. On 22 Dec the same code compares through 22 Dec.

Branch: `cursor/gitwrap-2026-wrapped-222a`. The previous engine commit `085bf03` is unchanged underneath these commits. Pull request #1 was not merged.

## Audit findings

- **Partial-year comparison.** `analyzeYoy` used the full prior-year total against the current year-to-date sum. A 2026 wrap on 21 Dec was therefore compared with all of 2025. Daily prior-year counts were already fetched and then ignored.
- **Change-points.** The old detector maximized a standardized mean gap with an 8-week minimum and no effect size, p-value, or percent lift. A single extreme week could move a short window enough to look like a turning point, and the story never said “+151%”.
- **Fingerprint axes.** The eight scores were not independent measurements. Persistence mixed streak length (which tracks Cadence) with repository age. Focus used the Herfindahl index, which moves opposite language entropy when both are computed on the same weights, and fell back to star totals. The radar drew the axes as `weeks`, `days`, `langs`, `half`.
- **Repository life.** “Revived” meant “created at least two years ago and pushed this year”, which is maintenance, not a dormancy gap. A repository created in November had no protection against being treated as short-lived. Lifespan was not censored.
- **Context switching** was not measured. Star concentration was the fallback and was easy to read as activity.
- **Personal rhythm** reported the busiest weekday’s share of the year, not whether that weekday was unusual for this person.
- **Search cost.** Every wrap issued five Search requests (pull requests, merged, issues, reviews, external), including when GraphQL had already returned the totals. Unauthenticated Search is about 10 requests per minute.
- **Cache.** One process-wide `Map` with a TTL and no bound, and no deduplication of concurrent misses.
- **`pushedAt` is not authorship.** A repository’s last push can belong to someone else. Accounts with zero contributions were still labeled maintainers.

## Rejected approaches

- Using current star totals as Focus or as `exp(H)`. Stars are not this year’s work.
- Treating every old repository pushed this year as a revival. Last-push time cannot prove a 180-day gap. Live profiles therefore report zero verified revivals until a prior push timestamp exists. Adding a push-history request per repository was rejected because it would multiply API use.
- A search-wide permutation p-value as the only gate. Shuffling a series that is truly split into two levels can still find a large prefix gap, so the test is under-powered. The implemented gate is conditional on the chosen split and also requires a 40% lift and a rank-biserial effect of at least 0.35.
- Bonferroni across every candidate split as a hard stop. It would hide large, obvious shifts. The effect-size gate is the false-positive control; the method text says the permutation p-value is conditional on the split.
- Keeping five Search calls “for completeness” of merged, issue, and review counts. Those counts are null in public mode and are not invented.

## What changed

- **Year over year** sums the prior year only through the same month and day as the current cutoff. The prior-year headline total is ignored once daily counts exist. If the prior calendar ends before that cutoff, `comparison` is `full-year`, confidence is low, and the insight is not promoted.
- **Pace shifts** require 6 weeks on each side, at least a 40% change in the weekly mean (or a rise from a near-zero mean to at least 8), Mann–Whitney p ≤ 0.05, |rank-biserial| ≥ 0.35, and a 499-shuffle permutation p ≤ 0.05. The insight hero is the signed percent, for example `+151% weekly pace shift starting Mar 16`, with before/after series on the evidence object.
- **Momentum** uses daily rates so a shorter second half is not punished. Both halves need 60 observed days.
- **Fingerprint axes** are Cadence, Intensity, Breadth, Collaboration, Longevity, Exploration, Focus, and Momentum. Formulas and tooltips live in `FINGERPRINT_GUIDE`. The radar no longer uses four-letter captions; the slide lists the full names. Breadth is language evenness. Focus is the top commit share, or 50 when commit weights are missing. Longevity is repository age only. A synthetic profile can be high on both Breadth and Focus, and high Longevity does not copy Cadence.
- **Repository lifecycles** use a Kaplan–Meier median. Abandonment is an event only at 180 days of age and 180 days since the last push. November launches are right-censored. Short-lived requires 90 days of observation. Commitment excludes launches younger than 30 days. Verified revival requires `previousPushAt` at least 180 days earlier.
- **Context switching** is Shannon entropy of commit weights, `exp(H)` effective repositories, flagship share, and `1 − Herfindahl`.
- **Personal baselines** compare each weekday and each month with the rest of this developer’s days. A story is emitted only for a lift of at least 50% with p ≤ 0.05, and a quiet month inside an already bursty year is not promoted over the burst.
- **Insights** now include `discovery`, `whyItMatters`, `evidence`, `heroMetric`, and `archetypeTheme`.
- **API.** Token mode uses one GraphQL query (plus repository pages and one prior-year query) and zero Search calls. Public mode uses at most two Search calls, and a failure or a Search rate limit does not fail the wrap. Core profile and calendar rate limits still surface as rate-limit errors.
- **Concurrency.** `singleflight` shares one upstream fetch per `(username, year, mode)`. The cache is a 400-entry LRU with a 15-minute fresh TTL and a 60-minute stale window. Responses send `Server-Timing` and `stale-while-revalidate`.
- **Security and input.** Usernames stay on the existing GitHub login pattern, which rejects slashes, hosts, and null bytes. `githubFetch` refuses any URL that is not HTTPS on `api.github.com` or `github.com`. Responses set `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options`, and `Permissions-Policy`. Transient 502/503/504 responses are retried once. Search is paused when its remaining budget hits 1.
- **Accessibility.** Username field is labeled, year buttons expose `aria-pressed`, story pause exposes `aria-pressed`, evidence toggles expose `aria-expanded`, fingerprint and constellation graphics name their data, repository dots are keyboard buttons, and `:focus-visible` uses the acid outline. `prefers-reduced-motion` was already honored.
- **Removed** `DESIGN.md`. It described a redesign the app does not implement.

## Synthetic checks

Ground-truth cases in `lib/intelligence/synthetic.test.ts`:

| Pattern | Result |
| --- | --- |
| Steady 14 contributions every week | No pace shift. Archetype Steady Craft. |
| Six busy weeks spread across the year | Burst Sprinter. No pace shift. |
| Weeks at 25.4 then 63.8 | `+151%` at the week of 16 Mar 2026. Both p-values ≤ 0.05. Rank-biserial ≥ 0.35. |
| One week of 100 inside a flat year | No pace shift. |
| 30 quiet days, then a rebound, same pace on both sides | Phoenix Comeback. |
| 80 / 5 / 5 / 5 commits | Flagship Focuser. Effective repositories under 2.5. |
| January abandonment plus November and December launches | Only the January repo is short-lived. December is right-censored. |
| 12 contributions | No pace shift, no comeback, no waveform. |
| Bot pull requests plus one real repository | No constellation and no Open-Source Bridge. |
| 2026 through 21 Dec vs full 2025 | Matched window. The unused full-year total of 9999 is ignored. |
| Prior calendar ending 1 Jun | Labeled full-year, low confidence. |
| Tuesdays at 12, other days at 1 | Tuesday versus the personal baseline. |
| Zero contributions, old repos with 2026 `pushedAt` | Not a maintainer. |

Direct tests also cover Mann–Whitney, Kaplan–Meier censoring, fingerprint, archetype, achievements (via the phoenix and bot cases), collaboration, rhythm, selector, the LRU, singleflight, the URL guard, and the two-call Search cap.

## Live validation, 20 profiles

Token mode, year 2026, 21 Dec 2026. `leeerob` does not exist; `leerob` was used instead. No profile hit a rate limit. Every wrap made **0 Search calls**.

| Profile | Archetype | Hero discovery | Contributions | ms | API calls |
| --- | --- | --- | --- | --- | --- |
| mutasim-rehman | serial-launcher | +457% weekly pace shift starting Feb 23 | 2088 | 2375 | 3 |
| sindresorhus | open-source-bridge | +212% weekly pace shift starting Jun 1 | 6746 | 17230 | 8 |
| torvalds | flagship-focuser | +46% weekly pace shift starting Jul 27 | 3907 | 1184 | 3 |
| octocat | quiet-year | none | 0 | 1081 | 3 |
| gaearon | burst-sprinter | +220% weekly pace shift starting Jun 15 | 966 | 8562 | 6 |
| tj | quiet-year | none | 0 | 5807 | 5 |
| antirez | burst-sprinter | December runs +227% versus your own daily baseline | 1496 | 3175 | 4 |
| mitchellh | flagship-focuser | +93% weekly pace shift starting Aug 3 | 10356 | 5288 | 4 |
| yyx990803 | burst-sprinter | −88% weekly pace shift starting Mar 16 | 4881 | 4916 | 4 |
| kentcdodds | flagship-focuser | +119% weekly pace shift starting Jul 6 | 14105 | 20157 | 8 |
| leerob | flagship-focuser | −59% weekly pace shift starting Mar 23 | 1994 | 3627 | 3 |
| shadcn | burst-sprinter | +674% weekly pace shift starting Oct 26 | 4329 | 7806 | 5 |
| rauchg | burst-sprinter | +602% weekly pace shift starting Oct 26 | 242 | 4446 | 4 |
| ThePrimeagen | serial-launcher | +356% weekly pace shift starting May 25 | 8651 | 8269 | 5 |
| geohot | flagship-focuser | +91% weekly pace shift starting Sep 21 | 3161 | 4174 | 4 |
| karpathy | burst-sprinter | −90% weekly pace shift starting Apr 13 | 362 | 2555 | 3 |
| dhh | open-source-bridge | +139% weekly pace shift starting Sep 21 | 21716 | 3143 | 3 |
| fchollet | burst-sprinter | +1573% weekly pace shift starting May 11 | 1533 | 2436 | 3 |
| mojombo | wide-palette | −89% weekly pace shift starting Nov 2 | 348 | 2134 | 3 |
| defunkt | quiet-year | none | 0 | 3327 | 4 |

Archetypes: burst-sprinter 7, flagship-focuser 5, quiet-year 3, serial-launcher 2, open-source-bridge 2, wide-palette 1. All 17 hero lines that exist are distinct. Latency: min 1081 ms, median 4174 ms, mean 5585 ms, max 20157 ms (`kentcdodds`, eight calls, repository pagination). API calls per wrap: min 3, mean 4.25, max 8.

The hero slot is usually a pace shift when one clears the gates. That is intended: a large change in someone’s own weekly mean outranks a generic project label. Archetype still separates the same people. Very large percents, such as fchollet’s +1573%, come from a small prior mean; `whyItMatters` and `evidence.before` / `evidence.after` hold the absolute levels.

`mutasim-rehman`’s strongest gated split in this run is **+457% from the week of 23 Feb**, not a smaller later step. The selector keeps the strongest split that passes the gates.

Public mode was not part of this live run. Unit tests assert the two-call cap, a failed second call, and a Search rate limit that does not throw.

## Verification

- `./node_modules/.bin/tsc --noEmit`
- `./node_modules/.bin/eslint app components lib --max-warnings=0`
- `npm test` — 45 tests
- `npm run build` — Next.js 16.5.3 production build succeeded

## Handoff for cycle 2 (visual storytelling)

Do not enlarge the current charts. The analytical contract is in place so each slide can answer three questions:

1. **What did we discover?** `insight.discovery` and `insight.heroMetric`
2. **Why is it interesting?** `insight.whyItMatters`, written against this person’s baseline
3. **What is the evidence?** `insight.evidence` (`before`, `after`, `beforeSeries`, `afterSeries`, `pValue`, `effectSize`, `sampleSize`, `dataCoverage`, `method`)

Use `wrap.archetype.id` for the visual system (Steady Craft, Burst Sprinter, Flagship Focuser, and the others should not share one layout). Use the top insight as the hero number inside that layout. A flagship maintainer whose top insight is a pace shift still needs a flagship composition, with the pace shift as the headline statistic.

Show the absolute before/after means next to a percent. `+1573%` without “from 0.4 to 6.7 a week” is not evidence.

Fingerprint axes and tooltips are `FINGERPRINT_GUIDE`. Do not return to `weeks` / `langs` / `half`.

Revival counts on live profiles are zero until a prior push timestamp is available without a per-repository API fan-out. Do not draw a revival constellation from `pushedAt` alone.

The evolution and waveform views are still small charts in a phone-width frame on desktop. Cycle 2 owns full-screen compositions, generative art driven by the series already on the insight, and the poster whose layout follows the winning discovery rather than a conventional GitHub stat row.
