import type { Achievement, LanguageShare, RepoSummary, SlideId, WrapData } from "@/lib/types";
import type { IntelligenceReport } from "@/lib/intelligence/types";
import { formatMatchedWindowLabel } from "@/lib/intelligence/yoy";
import { wrapContributionTotal } from "@/lib/wrap/totals";
import { groupEcosystems, recognizableName } from "./ecosystems";
import { buildPeakWeekStory } from "./peakWeek";
import type {
  HeadlineKey,
  InterestStory,
  NarrativeChapter,
  NarrativePlan,
  PosterHighlight,
  ProjectUniverseItem,
} from "./types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function shortDate(iso: string): string {
  const month = Number(iso.slice(5, 7));
  const day = Number(iso.slice(8, 10));
  if (!month || !day) return iso.slice(0, 10);
  return `${MONTHS[month - 1]} ${day}`;
}

function signedPercent(value: number | null | undefined): string | null {
  if (value == null || !Number.isFinite(value)) return null;
  const rounded = Math.round(value);
  return `${rounded > 0 ? "+" : ""}${rounded}%`;
}

function formatRatio(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "—";
  if (value >= 10) return `${Math.round(value)}×`;
  if (value >= 1) return `${value.toFixed(1).replace(/\.0$/, "")}×`;
  return `${value.toFixed(2)}×`;
}

export type PlanNarrativeInput = {
  year: number;
  login: string;
  tenureLabel: string;
  /** ISO created_at — used to suppress fake YoY and write partial-year copy. */
  accountCreatedAt?: string;
  emptyYear: boolean;
  contributions: WrapData["contributions"];
  shipped: WrapData["shipped"];
  languages: LanguageShare[];
  repos: RepoSummary[];
  achievements: Achievement[];
  collaboration: WrapData["collaboration"];
  intelligence: IntelligenceReport;
  archetype: WrapData["archetype"];
};

/**
 * Deduplicated chapter sequence. A primary insight (e.g. pace-shift +446%)
 * may headline at most ONE chapter. Other chapters must claim distinct keys.
 */
