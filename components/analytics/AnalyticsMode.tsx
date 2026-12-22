"use client";

import { useMemo, useState } from "react";
import type { WrapData } from "@/lib/types";
import { FINGERPRINT_AXES, FINGERPRINT_GUIDE } from "@/lib/intelligence/fingerprint";
import { wrapContributionTotal } from "@/lib/wrap/totals";
import { buildWrapReportSnapshot } from "@/lib/wrap/snapshot";
import { formatNumber, truncateLabel } from "@/lib/format";
import { universeStatusLabel } from "@/lib/visual/circlePack";
import { ContributionLandscape } from "@/components/viz/ContributionLandscape";
import { ProjectTimeline } from "@/components/viz/ProjectTimeline";
import { CodingTwinCard } from "@/components/viz/CodingTwinCard";
import { formatWeight } from "@/lib/artwork/maps";

type Provenance = "OBSERVED" | "DERIVED" | "INTERPRETATION";
type LifecycleFilter = "all" | "started" | "maintained" | "revisited" | "explored";
type SortKey = "recent" | "stars" | "age";

const REPO_PAGE_SIZE = 20;

export function AnalyticsMode({
  data,
  onBackToStory,
}: {
  data: WrapData;
  onBackToStory: () => void;
}) {
  const intel = data.intelligence;
  const total = wrapContributionTotal(data);
  const snapshot = buildWrapReportSnapshot(data);
  const pr = data.collaboration.pullRequestStatus;
  const change = intel.evolution.changePoint;

  return (
    <main className="min-h-dvh overflow-x-hidden bg-ink text-bone">
      <header className="sticky top-0 z-30 border-b border-bone/15 bg-ink/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-acid">
              Developer intelligence dashboard
            </p>
            <h1 className="font-display text-lg font-bold sm:text-xl">
              @{truncateLabel(data.profile.login, 32)} · {data.year}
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
        <section className="flex flex-wrap gap-2">
          <ProvenanceBadge kind="OBSERVED" />
          <ProvenanceBadge kind="DERIVED" />
          <ProvenanceBadge kind="INTERPRETATION" />
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-bone/45">
            Snapshot {snapshot.window.fromDate} → {snapshot.window.toDate}
            {snapshot.provenance.includesPrivateContributions ? " · private included" : ""}
          </span>
        </section>

        {data.contributions.commits == null || data.contributions.reviews == null ? (
          <p className="border border-bone/20 bg-bone/5 px-3 py-2 font-mono text-[11px] leading-5 text-bone/70">
            Commit &amp; review breakdowns require signed-in GitHub access.
          </p>
        ) : null}

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {total != null ? (
            <StatCard
              label="Verified contributions"
              value={formatNumber(total)}
              kind="OBSERVED"
            />
          ) : null}
          {data.contributions.commits != null ? (
            <StatCard
              label="Commits"
              value={formatNumber(data.contributions.commits)}
              kind="OBSERVED"
            />
          ) : null}
          {data.contributions.pullRequests != null ? (
            <StatCard
              label="Pull requests"
              value={formatNumber(data.contributions.pullRequests)}
              kind="OBSERVED"
            />
          ) : null}
          {data.contributions.reviews != null ? (
            <StatCard
              label="Reviews"
              value={formatNumber(data.contributions.reviews)}
              kind="OBSERVED"
            />
          ) : null}
        </section>

        <section className="space-y-3">
          <SectionTitle>
            Weekly landscape <ProvenanceBadge kind="DERIVED" />
          </SectionTitle>
          <p className="font-serif italic text-bone/80">
            Statistical methods and effect sizes live here — not in the Story experience. Tap a week
            for inspector detail.
          </p>
          <div className="min-h-[280px] border border-bone/15 p-3 sm:p-4">
            <ContributionLandscape data={data} />
          </div>
          {change ? (
            <dl className="grid gap-3 font-mono text-xs sm:grid-cols-2 lg:grid-cols-3">
              <Row label="Before mean" value={`${change.beforeMean}/week`} kind="DERIVED" />
              <Row label="After mean" value={`${change.afterMean}/week`} kind="DERIVED" />
              <Row
                label="Percent lift"
                value={
                  change.percentLift != null
                    ? `${change.percentLift > 0 ? "+" : ""}${Math.round(change.percentLift)}%`
                    : "—"
                }
                kind="DERIVED"
              />
              <Row label="Rank-biserial" value={change.rankBiserial.toFixed(2)} kind="DERIVED" />
              <Row label="Mann–Whitney p" value={change.mannWhitneyP.toFixed(4)} kind="DERIVED" />
              <Row label="Permutation p" value={change.permutationP.toFixed(4)} kind="DERIVED" />
            </dl>
          ) : null}
          <dl className="grid gap-3 font-mono text-xs sm:grid-cols-2 lg:grid-cols-3">
            <Row label="Weekly Gini" value={intel.rhythm.gini?.toFixed(2) ?? "—"} kind="DERIVED" />
            <Row label="Weekly CV" value={intel.rhythm.cv?.toFixed(2) ?? "—"} kind="DERIVED" />
            <Row
              label="Top-week share"
              value={
                intel.rhythm.topWeekShare != null
                  ? `${Math.round(intel.rhythm.topWeekShare * 100)}%`
                  : "—"
              }
              kind="DERIVED"
            />
          </dl>
        </section>

        <section className="space-y-3">
          <SectionTitle>
            Year-over-year window <ProvenanceBadge kind="OBSERVED" />
          </SectionTitle>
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
                  kind="DERIVED"
                />
              ))}
            </dl>
          ) : (
            <p className="font-mono text-sm text-bone/60">YoY comparison unavailable.</p>
          )}
        </section>

        <section className="space-y-3">
          <SectionTitle>
            Fingerprint dimensions <ProvenanceBadge kind="INTERPRETATION" />
          </SectionTitle>
          <p className="max-w-3xl font-serif italic text-bone/80">
            Normalized 0–100 habit descriptors derived from your own year — not ratings against
            other developers.
          </p>
          <ul className="grid gap-4 sm:grid-cols-2">
            {FINGERPRINT_AXES.map((axis) => {
              const guide = FINGERPRINT_GUIDE[axis];
              const value = intel.fingerprint.axes[axis];
              return (
                <li key={axis} className="border border-bone/15 p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-bold">{guide.label}</h3>
                    <span className="font-mono text-acid">{Math.round(value)}</span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-bone/80">{guide.tooltip}</p>
                </li>
              );
            })}
          </ul>
          <div className="border border-bone/15 p-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-bone/50">
              Archetype interpretation
            </p>
            <p className="mt-2 font-display text-2xl font-bold">{data.archetype.title}</p>
            <p className="mt-2 font-serif italic text-bone/80">{data.narrative.identityNarrative}</p>
          </div>
        </section>

        <section className="space-y-3">
          <SectionTitle>
            Coding Twin <ProvenanceBadge kind="DERIVED" />
          </SectionTitle>
          <p className="max-w-3xl font-serif italic text-bone/80">
            Closest real GitWrap developer in the shared pool — similarity is computed from your
            public wrap metrics only. Never fabricated.
          </p>
          <CodingTwinCard
            username={data.profile.login}
            year={data.year}
            variant="analytics"
          />
        </section>

        <section className="space-y-3">
          <SectionTitle>
            Pull request status <ProvenanceBadge kind="OBSERVED" />
          </SectionTitle>
          {pr ? (
            <>
              <dl className="grid grid-cols-2 gap-3 font-mono text-xs sm:grid-cols-4">
                <Row label="Submitted" value={fmt(pr.submitted)} kind="OBSERVED" />
                <Row label="Merged" value={fmt(pr.merged)} kind="OBSERVED" />
                <Row label="Open" value={fmt(pr.open)} kind="OBSERVED" />
                <Row label="Closed" value={fmt(pr.closed)} kind="OBSERVED" />
              </dl>
              <p className="font-mono text-[11px] text-bone/55">
                Source: {pr.source}
                {pr.complete ? " · complete census" : " · sample / partial"}
                {pr.note ? ` · ${pr.note}` : ""}
              </p>
            </>
          ) : (
            <p className="font-mono text-sm text-bone/60">PR status breakdown unavailable.</p>
          )}
        </section>

        <RepoExplorer data={data} />

        <section className="space-y-3">
          <SectionTitle>
            Repository lifecycle timeline <ProvenanceBadge kind="DERIVED" />
          </SectionTitle>
          <div className="min-h-[280px] overflow-x-hidden border border-bone/15 p-3">
            {intel.projects.galaxy.length >= 3 ? (
              <ProjectTimeline data={data} />
            ) : (
              <p className="font-mono text-sm text-bone/60">
                Timeline needs ≥3 galaxy repos — use the explorer above.
              </p>
            )}
          </div>
        </section>

        <EcosystemBreakdown data={data} />

        <section className="space-y-3">
          <SectionTitle>
            Languages <ProvenanceBadge kind="OBSERVED" />
          </SectionTitle>
          <ul className="space-y-3">
            {data.languages.map((lang) => {
              const pct = Math.round(lang.share * 100);
              return (
                <li key={lang.name} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0"
                        style={{ background: lang.color ?? "#9a9286" }}
                      />
                      <span className="truncate font-display text-sm font-semibold">{lang.name}</span>
                    </span>
                    <span className="shrink-0 font-mono text-xs text-bone/65">
                      {pct}% · {lang.repos === 1 ? "1 repo" : `${lang.repos} repos`}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-bone/10">
                    <div
                      className="h-full"
                      style={{
                        width: `${Math.max(2, pct)}%`,
                        background: lang.color ?? "#d6ff3f",
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="space-y-3 pb-16">
          <SectionTitle>
            Methodology & coverage <ProvenanceBadge kind="OBSERVED" />
          </SectionTitle>
          <ul className="space-y-2 font-mono text-xs leading-5 text-bone/70">
            <li>
              Data mode: {data.dataMode}
              {data.includesPrivate ? " (includes private)" : ""}
            </li>
            <li>Contribution source: {data.contributions.source}</li>
            <li>
              Verified total equals the sum of year-filtered contribution calendar days
              {total != null ? ` (${formatNumber(total)})` : ""}.
            </li>
            <li>
              Snapshot mirrors Story / Analytics / Share Studio — daySeriesSum
              {snapshot.daySeriesSum != null ? ` = ${formatNumber(snapshot.daySeriesSum)}` : ""}.
            </li>
            {data.limitations.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          <details className="border border-bone/15 p-3">
            <summary className="cursor-pointer font-mono text-[11px] uppercase tracking-[0.14em] text-acid">
              Methodology &amp; statistical weights
            </summary>
            <ul className="mt-3 space-y-3 font-mono text-[11px] leading-5 text-bone/70">
              {FINGERPRINT_AXES.map((axis) => {
                const score = intel.fingerprint.axes[axis];
                const guide = FINGERPRINT_GUIDE[axis];
                return (
                  <li key={axis} className="border-t border-bone/10 pt-2">
                    <p className="flex justify-between gap-2 text-bone">
                      <span className="capitalize">{axis}</span>
                      <span className="text-acid">{Math.round(score)}</span>
                    </p>
                    <p className="mt-1 text-bone/55">{guide.tooltip}</p>
                    <p className="mt-1 text-bone/40">{guide.formula}</p>
                  </li>
                );
              })}
              {data.languages.map((lang) => (
                <li key={`w-${lang.name}`} className="border-t border-bone/10 pt-2 text-bone/50">
                  {lang.name} weight {formatWeight(lang.weight)}
                </li>
              ))}
            </ul>
          </details>
        </section>
      </div>
    </main>
  );
}

function EcosystemBreakdown({ data }: { data: WrapData }) {
  const [selected, setSelected] = useState<string | null>(null);
  const rows = useMemo(() => {
    const constellation = data.intelligence.collaboration.constellation;
    if (constellation?.nodes?.length) {
      return constellation.nodes
        .filter((n) => n.kind === "repo" || n.kind === "org")
        .map((n) => ({
          id: n.id,
          label: n.label,
          weight: Math.max(1, n.weight ?? 1),
          kind: n.kind,
        }))
        .sort((a, b) => b.weight - a.weight)
        .slice(0, 14);
    }
    const ecosystems = data.narrative.openSource?.ecosystems ?? [];
    return ecosystems
      .flatMap((eco) =>
        eco.repos.map((repo) => ({
          id: `${eco.label}:${repo}`,
          label: repo,
          weight: 1,
          kind: "repo" as const,
        })),
      )
      .slice(0, 14);
  }, [data]);

  if (!rows.length) return null;
  const max = Math.max(1, ...rows.map((r) => r.weight));
  const active = rows.find((r) => r.id === selected) ?? null;

  return (
    <section className="space-y-3">
      <SectionTitle>
        Collaboration ecosystem <ProvenanceBadge kind="OBSERVED" />
      </SectionTitle>
      <p className="font-serif text-sm italic text-bone/75">
        Ranked external organizations and repositories from verified public activity.
      </p>
      <ul className="space-y-2">
        {rows.map((row) => {
          const pct = Math.round((row.weight / max) * 100);
          return (
            <li key={row.id}>
              <button
                type="button"
                onClick={() => setSelected(selected === row.id ? null : row.id)}
                className="w-full space-y-1.5 text-left"
                aria-pressed={selected === row.id}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="min-w-0 truncate font-display text-sm font-semibold">
                    {truncateLabel(row.label, 36)}
                  </span>
                  <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.12em] text-bone/50">
                    {row.kind}
                  </span>
                </div>
                <div className="h-2 w-full bg-bone/10">
                  <div className="h-full bg-acid" style={{ width: `${Math.max(4, pct)}%` }} />
                </div>
              </button>
            </li>
          );
        })}
      </ul>
      {active ? (
        <p className="border border-bone/15 px-3 py-2 font-mono text-xs text-bone/70">
          {active.label} · relative weight {formatWeight(active.weight)}
        </p>
      ) : null}
    </section>
  );
}

function RepoExplorer({ data }: { data: WrapData }) {
  const [filter, setFilter] = useState<LifecycleFilter>("all");
  const [sort, setSort] = useState<SortKey>("recent");
  const [selected, setSelected] = useState<string | null>(null);
  const [page, setPage] = useState(0);

  const rows = useMemo(() => {
    let list = [...data.narrative.universe];
    if (filter !== "all") list = list.filter((item) => item.status === filter);
    list.sort((a, b) => {
      if (sort === "stars") return b.stars - a.stars;
      if (sort === "age") return Date.parse(a.createdAt) - Date.parse(b.createdAt);
      return Date.parse(b.pushedAt ?? b.createdAt) - Date.parse(a.pushedAt ?? a.createdAt);
    });
    return list;
  }, [data.narrative.universe, filter, sort]);

  const pageCount = Math.max(1, Math.ceil(rows.length / REPO_PAGE_SIZE));
  const pageSafe = Math.min(page, pageCount - 1);
  const pageRows = rows.slice(pageSafe * REPO_PAGE_SIZE, pageSafe * REPO_PAGE_SIZE + REPO_PAGE_SIZE);
  const active = rows.find((r) => r.fullName === selected) ?? null;

  return (
    <section className="space-y-3">
      <SectionTitle>
        Repository explorer <ProvenanceBadge kind="OBSERVED" />
      </SectionTitle>
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["all", "All"],
            ["started", "Launched 2026"],
            ["maintained", "Maintained"],
            ["revisited", "Revived"],
            ["explored", "Quiet"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setFilter(id);
              setPage(0);
            }}
            className={`border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] ${
              filter === id ? "border-acid bg-acid/15 text-acid" : "border-bone/25"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["recent", "Recent"],
            ["stars", "Stars"],
            ["age", "Age"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setSort(id);
              setPage(0);
            }}
            className={`border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] ${
              sort === id ? "border-bone/50 bg-bone/10" : "border-bone/15 text-bone/60"
            }`}
          >
            Sort · {label}
          </button>
        ))}
      </div>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div>
          <ul className="max-h-[420px] space-y-1 overflow-y-auto border border-bone/15 p-2">
            {pageRows.length === 0 ? (
              <li className="p-3 font-mono text-sm text-bone/55">No repositories in this filter.</li>
            ) : (
              pageRows.map((repo) => (
                <li key={repo.fullName}>
                  <button
                    type="button"
                    onClick={() => setSelected(selected === repo.fullName ? null : repo.fullName)}
                    className={`flex w-full items-start justify-between gap-2 px-3 py-2 text-left ${
                      selected === repo.fullName ? "bg-acid/10 text-acid" : "hover:bg-bone/5"
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-display text-sm font-semibold">
                        {truncateLabel(repo.name, 40)}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-bone/50">
                        {universeStatusLabel(repo.status)}
                        {repo.language ? ` · ${repo.language}` : ""}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-[11px] text-bone/55">★ {repo.stars}</span>
                  </button>
                </li>
              ))
            )}
          </ul>
          {rows.length > REPO_PAGE_SIZE ? (
            <div className="mt-2 flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-bone/60">
              <button
                type="button"
                disabled={pageSafe <= 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="border border-bone/25 px-2 py-1 disabled:opacity-30"
              >
                Prev
              </button>
              <span>
                {pageSafe + 1} / {pageCount} · {rows.length} repos
              </span>
              <button
                type="button"
                disabled={pageSafe >= pageCount - 1}
                onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
                className="border border-bone/25 px-2 py-1 disabled:opacity-30"
              >
                Next
              </button>
            </div>
          ) : null}
        </div>
        <div className="border border-bone/15 p-4">
          {active ? (
            <>
              <p className="break-all font-display text-xl font-bold">
                {truncateLabel(active.fullName, 48)}
              </p>
              <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.12em] text-bone/55">
                {universeStatusLabel(active.status)}
                {active.language ? ` · ${active.language}` : ""}
                {active.stars ? ` · ★ ${active.stars}` : ""}
              </p>
              <dl className="mt-4 space-y-2 font-mono text-xs">
                <Row label="Created" value={active.createdAt.slice(0, 10)} kind="OBSERVED" />
                <Row
                  label="Last push"
                  value={active.pushedAt ? active.pushedAt.slice(0, 10) : "—"}
                  kind="OBSERVED"
                />
              </dl>
              <p className="mt-4 text-sm leading-6 text-bone/80">
                {active.description ?? "No description on this repository."}
              </p>
            </>
          ) : (
            <p className="font-mono text-sm text-bone/55">
              Select a repository to inspect verified metadata.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function ProvenanceBadge({ kind }: { kind: Provenance }) {
  const colors: Record<Provenance, string> = {
    OBSERVED: "border-acid/50 text-acid",
    DERIVED: "border-cobalt/60 text-[#8eb0ff]",
    INTERPRETATION: "border-vermilion/50 text-vermilion",
  };
  return (
    <span
      className={`inline-flex border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.14em] ${colors[kind]}`}
    >
      {kind}
    </span>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="flex flex-wrap items-center gap-2 font-display text-2xl font-bold tracking-tight text-acid sm:text-3xl">
      {children}
    </h2>
  );
}

function StatCard({
  label,
  value,
  kind,
}: {
  label: string;
  value: string;
  kind?: Provenance;
}) {
  return (
    <div className="border border-bone/15 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-bone/55">{label}</p>
        {kind ? <ProvenanceBadge kind={kind} /> : null}
      </div>
      <p className="mt-2 font-display text-3xl font-bold">{value}</p>
    </div>
  );
}

function Row({
  label,
  value,
  kind,
}: {
  label: string;
  value: string;
  kind?: Provenance;
}) {
  return (
    <div className="border-t border-bone/10 pt-2">
      <dt className="flex items-center gap-2 text-bone/50">
        {label}
        {kind ? <ProvenanceBadge kind={kind} /> : null}
      </dt>
      <dd className="mt-1 text-bone">{value}</dd>
    </div>
  );
}

function fmt(value: number | null | undefined): string {
  if (value == null) return "—";
  return formatNumber(value);
}
