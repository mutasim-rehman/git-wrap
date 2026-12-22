import { describe, expect, it } from "vitest";
import { circlesOverlap, packCircles } from "@/lib/visual/circlePack";
import { buildWrapReportSnapshot, publicShareRepos } from "@/lib/wrap/snapshot";
import { wrapContributionTotal } from "@/lib/wrap/totals";
import { SHARE_SIZES, type ShareArtifact } from "@/lib/share/types";
import { truncateLabel } from "@/lib/format";
import {
  EDGE_FIXTURES,
  LONG_LOGIN,
  LONG_REPO,
  fixtureHighVolume150Repos,
  fixtureLongNames,
  fixtureNearZeroContributions,
  fixtureNewMidYearUser,
  fixturePrivateShareSafety,
  fixtureSingleRepoMaintainer,
  fixtureZeroContributions,
  fixtureZeroExternalPrs,
} from "./edgeFixtures";

function assertFiniteTotals(wrap: ReturnType<typeof fixtureZeroContributions>) {
  const total = wrapContributionTotal(wrap);
  const snap = buildWrapReportSnapshot(wrap);
  expect(Number.isFinite(total ?? 0)).toBe(true);
  expect(snap.verifiedContributionTotal).toBe(total);
  expect(snap.daySeriesSum).toBe(total);
  expect(wrap.narrative.verifiedTotal).toBe(total);

  const text = JSON.stringify(wrap.narrative);
  expect(text).not.toMatch(/\bNaN\b/);
  expect(text).not.toMatch(/\bInfinity\b/);
  expect(text).not.toMatch(/0×/);
  expect(text).not.toMatch(/Infinity×/);
}