export function planNarrative(input: PlanNarrativeInput): NarrativePlan {
  const verifiedTotal = wrapContributionTotal({ contributions: input.contributions });
  const claimed = new Set<HeadlineKey>();
  const claim = (key: HeadlineKey): boolean => {
    if (claimed.has(key)) return false;
    claimed.add(key);
    return true;
  };

  if (input.emptyYear) {
    claim("opening");
    return {
      chapters: [
        {
          id: "opening",
          headline: `A quiet ${input.year}.`,
          support: `@${input.login} — still here, still building.`,
          surface: "acid",
          headlineKey: "opening",
          beats: [],
        },
        {
          id: "empty",
          headline: "No verified public contributions this year.",
          support: "GitWrap only shows what GitHub exposes — nothing invented.",
          surface: "ink",
          headlineKey: "opening",
          beats: [],
        },
      ],
      slides: ["opening", "empty", "finale"],
      claimedHeadlines: [...claimed],
      peakWeek: null,
      universe: [],
      openSource: null,
      interest: null,
      identityNarrative: input.archetype.rationale,
      posterHighlights: [],
      verifiedTotal,
    };
  }

  const intel = input.intelligence;
  const peakWeek = buildPeakWeekStory(
    intel.rhythm.weeks,
    intel.rhythm.peakWeekMultiple,
    input.repos,
  );
  const universe = buildUniverse(input.repos, input.year, intel);
  const openSource = buildOpenSource(input);
  const interest = buildInterest(input, intel);
  const joinedThisYear = Boolean(
    input.accountCreatedAt?.startsWith(String(input.year)),
  );
  const quietish =
    input.archetype.id === "quiet-year" ||
    (verifiedTotal != null && verifiedTotal > 0 && verifiedTotal <= 3);

  const chapters: NarrativeChapter[] = [];

  // 01 Opening — always (partial-year copy for mid-year joins)
  claim("opening");
  chapters.push({
    id: "opening",
    headline: joinedThisYear
      ? `A ${input.year} beginning.`
      : quietish
        ? `A quiet ${input.year}.`
        : "A year of building.",
    support: joinedThisYear
      ? `@${input.login} joined GitHub in ${input.year} — a partial-year beginning.`
      : `@${input.login} · ${input.year}`,
    hero:
      verifiedTotal != null
        ? { value: verifiedTotal.toLocaleString("en-US"), unit: "contributions" }
        : undefined,
    surface: "acid",
    headlineKey: "opening",
    beats: [input.archetype.title, input.tenureLabel].filter(Boolean),
  });

  // 02 Evolution — YoY preferred; never invent a multiplier when prior=0 or account is new
  const yoy = intel.yoy.deltas.find((item) => item.metric === "Contributions");
  const yoyRatio =
    yoy && yoy.previous > 0 ? yoy.current / yoy.previous : null;
  const yoyStrong =
    !joinedThisYear &&
    intel.yoy.available &&
    intel.yoy.comparison === "aligned-window" &&
    yoy != null &&
    yoy.previous > 0 &&
    yoy.percent != null &&
    Number.isFinite(yoyRatio) &&
    Math.abs(yoy.delta) >= 10 &&
    Math.abs(yoy.percent) >= 25;
  const pace = intel.evolution.changePoint;
  const paceStrong =
    !quietish &&
    pace &&
    pace.percentLift != null &&
    Number.isFinite(pace.percentLift) &&
    Math.abs(pace.percentLift) >= 80 &&
    pace.permutationP <= 0.05;

  if (yoyStrong && yoy && claim("yoy-growth")) {
    const ratio = yoyRatio;
    const signed = signedPercent(yoy.percent);
    const ratioLabel = ratio != null && ratio >= 1.5 ? formatRatio(ratio) : null;
    const window = intel.yoy.window;
    const matched =
      window != null
        ? formatMatchedWindowLabel(
            window.currentFrom,
            window.currentTo,
            input.year,
            window.previousFrom,
            window.previousTo,
            intel.yoy.previousYear,
          )
        : null;
    chapters.push({
      id: "evolution",
      headline: ratioLabel ? `${ratioLabel} your previous self.` : "Compared with your previous self.",
      support: signed
        ? `${signed} on the same calendar dates (${yoy.previous.toLocaleString("en-US")} → ${yoy.current.toLocaleString("en-US")}).`
        : `Contributions moved by ${yoy.delta} on the same calendar dates.`,
      hero: {
        value: ratioLabel ?? signed ?? String(yoy.delta),
        unit: ratioLabel ? "year-over-year" : "vs same dates last year",
      },
      surface: "ink-acid",
      headlineKey: "yoy-growth",
      beats: [matched ? matched : ""].filter(Boolean),
    });
  } else if (paceStrong && pace && claim("pace-shift")) {
    const signed = signedPercent(pace.percentLift);
    chapters.push({
      id: "evolution",
      headline: signed ? `${signed} weekly pace.` : "Your weekly pace shifted.",
      support: `From ${pace.beforeMean}/week to ${pace.afterMean}/week starting ${shortDate(pace.date)}.`,
      hero: { value: signed ?? String(pace.afterMean), unit: "weekly pace shift" },
      surface: "ink-acid",
      headlineKey: "pace-shift",
      beats: [
        `Before ${shortDate(pace.date)}: ${pace.beforeMean} per week`,
        `After: ${pace.afterMean} per week`,
      ],
    });
  }

  // 03 Peak week
  if (peakWeek && peakWeek.count >= 20 && claim("peak-week")) {
    const repoNames = peakWeek.drivingRepos.slice(0, 3).map((repo) => repo.name);
    chapters.push({
      id: "peak-week",
      headline: "The week you went into overdrive.",
      support: repoNames.length
        ? `${peakWeek.count} contributions · ${shortDate(peakWeek.start)}–${shortDate(peakWeek.end)}. Active in ${repoNames.join(", ")}.`
        : `${peakWeek.count} contributions · ${shortDate(peakWeek.start)}–${shortDate(peakWeek.end)}.`,
      hero: { value: String(peakWeek.count), unit: "contributions that week" },
      surface: "vermilion",
      headlineKey: "peak-week",
      beats: [
        peakWeek.multipleOfMedian != null
          ? `${peakWeek.multipleOfMedian}× your own median active week`
          : "",
        ...peakWeek.drivingRepos.slice(0, 4).map(
          (repo) => `${repo.name} · ${repo.reason === "created" ? "created" : "pushed"} that week`,
        ),
        peakWeek.note ?? "",
      ].filter(Boolean),
    });
  }

  // 04 Project universe — repositories created / touched (not "projects shipped")
  const newCount = input.shipped.newRepos.length;
  if ((universe.length >= 3 || newCount >= 3) && claim("new-repos")) {
    const revived = universe.filter((item) => item.status === "revisited").length;
    chapters.push({
      id: "universe",
      headline: newCount >= 3 ? `${newCount} repositories created.` : "Your project universe.",
      support: revived
        ? `${universe.length} repositories in orbit — ${revived} you returned to after quiet stretches.`
        : `${universe.length} repositories with activity this year.`,
      hero: newCount >= 3 ? { value: String(newCount), unit: "repositories created" } : undefined,
      surface: "bone",
      headlineKey: "new-repos",
      beats: universe.slice(0, 5).map((item) => `${item.name} · ${item.status}${item.language ? ` · ${item.language}` : ""}`),
    });
  }

  // 05 Open-source footprint
  if (openSource && openSource.externalCount >= 2 && claim("external-oss")) {
    const names = openSource.highlightNames.slice(0, 5);
    const pr = openSource.pullRequestStatus;
    const showStates = pr?.complete === true;
    const prBits = showStates
      ? [
          pr?.submitted != null ? `${pr.submitted} submitted` : null,
          pr?.merged != null ? `${pr.merged} merged` : null,
          pr?.open != null ? `${pr.open} open` : null,
          pr?.closed != null ? `${pr.closed} closed` : null,
        ].filter(Boolean)
      : [pr?.submitted != null ? `${pr.submitted} pull requests authored` : null].filter(Boolean);
    chapters.push({
      id: "opensource",
      headline: "Beyond your own repos.",
      support: names.length
        ? `${openSource.externalCount} external repositories — including ${names.join(", ")}.`
        : `${openSource.externalCount} external repositories after bot filtering.`,
      hero: { value: String(openSource.externalCount), unit: "external repositories" },
      surface: "ink-lime-burst",
      headlineKey: "external-oss",
      beats: [
        ...openSource.ecosystems.slice(0, 3).map((eco) => `${eco.label}: ${eco.repos.slice(0, 3).map(recognizableName).join(", ")}`),
        prBits.length ? prBits.join(" · ") : "",
      ].filter(Boolean),
    });
  }

  // 06 Developer identity — plain-English habits only (no 0–100 score chips)
  if (claim("identity")) {
    chapters.push({
      id: "identity",
      headline: input.archetype.title,
      support: identityPlainEnglish(input),
      surface: "acid-full",
      headlineKey: "identity",
      beats: identityTraitWords(input).slice(0, 4),
    });
  }

  // 06b Coding Twin — real match against other wrapped developers (never fabricated)
  if (claim("coding-twin")) {
    chapters.push({
      id: "coding-twin",
      headline: "Your Coding Twin.",
      support: "The closest real GitWrap developer — matched on language DNA, rhythm, and builder style.",
      surface: "ink",
      headlineKey: "coding-twin",
      beats: ["Language DNA", "Monthly rhythm", "Weekly cadence", "Builder style"],
    });
  }

  // 07 Achievements
  if (input.achievements.length > 0 && claim("achievements")) {
    chapters.push({
      id: "achievements",
      headline: "Collectibles unlocked.",
      support: `${input.achievements.length} cards earned this year.`,
      hero: { value: String(input.achievements.length), unit: "achievements" },
      surface: "ink-cobalt",
      headlineKey: "achievements",
      beats: input.achievements.map((item) => `${item.title} — ${item.evidence}`),
    });
  }

  // 08 Interest / revisited — only when the chapter earns a full screen
  if (interest && interest.gained.length >= 3 && claim("language-shift")) {
    chapters.push({
      id: "interest",
      headline: interest.headline,
      support: interest.support,
      surface: "paper",
      headlineKey: "language-shift",
      beats: [
        interest.gained.length ? `New repo languages: ${interest.gained.join(", ")}` : "",
        interest.lost.length ? `Faded from launches: ${interest.lost.join(", ")}` : "",
        interest.revisited.length ? `Returned to: ${interest.revisited.slice(0, 4).join(", ")}` : "",
      ].filter(Boolean),
    });
  } else if (
    interest &&
    interest.revisited.length >= 3 &&
    !claimed.has("revivals") &&
    claim("revivals") &&
    !chapters.some((chapter) => chapter.id === "interest")
  ) {
    chapters.push({
      id: "interest",
      headline: interest.headline,
      support: interest.support,
      surface: "paper",
      headlineKey: "revivals",
      beats: interest.revisited.slice(0, 5).map((name) => `Returned to ${name}`),
    });
  }

  // Cap content chapters (opening + up to 7 + finale handled outside)
  const capped = chapters.slice(0, 9);
  const slides: SlideId[] = [...capped.map((chapter) => chapter.id), "finale"];

  return {
    chapters: capped,
    slides,
    claimedHeadlines: [...claimed],
    peakWeek,
    universe,
    openSource,
    interest,
    identityNarrative: identityPlainEnglish(input),
    posterHighlights: buildPosterHighlights({
      verifiedTotal,
      chapters: capped,
      peakWeek,
      openSource,
      newCount,
      yoy,
      claimed,
    }),
    verifiedTotal,
  };
}

