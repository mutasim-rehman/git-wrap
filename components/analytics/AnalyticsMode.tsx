"use client";

import type { WrapData } from "@/lib/types";
import { FINGERPRINT_AXES, FINGERPRINT_GUIDE } from "@/lib/intelligence/fingerprint";
import { wrapContributionTotal } from "@/lib/wrap/totals";
import { formatNumber } from "@/lib/format";
import { ContributionLandscape } from "@/components/viz/ContributionLandscape";
import { ProjectTimeline } from "@/components/viz/ProjectTimeline";
import { CollabNetwork } from "@/components/viz/CollabNetwork";

export function AnalyticsMode({
  data,
  onBackToStory,
}: {
  data: WrapData;
  onBackToStory: () => void;
}) {
  const intel = data.intelligence;
  const total = wrapContributionTotal(data);
  const pr = data.collaboration.pullRequestStatus;
  const change = intel.evolution.changePoint;

  return (
    <main className="min-h-dvh overflow-x-hidden bg-ink text-bone">
      <header className="sticky top-0 z-30 border-b border-bone/15 bg-ink/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-acid">
              Detailed analytics
            </p>
            <h1 className="font-display text-lg font-bold sm:text-xl">
              @{data.profile.login} · {data.year}
            </h1>
          </div>
          <button
            type="button"
            onClick={onBackToStory}
            className="border border-bone/30 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.14em] hover:border-acid"
          >
            Story
          </button>
        </div>
      </header>

      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-8 sm:px-6 lg:py-12">
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Verified contributions" value={total != null ? formatNumber(total) : "—"} />
          <StatCard label="Commits" value={fmt(data.contributions.commits)} />
          <StatCard label="Pull requests" value={fmt(data.contributions.pullRequests)} />
          <StatCard label="Reviews" value={fmt(data.contributions.reviews)} />
        </section>

        <section className="space-y-3">
          <SectionTitle>Weekly landscape</SectionTitle>
          <p className="font-serif italic text-bone/80">
            Statistical methods and effect sizes live here — not in the Story experience.
          </p>
          <div className="min-h-[280px] border border-bone/15 p-3 sm:p-4">
            <ContributionLandscape data={data} />
          </div>
          {change ? (
            <dl className="grid gap-3 font-mono text-xs sm:grid-cols-2 lg:grid-cols-3">
              <Row label="Before mean" value={`${change.beforeMean}/week`} />
              <Row label="After mean" value={`${change.afterMean}/week`} />
              <Row
                label="Percent lift"
                value={
                  change.percentLift != null
                    ? `${change.percentLift > 0 ? "+" : ""}${Math.round(change.percentLift)}%`
                    : "—"
                }
              />
              <Row label="Rank-biserial" value={change.rankBiserial.toFixed(3)} />
              <Row label="Mann–Whitney p" value={change.mannWhitneyP.toFixed(4)} />
              <Row label="Permutation p" value={change.permutationP.toFixed(4)} />
            </dl>
          ) : null}
          <dl className="grid gap-3 font-mono text-xs sm:grid-cols-2 lg:grid-cols-3">
            <Row label="Weekly Gini" value={intel.rhythm.gini?.toFixed(3) ?? "—"} />
            <Row label="Weekly CV" value={intel.rhythm.cv?.toFixed(3) ?? "—"} />
            <Row
              label="Top-week share"
              value={
                intel.rhythm.topWeekShare != null
                  ? `${Math.round(intel.rhythm.topWeekShare * 100)}%`
                  : "—"
              }
            />
          </dl>
        </section>

        <section className="space-y-3">
          <SectionTitle>Year-over-year window</SectionTitle>
          {intel.yoy.available && intel.yoy.window ? (
            <dl className="grid gap-3 font-mono text-xs sm:grid-cols-2">
              <Row
                label="Current window"
                value={`${intel.yoy.window.currentFrom} → ${intel.yoy.window.currentTo}`}
              />
              <Row
                label="Prior window"
                value={`${intel.yoy.window.previousFrom} → ${intel.yoy.window.previousTo}`}
              />
              <Row label="Comparison" value={intel.yoy.comparison ?? "—"} />
              <Row label="Note" value={intel.yoy.window.note} />
              {intel.yoy.deltas.map((delta) => (
                <Row
                  key={delta.metric}
                  label={delta.metric}
                  value={`${delta.previous} → ${delta.current} (${delta.percent != null ? `${Math.round(delta.percent)}%` : "n/a"})`}
                />
              ))}
            </dl>
          ) : (
            <p className="font-mono text-sm text-bone/60">YoY comparison unavailable.</p>
          )}
        </section>

        <section className="space-y-3">
          <SectionTitle>Fingerprint dimensions</SectionTitle>
          <p className="max-w-3xl font-serif italic text-bone/80">
            These are normalized 0–100 habit descriptors derived from your own year — not objective
            ratings against other developers.
          </p>
          <ul className="grid gap-4 sm:grid-cols-2">
            {FINGERPRINT_AXES.map((axis) => {
              const guide = FINGERPRINT_GUIDE[axis];
              const value = intel.fingerprint.axes[axis];
              return (
                <li key={axis} className="border border-bone/15 p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-bold">{guide.label}</h3>
                    <span className="font-mono text-acid">{value}</span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-bone/80">{guide.tooltip}</p>
                  <p className="mt-2 font-mono text-[11px] leading-5 text-bone/55">{guide.formula}</p>
                  <p className="mt-2 font-mono text-[11px] text-bone/45">
                    {intel.fingerprint.evidence[axis]}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="space-y-3">
          <SectionTitle>Pull request status</SectionTitle>
          {pr ? (
            <>
              <dl className="grid grid-cols-2 gap-3 font-mono text-xs sm:grid-cols-4">
                <Row label="Submitted" value={fmt(pr.submitted)} />
                <Row label="Merged" value={fmt(pr.merged)} />
                <Row label="Open" value={fmt(pr.open)} />
                <Row label="Closed" value={fmt(pr.closed)} />
              </dl>
              <p className="font-mono text-[11px] text-bone/55">
                Source: {pr.source}
                {pr.complete ? " · complete census" : " · sample / partial"}
                {pr.note ? ` · ${pr.note}` : ""}
              </p>
              {pr.samples.length > 0 ? (
                <ul className="space-y-2">
                  {pr.samples.map((sample) => (
                    <li key={`${sample.repo}-${sample.title}`} className="border-t border-bone/10 pt-2">
                      <p className="font-display text-sm font-semibold">{sample.title}</p>
                      <p className="font-mono text-[11px] text-bone/60">
                        {sample.repo} · {sample.status}
                        {sample.mergedAt ? ` · merged ${sample.mergedAt}` : ""}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : null}
            </>
          ) : (
            <p className="font-mono text-sm text-bone/60">PR status breakdown unavailable.</p>
          )}
        </section>

        <section className="space-y-3">
          <SectionTitle>Repository lifecycle</SectionTitle>
          <div className="min-h-[280px] overflow-x-hidden border border-bone/15 p-3">
            {intel.projects.galaxy.length >= 3 ? (
              <ProjectTimeline data={data} />
            ) : (
              <RepoTable data={data} />
            )}
          </div>
        </section>

        {intel.collaboration.constellation ? (
          <section className="space-y-3">
            <SectionTitle>Collaboration network</SectionTitle>
            <div className="min-h-[320px] overflow-x-hidden border border-bone/15 p-3">
              <CollabNetwork data={data} />
            </div>
          </section>
        ) : null}

        <section className="space-y-3">
          <SectionTitle>Languages</SectionTitle>
          <ul className="space-y-2">
            {data.languages.map((lang) => (
              <li key={lang.name} className="flex items-center gap-3">
                <span
                  className="h-3 w-3 shrink-0"
                  style={{ background: lang.color ?? "#9a9286" }}
                />
                <span className="min-w-0 flex-1 font-display text-sm">{lang.name}</span>
                <span className="font-mono text-xs text-bone/60">
                  {Math.round(lang.share * 100)}% · {lang.repos} repos
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-3 pb-16">
          <SectionTitle>Methodology & coverage</SectionTitle>
          <ul className="space-y-2 font-mono text-xs leading-5 text-bone/70">
            <li>Data mode: {data.dataMode}{data.includesPrivate ? " (includes private)" : ""}</li>
            <li>Contribution source: {data.contributions.source}</li>
            <li>
              Verified total equals the sum of year-filtered contribution calendar days
              {total != null ? ` (${formatNumber(total)})` : ""}.
            </li>
            {data.limitations.map((item) => (
              <li key={item}>{item}</li>
            ))}
            {intel.rhythm.anomalies
              .filter((item) => item.kind === "week")
              .slice(0, 5)
              .map((item) => (
                <li key={item.date}>
                  Outlier week {item.date}: {item.count} contributions, modified Z {item.modifiedZ}
                </li>
              ))}
          </ul>
        </section>
      </div>
    </main>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="font-display text-2xl font-bold tracking-tight text-acid sm:text-3xl">
      {children}
    </h2>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-bone/15 p-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-bone/55">{label}</p>
      <p className="mt-2 font-display text-3xl font-bold">{value}</p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-t border-bone/10 pt-2">
      <dt className="text-bone/50">{label}</dt>
      <dd className="mt-1 text-bone">{value}</dd>
    </div>
  );
}

function fmt(value: number | null | undefined): string {
  if (value == null) return "—";
  return formatNumber(value);
}

function RepoTable({ data }: { data: WrapData }) {
  const rows = data.narrative.universe.slice(0, 16);
  if (!rows.length) {
    return <p className="font-mono text-sm text-bone/60">No repository lifecycle rows.</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[480px] text-left font-mono text-xs">
        <thead>
          <tr className="text-bone/50">
            <th className="py-2 pr-3 font-normal">Repository</th>
            <th className="py-2 pr-3 font-normal">Status</th>
            <th className="py-2 pr-3 font-normal">Language</th>
            <th className="py-2 font-normal">Stars</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((repo) => (
            <tr key={repo.fullName} className="border-t border-bone/10">
              <td className="py-2 pr-3">{repo.name}</td>
              <td className="py-2 pr-3">{repo.status}</td>
              <td className="py-2 pr-3">{repo.language ?? "—"}</td>
              <td className="py-2">{repo.stars}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
