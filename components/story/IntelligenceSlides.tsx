"use client";

import type { SlideId, WrapData } from "@/lib/types";
import type { FingerprintAxis } from "@/lib/intelligence/types";
import { FINGERPRINT_AXES, FINGERPRINT_GUIDE } from "@/lib/intelligence/fingerprint";
import { themeFromInsight, archetypeVisual } from "@/lib/visual/archetypeTheme";
import { ContributionLandscape } from "@/components/viz/ContributionLandscape";
import { ProjectTimeline } from "@/components/viz/ProjectTimeline";
import { CollabNetwork } from "@/components/viz/CollabNetwork";
import { FingerprintArt } from "@/components/viz/FingerprintArt";
import { Evidence } from "./Evidence";
import {
  DiscoveryHeadline,
  HeroStat,
  StoryFrame,
} from "./StoryFrame";

export { FingerprintArt as FingerprintGlyph };

function traitBars(axes: Record<FingerprintAxis, number>, accent: string) {
  return (
    <ul className="mt-3 grid w-full grid-cols-2 gap-x-3 gap-y-2 lg:mt-4 lg:gap-2.5">
      {FINGERPRINT_AXES.map((axis) => {
        const value = axes[axis];
        const guide = FINGERPRINT_GUIDE[axis];
        return (
          <li key={axis} title={guide.tooltip} className="min-w-0">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] opacity-75 sm:text-[11px] lg:text-xs">
                {guide.label}
              </span>
              <span className="font-display text-base font-bold sm:text-lg lg:text-xl">{value}</span>
            </div>
            <div className="mt-1 h-1.5 bg-current/15">
              <div
                className="h-full transition-[width] duration-700"
                style={{ width: `${value}%`, background: accent }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function IntelligenceSlide({ id, data }: { id: SlideId; data: WrapData }) {
  const intel = data.intelligence;
  const visual = archetypeVisual(data.archetype.id);
  const insightTheme = themeFromInsight(intel.surprising?.archetypeTheme, data.archetype.id);

  if (id === "waveform") {
    const change = intel.evolution.changePoint;
    const hero =
      change?.percentLift != null
        ? `${change.percentLift > 0 ? "+" : ""}${Math.round(change.percentLift)}%`
        : intel.rhythm.pattern === "burst" && intel.rhythm.topWeekShare != null
          ? `${Math.round(intel.rhythm.topWeekShare * 100)}%`
          : null;
    const discovery = change
      ? change.percentLift != null
        ? `${change.percentLift > 0 ? "+" : ""}${Math.round(change.percentLift)}% weekly pace from the week of ${change.date.slice(5)}.`
        : `Weekly pace moved from ${change.beforeMean} to ${change.afterMean}.`
      : intel.rhythm.pattern === "burst"
        ? "The year arrived in concentrated bursts."
        : intel.rhythm.pattern === "steady"
          ? "The weeks held close to one another."
          : "The shape of the contribution landscape.";
    const why = change
      ? `Before the inflection the mean was ${change.beforeMean}/week; after it, ${change.afterMean}/week — measured against your own earlier weeks, not a platform average.`
      : intel.rhythm.evidence?.interpretation ??
        "Weekly totals include quiet weeks, so the ribbon shows the real rhythm of the year.";

    return (
      <StoryFrame
        layout="band-hero"
        accent={insightTheme.accent}
        kicker="Contribution landscape"
        discovery={
          hero ? (
            <HeroStat
              value={hero}
              unit={
                change
                  ? "weekly pace shift"
                  : "of the year in six peak weeks"
              }
            />
          ) : (
            <DiscoveryHeadline>{discovery}</DiscoveryHeadline>
          )
        }
        why={<p className="font-serif italic text-[17px] leading-7 sm:text-[18px] lg:text-[19px]">{why}</p>}
        meta={<Evidence evidence={intel.rhythm.evidence ?? intel.evolution.evidence} />}
        evidence={<ContributionLandscape data={data} accent={insightTheme.accent} />}
      />
    );
  }

  if (id === "evolution") {
    const point = intel.evolution.changePoint;
    const hero =
      point?.percentLift != null
        ? `${point.percentLift > 0 ? "+" : ""}${Math.round(point.percentLift)}%`
        : null;
    return (
      <StoryFrame
        layout="band-hero"
        accent={insightTheme.accent}
        kicker="Evolution"
        discovery={
          hero ? (
            <div>
              <HeroStat value={hero} unit="weekly pace shift" />
              <p className="mt-3 font-display text-2xl font-semibold sm:text-3xl">
                starting {point?.date.slice(5)}
              </p>
            </div>
          ) : (
            <DiscoveryHeadline>
              {point
                ? `Pace shifted the week of ${point.date}.`
                : "Four quarters, one year."}
            </DiscoveryHeadline>
          )
        }
        why={
          <p className="font-serif italic text-[17px] leading-7 sm:text-[18px]">
            {point
              ? `Weekly average moved from ${point.beforeMean} to ${point.afterMean}. The shift cleared a rank test and a permutation check — a single noisy spike is not enough.`
              : intel.yoy.available
                ? `Year-over-year uses a matched calendar window${intel.yoy.comparison === "aligned-window" ? "" : " (full-year fallback labeled)"}.`
                : "No week split met the change-point gates."}
          </p>
        }
        meta={<Evidence evidence={intel.evolution.evidence ?? intel.yoy.evidence} />}
        evidence={
          <div className="flex h-full min-h-0 flex-col gap-4">
            <div className="grid grid-cols-4 gap-2 sm:gap-3">
              {intel.evolution.quarters.map((quarter) => {
                const peak = Math.max(
                  ...intel.evolution.quarters.map((q) => q.contributions),
                  1,
                );
                return (
                  <div key={quarter.quarter}>
                    <div className="flex h-24 items-end border-b border-current/40 sm:h-32 lg:h-40">
                      <div
                        className="w-full"
                        style={{
                          height: `${(quarter.contributions / peak) * 100}%`,
                          background: insightTheme.accent,
                        }}
                        title={`Q${quarter.quarter}: ${quarter.contributions}`}
                      />
                    </div>
                    <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.12em] sm:text-xs">
                      Q{quarter.quarter}
                    </p>
                    <p className="font-display text-lg font-bold sm:text-xl">{quarter.contributions}</p>
                    <p className="font-mono text-[10px] opacity-70 sm:text-xs">
                      {quarter.reposLaunched} launched
                    </p>
                  </div>
                );
              })}
            </div>
            {intel.yoy.available ? (
              <p className="font-mono text-xs leading-5 sm:text-sm sm:leading-6">
                {intel.yoy.deltas
                  .slice(0, 3)
                  .map((delta) => {
                    const percent =
                      delta.percent == null
                        ? ""
                        : ` (${delta.percent > 0 ? "+" : ""}${Math.round(delta.percent)}%)`;
                    return `${delta.metric}: ${delta.delta > 0 ? "+" : ""}${delta.delta}${percent}`;
                  })
                  .join(" · ")}{" "}
                {intel.yoy.comparison === "aligned-window"
                  ? `vs the same window of ${intel.yoy.previousYear}`
                  : `vs full-year ${intel.yoy.previousYear}`}
              </p>
            ) : null}
          </div>
        }
      />
    );
  }

  if (id === "galaxy") {
    const life = intel.projects.lifecycle;
    const mix = intel.projects.workMix;
    let heroValue: string | null = null;
    let heroUnit = "";
    let discovery =
      intel.projects.classification === "revisit"
        ? "Older repositories came back."
        : intel.projects.classification === "serial-launcher"
          ? "New repositories kept landing."
          : intel.projects.classification === "flagship"
            ? "One repository held the year."
            : "Where the repositories lived.";
    if (mix.flagshipShare != null && mix.flagshipShare >= 0.55) {
      heroValue = `${Math.round(mix.flagshipShare * 100)}%`;
      heroUnit = "of commits in one repository";
      discovery = `${heroValue} of counted commits landed in one repository.`;
    } else if (life.eligibleLaunches + life.rightCensoredLaunches >= 5) {
      heroValue = String(life.eligibleLaunches + life.rightCensoredLaunches);
      heroUnit = "new repositories this year";
    } else if (life.revivals.length >= 2) {
      heroValue = String(life.revivals.length);
      heroUnit = "verified revivals";
    }

    return (
      <StoryFrame
        layout={visual.desktopLayout}
        accent={visual.accent}
        kicker="Project DNA"
        discovery={
          heroValue ? (
            <HeroStat value={heroValue} unit={heroUnit} />
          ) : (
            <DiscoveryHeadline>{discovery}</DiscoveryHeadline>
          )
        }
        why={
          <p className="font-serif italic text-[17px] leading-7 sm:text-[18px]">
            {intel.projects.evidence?.interpretation ??
              "Bands show lifespan across the year. Late launches stay right-censored — never labeled short-lived without enough observation."}
          </p>
        }
        meta={<Evidence evidence={intel.projects.evidence} />}
        evidence={<ProjectTimeline data={data} />}
      />
    );
  }

  if (id === "constellation") {
    const count = intel.collaboration.externalRepos.length;
    return (
      <StoryFrame
        layout="split-right"
        accent={visual.accent}
        kicker="Collaboration network"
        discovery={<HeroStat value={String(count)} unit="external repositories" />}
        why={
          <p className="font-serif italic text-[17px] leading-7 sm:text-[18px]">
            {intel.collaboration.evidence?.interpretation ??
              "Owners and repositories stay labeled. Bot accounts are filtered before a node appears."}
          </p>
        }
        meta={<Evidence evidence={intel.collaboration.evidence} />}
        evidence={<CollabNetwork data={data} accent={visual.accent} />}
      />
    );
  }

  if (id === "fingerprint") {
    const axes = intel.fingerprint.axes;
    const ranked = FINGERPRINT_AXES.map((axis) => ({ axis, value: axes[axis] })).sort(
      (a, b) => b.value - a.value,
    );
    const top = ranked[0];
    const art = (
      <FingerprintArt
        axes={axes}
        seed={`${data.profile.login}-${data.year}`}
        motif={visual.motif}
        accent={visual.accent}
        secondary={visual.secondary}
        archetypeTitle={data.archetype.title}
        className="h-44 w-44 max-w-full sm:h-52 sm:w-52 lg:h-[min(52vh,420px)] lg:w-[min(52vh,420px)]"
      />
    );
    const evidenceDrawer = (
      <Evidence
        evidence={{
          method:
            "Each axis is scaled from 0 to 100 using only this developer's own counts. No comparison with other GitHub users is used. The emblem is a deterministic composition of those eight scores and the archetype motif.",
          sampleSize: intel.rhythm.weeks.length,
          dataCoverage: intel.rhythm.evidence?.dataCoverage ?? 1,
          confidence: "medium",
          observation: Object.entries(axes)
            .map(([axis, value]) => `${axis} ${value}`)
            .join(" · "),
          interpretation: Object.values(intel.fingerprint.evidence).join(" "),
        }}
      />
    );

    // Mobile: emblem above the fold under the title; 2-col trait bars.
    // Desktop: split editorial with large emblem opposite the readouts.
    return (
      <div className="flex h-full min-h-0 flex-col lg:grid lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-10">
        <div className="flex min-h-0 flex-col lg:justify-center lg:pr-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.28em] opacity-70 sm:text-xs">
            Developer fingerprint
          </p>
          <DiscoveryHeadline>{data.archetype.title}</DiscoveryHeadline>
          <p className="mt-2 font-serif text-lg italic sm:text-xl lg:mt-3 lg:text-2xl">
            {data.archetype.tagline}
          </p>
          {top ? (
            <p className="mt-2 font-mono text-xs uppercase tracking-[0.16em] opacity-80 sm:text-sm lg:mt-4">
              Strongest axis · {FINGERPRINT_GUIDE[top.axis].label} {top.value}
            </p>
          ) : null}

          <div className="mt-3 flex justify-center lg:hidden">{art}</div>

          <p className="mt-3 hidden font-serif italic text-[17px] leading-7 sm:text-[18px] lg:mt-5 lg:block">
            {data.archetype.rationale}
          </p>
          {traitBars(axes, visual.accent)}
          <div className="mt-2 lg:mt-4">{evidenceDrawer}</div>
        </div>
        <div className="relative z-20 mt-auto hidden items-center justify-center lg:mt-0 lg:flex">
          {art}
        </div>
      </div>
    );
  }

  const insight = intel.surprising;
  const hero = insight?.heroMetric;
  return (
    <StoryFrame
      layout={insightTheme.desktopLayout}
      accent={insightTheme.accent}
      kicker="What stood out"
      discovery={
        hero ? (
          <div>
            <HeroStat value={hero.value} unit={hero.unit} />
            <p className="mt-4 font-display text-2xl font-semibold leading-snug sm:text-3xl">
              {insight?.discovery ?? insight?.headline}
            </p>
          </div>
        ) : (
          <DiscoveryHeadline>
            {insight?.discovery ?? insight?.headline ?? "The verified record is the story."}
          </DiscoveryHeadline>
        )
      }
      why={
        <p className="font-serif italic text-[17px] leading-7 sm:text-[18px] lg:text-[19px]">
          {insight?.whyItMatters ?? insight?.interpretation ?? "Every claim traces back to counted GitHub activity."}
        </p>
      }
      meta={<Evidence evidence={insight} />}
      evidence={
        insight?.evidence ? (
          <div className="grid gap-4 border border-current/20 p-4 sm:grid-cols-2 lg:p-6">
            {insight.evidence.before != null ? (
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] opacity-70">Before</p>
                <p className="mt-1 font-display text-4xl font-bold">{insight.evidence.before}</p>
              </div>
            ) : null}
            {insight.evidence.after != null ? (
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] opacity-70">After</p>
                <p className="mt-1 font-display text-4xl font-bold" style={{ color: insightTheme.accent }}>
                  {insight.evidence.after}
                </p>
              </div>
            ) : null}
            {insight.evidence.pValue != null ? (
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] opacity-70">p-value</p>
                <p className="mt-1 font-display text-2xl font-bold">{insight.evidence.pValue.toFixed(4)}</p>
              </div>
            ) : null}
            {insight.evidence.effectSize != null ? (
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] opacity-70">
                  {insight.evidence.effectLabel ?? "Effect"}
                </p>
                <p className="mt-1 font-display text-2xl font-bold">{insight.evidence.effectSize}</p>
              </div>
            ) : null}
            <p className="sm:col-span-2 font-mono text-xs leading-5 opacity-80 sm:text-sm">
              {insight.evidence.summary}
            </p>
          </div>
        ) : (
          <div className="font-mono text-sm opacity-70">No additional numeric evidence panel.</div>
        )
      }
    />
  );
}