function buildUniverse(
  repos: RepoSummary[],
  year: number,
  intel: IntelligenceReport,
): ProjectUniverseItem[] {
  const galaxyByName = new Map(intel.projects.galaxy.map((repo) => [repo.fullName, repo]));
  const originals = repos.filter((repo) => !repo.fork);
  const items: ProjectUniverseItem[] = [];

  for (const repo of originals) {
    const galaxy = galaxyByName.get(repo.fullName);
    const launched = repo.createdAt.startsWith(String(year));
    const pushed = Boolean(repo.pushedAt?.startsWith(String(year)));
    if (!launched && !pushed && !galaxy) continue;

    let status: ProjectUniverseItem["status"] = "explored";
    if (launched) status = "started";
    else if (galaxy?.revived) status = "revisited";
    else if (pushed) status = "maintained";

    items.push({
      fullName: repo.fullName,
      name: repo.name,
      description: repo.description,
      language: repo.language,
      stars: repo.stars,
      status,
      createdAt: repo.createdAt,
      pushedAt: repo.pushedAt,
      private: repo.private,
    });
  }

  return items
    .sort((a, b) => {
      const rank = { started: 0, revisited: 1, maintained: 2, explored: 3 };
      return rank[a.status] - rank[b.status] || b.stars - a.stars || a.name.localeCompare(b.name);
    })
    .slice(0, 120);
}

