import type { WrapData } from "@/lib/types";
import {
  EDGE_FIXTURES,
  fixtureLongNames,
  fixtureNearZeroContributions,
  fixtureZeroContributions,
  LONG_LOGIN,
  LONG_REPO,
} from "./edgeFixtures";

/** Opt-in synthetic wraps for Playwright / local edge harness. */
export function fixturesEnabled(): boolean {
  return process.env.GITWRAP_ALLOW_FIXTURES === "1";
}

/**
 * Map reserved `fixture-*` usernames to synthetic WrapData.
 * Real GitHub is never called for these when fixtures are enabled.
 */
export function wrapFromFixtureUsername(username: string): WrapData | null {
  if (!fixturesEnabled()) return null;
  const key = username.toLowerCase();
  switch (key) {
    case "fixture-quiet":
      return fixtureNearZeroContributions();
    case "fixture-zero":
      return fixtureZeroContributions();
    case "fixture-long": {
      const wrap = fixtureLongNames();
      // Keep a GitHub-valid route username while still stressing long display/repo strings.
      return {
        ...wrap,
        profile: {
          ...wrap.profile,
          login: LONG_LOGIN.slice(0, 39),
          name: LONG_LOGIN,
        },
        narrative: {
          ...wrap.narrative,
          chapters: wrap.narrative.chapters.map((chapter) => ({
            ...chapter,
            support: chapter.support.split(LONG_LOGIN).join(LONG_LOGIN.slice(0, 39)),
          })),
          universe: wrap.narrative.universe.map((item) =>
            item.name === LONG_REPO
              ? item
              : item,
          ),
        },
      };
    }
    case "fixture-private":
      return EDGE_FIXTURES.privateShare();
    case "fixture-new":
      return EDGE_FIXTURES.newMidYear();
    case "fixture-solo":
      return EDGE_FIXTURES.zeroExternal();
    case "fixture-volume":
      return EDGE_FIXTURES.highVolume();
    default:
      return null;
  }
}