describe("Phase 3 edge cases — narrative & snapshot", () => {
  it("1. new mid-year user: partial-year opening, no YoY multiplier chapter", () => {
    const wrap = fixtureNewMidYearUser();
    assertFiniteTotals(wrap);
    expect(wrap.profile.createdAt.startsWith("2026")).toBe(true);
    expect(wrap.tenureLabel.toLowerCase()).toMatch(/month/);
    const opening = wrap.narrative.chapters.find((c) => c.id === "opening");
    expect(opening?.headline.toLowerCase()).toContain("beginning");
    expect(opening?.support.toLowerCase()).toContain("partial-year");
    expect(wrap.slides).not.toContain("evolution");
    expect(wrap.narrative.chapters.some((c) => c.headlineKey === "yoy-growth")).toBe(false);
    const heroes = wrap.narrative.chapters.flatMap((c) => (c.hero ? [c.hero.value] : []));
    expect(heroes.every((v) => !/∞|Infinity|NaN/i.test(v))).toBe(true);
  });

  it("2a. zero contributions → Quiet Year, empty slides, finite", () => {
    const wrap = fixtureZeroContributions();
    assertFiniteTotals(wrap);
    expect(wrap.emptyYear).toBe(true);
    expect(wrap.archetype.id).toBe("quiet-year");
    expect(wrap.slides).toEqual(["opening", "empty", "finale"]);
    expect(wrap.narrative.openSource).toBeNull();
  });

  it("2b. near-zero (3) → Quiet Year without broken multipliers", () => {
    const wrap = fixtureNearZeroContributions();
    assertFiniteTotals(wrap);
    expect(wrapContributionTotal(wrap)).toBe(3);
    expect(wrap.archetype.id).toBe("quiet-year");
    expect(wrap.archetype.title).toBe("Quiet Year");
    expect(wrap.narrative.chapters.some((c) => c.headlineKey === "yoy-growth")).toBe(false);
    expect(wrap.slides).not.toContain("opensource");
  });

  it("3. 150 repos: packing collision-free & fast; universe capped for explorer", () => {
    const wrap = fixtureHighVolume150Repos();
    assertFiniteTotals(wrap);
    expect(wrap.shipped.originalRepoCount).toBe(150);
    expect(wrap.narrative.universe.length).toBeGreaterThan(20);
    expect(wrap.narrative.universe.length).toBeLessThanOrEqual(120);

    const items = wrap.narrative.universe.slice(0, 40).map((item) => ({
      id: item.fullName,
      weight: Math.max(8, item.stars + 10),
      meta: { name: item.name, status: item.status },
    }));
    const started = performance.now();
    const packed = packCircles({
      items,
      width: 640,
      height: 400,
      seed: "edge-150",
      minR: 14,
      maxR: 48,
      padding: 12,
      gap: 6,
    });
    const elapsed = performance.now() - started;
    expect(elapsed).toBeLessThan(250);
    expect(circlesOverlap(packed, 6)).toBe(false);
  });

  it("4. single-repo maintainer: non-empty slides, adapted archetype, no empty OSS", () => {
    const wrap = fixtureSingleRepoMaintainer();
    assertFiniteTotals(wrap);
    expect(wrap.shipped.originalRepoCount).toBe(1);
    expect(wrap.slides.length).toBeGreaterThanOrEqual(3);
    expect(wrap.slides).toContain("opening");
    expect(wrap.slides).toContain("finale");
    expect(wrap.slides).toContain("identity");
    // Should lean Steady Craft / Flagship / Measured — not Serial Launcher
    expect(wrap.archetype.id).not.toBe("serial-launcher");
    expect(wrap.slides.includes("opensource")).toBe(false);
  });

  it("5. zero external PRs: OSS chapter dynamically omitted", () => {
    const wrap = fixtureZeroExternalPrs();
    assertFiniteTotals(wrap);
    expect(wrap.collaboration.externalPullRequests).toBe(0);
    expect(wrap.narrative.openSource).toBeNull();
    expect(wrap.slides).not.toContain("opensource");
    expect(wrap.narrative.chapters.some((c) => c.headlineKey === "external-oss")).toBe(false);
  });

  it("6. long login + repo names truncate safely for share sizes", () => {
    const wrap = fixtureLongNames();
    assertFiniteTotals(wrap);
    expect(wrap.profile.login).toBe(LONG_LOGIN);
    expect(wrap.narrative.universe.some((u) => u.name === LONG_REPO)).toBe(true);
    expect(truncateLabel(LONG_LOGIN, 28).length).toBeLessThanOrEqual(28);
    expect(truncateLabel(LONG_REPO, 22).length).toBeLessThanOrEqual(22);
    // Share size table stays exact for each format
    expect(SHARE_SIZES.square).toEqual({ width: 1080, height: 1080 });
    expect(SHARE_SIZES.story).toEqual({ width: 1080, height: 1920 });
    expect(SHARE_SIZES.landscape).toEqual({ width: 1200, height: 630 });
  });

  it("7. missing profile fields render without throwing on narrative plan", () => {
    const wrap = EDGE_FIXTURES.missingProfile();
    assertFiniteTotals(wrap);
    expect(wrap.profile.name).toBeNull();
    expect(wrap.profile.bio).toBeNull();
    expect(wrap.profile.location).toBeNull();
    expect(wrap.profile.company).toBeNull();
    expect(wrap.profile.avatarUrl).toContain("avatars.githubusercontent.com");
    expect(wrap.slides.length).toBeGreaterThan(0);
  });

  it("9. private repos never appear in publicShareRepos or share-safe universe", () => {
    const wrap = fixturePrivateShareSafety();
    assertFiniteTotals(wrap);
    const share = publicShareRepos(wrap);
    expect(share.universe.every((u) => !u.fullName.includes("secret"))).toBe(true);
    expect(share.universe.some((u) => u.fullName.includes("public-app"))).toBe(true);
    expect(wrap.narrative.universe.some((u) => u.private)).toBe(true);

    const artifacts: ShareArtifact[] = ["year", "identity", "discovery", "achievement"];
    for (const artifact of artifacts) {
      void artifact;
      const snap = buildWrapReportSnapshot(wrap);
      expect(snap.verifiedContributionTotal).toBe(wrapContributionTotal(wrap));
    }
  });

  it("archetype diversity: fixtures produce distinct primary headlines", () => {
    const a = fixtureNewMidYearUser();
    const b = fixtureZeroExternalPrs();
    const c = fixtureNearZeroContributions();
    const keys = (w: typeof a) =>
      w.narrative.chapters.map((ch) => ch.headlineKey).filter((k) => k !== "opening");
    // Quiet near-zero should not share the same dense discovery set as an active solo builder
    expect(keys(c).length).toBeLessThanOrEqual(keys(b).length);
    expect(a.narrative.chapters[0]?.headline).not.toBe(c.narrative.chapters[0]?.headline);
  });
});