function buildOpenSource(input: PlanNarrativeInput): NarrativePlan["openSource"] {
  const repos = input.intelligence.collaboration.externalRepos;
  if (!repos.length) return null;
  const ecosystems = groupEcosystems(repos);
  const highlightNames = repos
    .map(recognizableName)
    .filter((name, index, all) => all.indexOf(name) === index)
    .slice(0, 8);
  return {
    externalCount: repos.length,
    ecosystems,
    highlightNames,
    pullRequestStatus: input.collaboration.pullRequestStatus ?? null,
  };
}

function buildInterest(input: PlanNarrativeInput, intel: IntelligenceReport): InterestStory {
  const gained = intel.yoy.languageShift?.gained ?? [];
  const lost = intel.yoy.languageShift?.lost ?? [];
  const revisited = intel.projects.lifecycle.revivals.map((item) => item.fullName.split("/").pop()!);
  const alsoRevisited = intel.projects.galaxy
    .filter((repo) => repo.revived || repo.status === "revived")
    .map((repo) => repo.name);
  const revisitedNames = [...new Set([...revisited, ...alsoRevisited])];

  // Repo language classifications on launches — not a proficiency score.
  if (gained.length >= 3) {
    return {
      gained,
      lost,
      revisited: revisitedNames,
      headline: "New languages on the launches.",
      support: `${gained.join(", ")} appeared as primary languages on repositories you created — a classification of those repos, not a proficiency ranking.`,
    };
  }
  if (revisitedNames.length >= 3) {
    return {
      gained,
      lost,
      revisited: revisitedNames,
      headline: "Projects you returned to.",
      support: `${revisitedNames.slice(0, 3).join(", ")} — and more — saw activity again after quiet stretches.`,
    };
  }
  return null;
}

