import type { WrapData } from "@/lib/types";
import { twinProfileFromWrap } from "./profile";
import {
  isSheetsReady,
  listTwinProfiles,
  upsertTwinProfile,
  type SheetsClientOptions,
} from "./sheets";
import { findClosestTwin } from "./similarity";
import { TWIN_METHODOLOGY, type TwinApiResponse } from "./types";

/**
 * Sheet-first Coding Twin: match from the Profiles pool without GitHub / upsert.
 * Returns null when Sheets is unconfigured, the list fails, or the user is not
 * yet in the year pool — callers should fall back to buildWrap + resolveCodingTwin.
 */
export async function resolveCodingTwinFromPool(
  username: string,
  year: number,
  options: SheetsClientOptions = {},
): Promise<TwinApiResponse | null> {
  const env = options.env ?? process.env;
  if (!isSheetsReady(env)) return null;

  let pool;
  try {
    pool = await listTwinProfiles(year, options);
  } catch {
    return null;
  }

  const key = username.trim().toLowerCase();
  const self = pool.find((profile) => profile.username === key);
  if (!self) return null;

  const result = findClosestTwin(self, pool);
  if (!result) {
    return {
      status: "early_pool",
      poolSize: 1,
      methodology: TWIN_METHODOLOGY,
    };
  }

  return {
    status: "matched",
    twin: result.twin,
    poolSize: result.poolSize,
    methodology: TWIN_METHODOLOGY,
  };
}

export type TwinResolveSource = "pool" | "wrap";

/**
 * Prefer a warm Sheets pool hit; only load a wrap (GitHub) when the user is absent.
 * `isFixture` skips the pool fast path so synthetic usernames keep the wrap flow.
 */
export async function resolveTwinWithFallback(
  username: string,
  year: number,
  loadWrap: () => Promise<WrapData>,
  options: SheetsClientOptions & { isFixture?: boolean } = {},
): Promise<{ result: TwinApiResponse; source: TwinResolveSource }> {
  if (!options.isFixture) {
    const fromPool = await resolveCodingTwinFromPool(username, year, options);
    if (fromPool) return { result: fromPool, source: "pool" };
  }

  const wrap = await loadWrap();
  const result = await resolveCodingTwin({ ...wrap, year }, options);
  return { result, source: "wrap" };
}

/**
 * Upsert the wrap's public twin profile (when Sheets is configured) and
 * return a Coding Twin match against other real profiles for the same year.
 * Never fabricates twins. Never throws for unconfigured / Sheets failures
 * that should surface as status responses.
 */
export async function resolveCodingTwin(
  data: WrapData,
  options: SheetsClientOptions = {},
): Promise<TwinApiResponse> {
  const env = options.env ?? process.env;
  if (!isSheetsReady(env)) {
    return {
      status: "unconfigured",
      poolSize: 0,
      methodology: TWIN_METHODOLOGY,
    };
  }

  const self = twinProfileFromWrap(data);
  if (!self) {
    return {
      status: "unavailable",
      poolSize: 0,
      methodology: TWIN_METHODOLOGY,
      message: "Could not build a public twin profile from this wrap.",
    };
  }

  try {
    await upsertTwinProfile(self, options);
  } catch {
    // Continue to read — a failed upsert should not invent a twin, but we
    // can still try matching against the existing pool.
  }

  let pool;
  try {
    pool = await listTwinProfiles(self.year, options);
  } catch (error) {
    return {
      status: "unavailable",
      poolSize: 0,
      methodology: TWIN_METHODOLOGY,
      message: error instanceof Error ? error.message : "Sheets unavailable",
    };
  }

  // Ensure self is counted even if upsert failed / cache lagged
  const byUser = new Map(pool.map((p) => [p.username, p]));
  byUser.set(self.username, self);
  const yearPool = [...byUser.values()];

  const result = findClosestTwin(self, yearPool);
  if (!result) {
    return {
      status: "early_pool",
      poolSize: 1,
      methodology: TWIN_METHODOLOGY,
    };
  }

  return {
    status: "matched",
    twin: result.twin,
    poolSize: result.poolSize,
    methodology: TWIN_METHODOLOGY,
  };
}