const TRAIT_WORDS: Record<string, string> = {
  cadence: "steady weekly presence",
  intensity: "dense active days",
  breadth: "language variety",
  collaboration: "work beyond your own repos",
  longevity: "long-lived projects",
  exploration: "new repositories and languages",
  focus: "concentration in a flagship project",
  momentum: "a faster second half",
};

function identityTraitWords(input: PlanNarrativeInput): string[] {
  const axes = input.intelligence.fingerprint.axes;
  return (Object.entries(axes) as [string, number][])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([axis]) => TRAIT_WORDS[axis] ?? axis);
}

function identityPlainEnglish(input: PlanNarrativeInput): string {
  const traits = identityTraitWords(input).slice(0, 3);
  return `${input.archetype.tagline} This year leans on ${traits.join(", ")}.`;
}

function buildPosterHighlights(input: {
  verifiedTotal: number | null;
  chapters: NarrativeChapter[];
  peakWeek: NarrativePlan["peakWeek"];
  openSource: NarrativePlan["openSource"];
  newCount: number;
  yoy: { current: number; previous: number; percent: number | null } | undefined;
  claimed: Set<HeadlineKey>;
}): PosterHighlight[] {
  const highlights: PosterHighlight[] = [];
  const used = new Set<string>();

  const push = (item: PosterHighlight) => {
    if (used.has(item.label) || highlights.length >= 3) return;
    used.add(item.label);
    highlights.push(item);
  };

  for (const chapter of input.chapters) {
    if (chapter.headlineKey === "opening" || chapter.headlineKey === "identity") continue;
    if (!chapter.hero) continue;
    push({
      label: chapter.headline.replace(/\.$/, ""),
      value: chapter.hero.value,
      detail: chapter.hero.unit,
    });
  }

  if (input.peakWeek && !used.has("Peak week")) {
    push({
      label: "Peak week",
      value: String(input.peakWeek.count),
      detail: shortDate(input.peakWeek.start),
    });
  }
  if (input.openSource && input.openSource.externalCount >= 2) {
    push({
      label: "External repos",
      value: String(input.openSource.externalCount),
      detail: input.openSource.highlightNames.slice(0, 2).join(", "),
    });
  }
  if (input.newCount >= 3) {
    push({
      label: "New repositories",
      value: String(input.newCount),
      detail: "launched this year",
    });
  }
  if (input.verifiedTotal != null) {
    push({
      label: "Verified total",
      value: input.verifiedTotal.toLocaleString("en-US"),
      detail: "contributions",
    });
  }
  return highlights.slice(0, 3);
}

/** Assert a headline key appears at most once among chapter claims. */
export function assertNoRepeatedHeadlines(plan: NarrativePlan): string[] {
  const seen = new Map<HeadlineKey, number>();
  const errors: string[] = [];
  for (const chapter of plan.chapters) {
    if (chapter.headlineKey === "opening") continue;
    const count = (seen.get(chapter.headlineKey) ?? 0) + 1;
    seen.set(chapter.headlineKey, count);
    if (count > 1) {
      errors.push(`Headline key "${chapter.headlineKey}" claimed ${count} times`);
    }
  }
  return errors;
}
