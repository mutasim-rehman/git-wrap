import { describe, expect, it, beforeEach } from "vitest";
import {
  normalizePrivateKey,
  parseGoogleServiceAccount,
  parseServiceAccountJson,
  sheetsConfigured,
  sheetsWebAppConfigured,
} from "./credentials";
import {
  cosineSimilarity,
  languageCosine,
  logScaleProximity,
  monthlyShareVector,
  normalizeLanguageWeights,
  normalizeShares,
  ratioProximity,
  weekdayShareVector,
} from "./vectors";
import { findClosestTwin, scoreDimensions, weightedMatchPercent } from "./similarity";
import {
  isSheetsConfigured,
  listTwinProfiles,
  profileToRow,
  resetSheetsCaches,
  rowToProfile,
  upsertTwinProfile,
} from "./sheets";
import {
  resolveCodingTwinFromPool,
  resolveTwinWithFallback,
} from "./service";
import { twinProfileFromWrap } from "./profile";
import type { TwinProfile } from "./types";
import type { WrapData } from "@/lib/types";

function baseProfile(overrides: Partial<TwinProfile> = {}): TwinProfile {
  return {
    username: "alice",
    year: 2026,
    displayName: "Alice",
    avatarUrl: "https://example.com/a.png",
    updatedAt: "2026-12-22T00:00:00.000Z",
    totalContributions: 1000,
    activeDays: 120,
    longestStreak: 14,
    peakWeekContributions: 80,
    reposCreated: 5,
    activeRepos: 8,
    submittedPrs: 40,
    archetypeId: "serial-launcher",
    archetypeName: "Serial Launcher",
    topLanguages: { TypeScript: 0.6, Python: 0.4 },
    monthlyVector: normalizeShares([1, 1, 1, 2, 2, 3, 3, 2, 1, 1, 1, 1]),
    weekdayVector: normalizeShares([1, 2, 2, 2, 2, 1, 0]),
    prRatio: 0.04,
    ...overrides,
  };
}

describe("twin credentials", () => {
  it("parses raw service-account JSON", () => {
    const json = JSON.stringify({
      client_email: "bot@example.iam.gserviceaccount.com",
      private_key:
        "-----BEGIN PRIVATE KEY-----\\nMIIE\\n-----END PRIVATE KEY-----\\n",
    });
    const parsed = parseServiceAccountJson(json);
    expect(parsed?.clientEmail).toBe("bot@example.iam.gserviceaccount.com");
    expect(parsed?.privateKey).toContain("BEGIN PRIVATE KEY");
    expect(parsed?.privateKey).toContain("\n");
  });

  it("parses base64-encoded service-account JSON", () => {
    const raw = JSON.stringify({
      client_email: "bot@example.iam.gserviceaccount.com",
      private_key: "-----BEGIN PRIVATE KEY-----\nABC\n-----END PRIVATE KEY-----\n",
    });
    const b64 = Buffer.from(raw, "utf8").toString("base64");
    const parsed = parseServiceAccountJson(b64);
    expect(parsed?.clientEmail).toContain("bot@");
  });

  it("parses email + private key with literal \\n", () => {
    const env = {
      GOOGLE_SERVICE_ACCOUNT_EMAIL: "bot@example.iam.gserviceaccount.com",
      GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY:
        '"-----BEGIN PRIVATE KEY-----\\nABC\\n-----END PRIVATE KEY-----\\n"',
      GOOGLE_SHEETS_SPREADSHEET_ID: "sheet-123",
    };
    const parsed = parseGoogleServiceAccount(env);
    expect(parsed?.privateKey.split("\n").length).toBeGreaterThan(1);
    expect(sheetsConfigured(env)).toBe(true);
  });

  it("returns null / unconfigured when secrets missing", () => {
    expect(parseGoogleServiceAccount({})).toBeNull();
    expect(sheetsConfigured({})).toBe(false);
    expect(isSheetsConfigured({})).toBe(false);
    expect(sheetsWebAppConfigured({})).toBe(false);
    expect(normalizePrivateKey("not-a-key")).toBeNull();
  });

  it("treats Apps Script Web App URL+secret as configured", () => {
    const env = {
      GOOGLE_SHEETS_WEB_APP_URL: "https://script.google.com/macros/s/abc/exec",
      GOOGLE_SHEETS_WEB_APP_SECRET: "super-secret-value",
    };
    expect(sheetsWebAppConfigured(env)).toBe(true);
    expect(sheetsConfigured(env)).toBe(true);
    expect(isSheetsConfigured(env)).toBe(true);
  });

  it("requires both Web App URL and secret", () => {
    expect(
      sheetsWebAppConfigured({
        GOOGLE_SHEETS_WEB_APP_URL: "https://script.google.com/macros/s/abc/exec",
      }),
    ).toBe(false);
    expect(
      sheetsWebAppConfigured({
        GOOGLE_SHEETS_WEB_APP_SECRET: "only-secret",
      }),
    ).toBe(false);
  });
});

describe("twin vectors", () => {
  it("handles zero and sparse cosine safely", () => {
    expect(cosineSimilarity([0, 0, 0], [0, 0, 0])).toBe(0);
    expect(cosineSimilarity([1, 0, 0], [1, 0, 0])).toBeCloseTo(1);
    expect(cosineSimilarity([1, 0], [0, 1])).toBeCloseTo(0);
    expect(languageCosine({}, {})).toBe(0);
    expect(languageCosine({ TS: 1 }, { TS: 0.5, PY: 0.5 })).toBeGreaterThan(0.5);
  });

  it("normalizes shares and language weights", () => {
    expect(normalizeShares([1, 1, 2])).toEqual([0.25, 0.25, 0.5]);
    expect(normalizeShares([0, 0, 0])).toEqual([0, 0, 0]);
    expect(normalizeLanguageWeights([{ name: "Go", color: null, repos: 1, weight: 2, share: 1 }])).toEqual({
      Go: 1,
    });
  });

  it("builds monthly and weekday vectors from days", () => {
    const days = [
      { date: "2026-01-05", count: 2, level: 1 as const }, // Monday
      { date: "2026-01-06", count: 2, level: 1 as const },
      { date: "2026-06-01", count: 6, level: 2 as const },
    ];
    const months = monthlyShareVector(days);
    expect(months).toHaveLength(12);
    expect(months.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
    expect(months[5]).toBeGreaterThan(months[0]!);

    const weekdays = weekdayShareVector(days);
    expect(weekdays).toHaveLength(7);
    expect(weekdays.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
  });

  it("scores log-scale and ratio proximity", () => {
    expect(logScaleProximity(0, 0)).toBe(1);
    expect(logScaleProximity(0, 10)).toBe(0);
    expect(logScaleProximity(100, 110)).toBeGreaterThan(0.9);
    expect(ratioProximity(0.2, 0.2)).toBe(1);
    expect(ratioProximity(0, 1)).toBe(0);
  });
});

describe("twin matching", () => {
  it("returns null for empty / single-user pools", () => {
    const self = baseProfile();
    expect(findClosestTwin(self, [])).toBeNull();
    expect(findClosestTwin(self, [self])).toBeNull();
    expect(findClosestTwin(self, [baseProfile({ username: "ALICE" })])).toBeNull();
  });

  it("picks the closest real twin and never fabricates", () => {
    const self = baseProfile({ username: "mutasim-rehman" });
    const close = baseProfile({
      username: "twin-a",
      topLanguages: { TypeScript: 0.55, Python: 0.45 },
      totalContributions: 1100,
    });
    const far = baseProfile({
      username: "twin-b",
      archetypeId: "steady-craft",
      archetypeName: "Steady Craft",
      topLanguages: { Rust: 1 },
      monthlyVector: normalizeShares([10, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
      weekdayVector: normalizeShares([0, 0, 0, 0, 0, 0, 10]),
      totalContributions: 5,
      activeDays: 2,
      prRatio: 0.9,
    });
    const result = findClosestTwin(self, [self, close, far]);
    expect(result).not.toBeNull();
    expect(result!.twin.username).toBe("twin-a");
    expect(result!.poolSize).toBe(3);
    expect(result!.twin.matchPercent).toBeGreaterThan(0);
    expect(result!.twin.matchPercent).toBeLessThanOrEqual(100);
    expect(result!.twin.sharedTraits.length).toBeGreaterThan(0);
  });

  it("keeps dimension scores bounded 0..1", () => {
    const a = baseProfile();
    const b = baseProfile({ username: "other" });
    const dims = scoreDimensions(a, b);
    for (const value of Object.values(dims)) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(1);
    }
    expect(weightedMatchPercent(dims)).toBeGreaterThanOrEqual(0);
    expect(weightedMatchPercent(dims)).toBeLessThanOrEqual(100);
  });
});

describe("twin sheet rows + upsert dedupe", () => {
  beforeEach(() => {
    resetSheetsCaches();
  });

  it("round-trips profile rows", () => {
    const profile = baseProfile({ username: "Casey" });
    const row = profileToRow(profile);
    expect(row).toHaveLength(18);
    const back = rowToProfile(row);
    expect(back?.username).toBe("casey");
    expect(back?.year).toBe(2026);
    expect(back?.topLanguages.TypeScript).toBeCloseTo(0.6);
    expect(back?.monthlyVector).toHaveLength(12);
    expect(back?.weekdayVector).toHaveLength(7);
  });

  it("updates existing (username, year) instead of appending", async () => {
    const calls: { method: string; url: string; body?: string }[] = [];
    const existing = profileToRow(baseProfile({ username: "alice", totalContributions: 10 }));
    const fetchImpl: typeof fetch = async (input, init) => {
      const url = String(input);
      const method = (init?.method ?? "GET").toUpperCase();
      calls.push({ method, url, body: typeof init?.body === "string" ? init.body : undefined });

      if (url.includes("oauth2.googleapis.com/token")) {
        return new Response(JSON.stringify({ access_token: "tok", expires_in: 3600 }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (method === "GET" && url.includes("/values/")) {
        return new Response(JSON.stringify({ values: [existing] }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (method === "PUT") {
        return new Response(JSON.stringify({ updatedCells: 18 }), { status: 200 });
      }
      if (method === "POST" && url.includes(":append")) {
        return new Response(JSON.stringify({ updates: {} }), { status: 200 });
      }
      return new Response("unexpected", { status: 500 });
    };

    // Minimal RSA key for JWT signing in getSheetsAccessToken
    const { generateKeyPairSync } = await import("node:crypto");
    const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();

    const env = {
      GOOGLE_SHEETS_SPREADSHEET_ID: "sheet-abc",
      GOOGLE_SHEETS_TAB_NAME: "Profiles",
      GOOGLE_SERVICE_ACCOUNT_EMAIL: "bot@example.iam.gserviceaccount.com",
      GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY: pem,
    };

    const updated = await upsertTwinProfile(
      baseProfile({ username: "Alice", totalContributions: 999 }),
      { env, fetchImpl },
    );
    expect(updated).toBe("updated");
    expect(calls.some((c) => c.method === "PUT")).toBe(true);
    expect(calls.some((c) => c.url.includes(":append"))).toBe(false);

    resetSheetsCaches();
    const appended = await upsertTwinProfile(
      baseProfile({ username: "bob", year: 2026 }),
      { env, fetchImpl },
    );
    expect(appended).toBe("appended");
    expect(calls.some((c) => c.url.includes(":append"))).toBe(true);
  });
});

describe("twin sheets Apps Script Web App transport", () => {
  const WEB_URL = "https://script.google.com/macros/s/demo-deploy/exec";
  const WEB_SECRET = "unit-test-web-app-secret-xyz";

  beforeEach(() => {
    resetSheetsCaches();
  });

  function webEnv(extra: Record<string, string> = {}) {
    return {
      GOOGLE_SHEETS_WEB_APP_URL: WEB_URL,
      GOOGLE_SHEETS_WEB_APP_SECRET: WEB_SECRET,
      ...extra,
    };
  }

  it("lists profiles via Web App POST and filters to year", async () => {
    const row2026 = profileToRow(baseProfile({ username: "alice", year: 2026 }));
    const row2025 = profileToRow(
      baseProfile({ username: "bob", year: 2025, totalContributions: 50 }),
    );
    const calls: { method: string; url: string; headers: Record<string, string>; body?: string }[] =
      [];

    const fetchImpl: typeof fetch = async (input, init) => {
      const headers: Record<string, string> = {};
      const raw = init?.headers;
      if (raw && typeof raw === "object" && !Array.isArray(raw)) {
        for (const [k, v] of Object.entries(raw as Record<string, string>)) {
          headers[k] = v;
        }
      }
      calls.push({
        method: (init?.method ?? "GET").toUpperCase(),
        url: String(input),
        headers,
        body: typeof init?.body === "string" ? init.body : undefined,
      });
      return new Response(
        JSON.stringify({ ok: true, rows: [row2026, row2025] }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    };

    const profiles = await listTwinProfiles(2026, { env: webEnv(), fetchImpl });
    expect(profiles).toHaveLength(1);
    expect(profiles[0]?.username).toBe("alice");
    expect(profiles[0]?.year).toBe(2026);

    expect(calls).toHaveLength(1);
    expect(calls[0]?.method).toBe("POST");
    expect(calls[0]?.url).toBe(WEB_URL);
    expect(calls[0]?.headers["Content-Type"]).toBe("text/plain;charset=utf-8");
    const payload = JSON.parse(calls[0]!.body!);
    expect(payload).toEqual({ secret: WEB_SECRET, action: "list", year: 2026 });
  });

  it("upserts via Web App with profileToRow payload", async () => {
    const profile = baseProfile({ username: "Casey", totalContributions: 42 });
    let capturedBody: string | undefined;
    let capturedHeaders: Record<string, string> = {};
    let redirect: RequestRedirect | undefined;

    const fetchImpl: typeof fetch = async (_input, init) => {
      capturedBody = typeof init?.body === "string" ? init.body : undefined;
      redirect = init?.redirect;
      const raw = init?.headers;
      if (raw && typeof raw === "object" && !Array.isArray(raw)) {
        capturedHeaders = { ...(raw as Record<string, string>) };
      }
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    };

    const result = await upsertTwinProfile(profile, { env: webEnv(), fetchImpl });
    expect(result).toBe("updated");
    expect(redirect).toBe("follow");
    expect(capturedHeaders["Content-Type"]).toBe("text/plain;charset=utf-8");

    const payload = JSON.parse(capturedBody!);
    expect(payload.secret).toBe(WEB_SECRET);
    expect(payload.action).toBe("upsert");
    expect(payload.row).toEqual(profileToRow({ ...profile, username: "casey" }));
  });

  it("prefers Web App over Service Account when both are set", async () => {
    const calls: string[] = [];
    const fetchImpl: typeof fetch = async (input) => {
      calls.push(String(input));
      if (String(input).includes("script.google.com")) {
        return new Response(JSON.stringify({ ok: true, rows: [] }), { status: 200 });
      }
      return new Response("should-not-hit-sa", { status: 500 });
    };

    const { generateKeyPairSync } = await import("node:crypto");
    const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();

    await listTwinProfiles(2026, {
      env: webEnv({
        GOOGLE_SHEETS_SPREADSHEET_ID: "sheet-abc",
        GOOGLE_SERVICE_ACCOUNT_EMAIL: "bot@example.iam.gserviceaccount.com",
        GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY: pem,
      }),
      fetchImpl,
    });

    expect(calls.some((u) => u.includes("script.google.com"))).toBe(true);
    expect(calls.some((u) => u.includes("googleapis.com"))).toBe(false);
  });

  it("throws clear errors without leaking the Web App secret", async () => {
    const fetchImpl: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          ok: false,
          error: `auth failed for secret ${WEB_SECRET}`,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );

    await expect(
      listTwinProfiles(2026, { env: webEnv(), fetchImpl }),
    ).rejects.toThrow(/Sheets Web App list failed/);

    try {
      await listTwinProfiles(2026, { env: webEnv(), fetchImpl });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      expect(message).not.toContain(WEB_SECRET);
      expect(message).toContain("[redacted]");
    }

    const upsertFetch: typeof fetch = async () =>
      new Response(JSON.stringify({ ok: false, error: `bad ${WEB_SECRET}` }), {
        status: 403,
      });

    await expect(
      upsertTwinProfile(baseProfile(), { env: webEnv(), fetchImpl: upsertFetch }),
    ).rejects.toThrow(/Sheets Web App upsert failed/);

    try {
      await upsertTwinProfile(baseProfile(), { env: webEnv(), fetchImpl: upsertFetch });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      expect(message).not.toContain(WEB_SECRET);
    }
  });

  it("throws on non-OK HTTP from Web App list", async () => {
    const fetchImpl: typeof fetch = async () =>
      new Response(JSON.stringify({ ok: false, error: "down" }), { status: 502 });

    await expect(
      listTwinProfiles(2026, { env: webEnv(), fetchImpl }),
    ).rejects.toThrow(/Sheets Web App list failed \(502\)/);
  });
});

describe("sheet-first Coding Twin fast path", () => {
  const WEB_URL = "https://script.google.com/macros/s/fast-path/exec";
  const WEB_SECRET = "fast-path-secret";

  beforeEach(() => {
    resetSheetsCaches();
  });

  function webEnv() {
    return {
      GOOGLE_SHEETS_WEB_APP_URL: WEB_URL,
      GOOGLE_SHEETS_WEB_APP_SECRET: WEB_SECRET,
    };
  }

  it("returns a match from the pool without upserting", async () => {
    const self = baseProfile({ username: "mutasim-rehman", year: 2026 });
    const other = baseProfile({
      username: "shahrs5",
      year: 2026,
      totalContributions: 709,
      topLanguages: { Python: 0.5, "C++": 0.3, HTML: 0.2 },
    });
    const actions: string[] = [];

    const fetchImpl: typeof fetch = async (_input, init) => {
      const body = typeof init?.body === "string" ? JSON.parse(init.body) : {};
      actions.push(String(body.action ?? "unknown"));
      if (body.action === "list") {
        return new Response(
          JSON.stringify({
            ok: true,
            rows: [profileToRow(self), profileToRow(other)],
          }),
          { status: 200 },
        );
      }
      throw new Error(`unexpected action ${body.action}`);
    };

    const result = await resolveCodingTwinFromPool("Mutasim-Rehman", 2026, {
      env: webEnv(),
      fetchImpl,
    });

    expect(result?.status).toBe("matched");
    if (result?.status === "matched") {
      expect(result.twin.username).toBe("shahrs5");
      expect(result.poolSize).toBe(2);
    }
    expect(actions).toEqual(["list"]);
    expect(actions).not.toContain("upsert");
  });

  it("returns early_pool when the user is alone in the year pool", async () => {
    const self = baseProfile({ username: "solo-dev", year: 2026 });
    const fetchImpl: typeof fetch = async (_input, init) => {
      const body = typeof init?.body === "string" ? JSON.parse(init.body) : {};
      expect(body.action).toBe("list");
      return new Response(JSON.stringify({ ok: true, rows: [profileToRow(self)] }), {
        status: 200,
      });
    };

    const result = await resolveCodingTwinFromPool("solo-dev", 2026, {
      env: webEnv(),
      fetchImpl,
    });
    expect(result).toEqual({
      status: "early_pool",
      poolSize: 1,
      methodology: expect.any(String),
    });
  });

  it("returns null when the user is not in the pool (caller should buildWrap)", async () => {
    const other = baseProfile({ username: "someone-else", year: 2026 });
    const fetchImpl: typeof fetch = async () =>
      new Response(JSON.stringify({ ok: true, rows: [profileToRow(other)] }), {
        status: 200,
      });

    const result = await resolveCodingTwinFromPool("mutasim-rehman", 2026, {
      env: webEnv(),
      fetchImpl,
    });
    expect(result).toBeNull();
  });

  it("returns null when Sheets is unconfigured", async () => {
    expect(await resolveCodingTwinFromPool("anyone", 2026, { env: {} })).toBeNull();
  });

  it("resolveTwinWithFallback skips loadWrap on pool hit", async () => {
    const self = baseProfile({ username: "alice", year: 2026 });
    const other = baseProfile({ username: "bob", year: 2026, totalContributions: 900 });
    let loadWrapCalls = 0;
    let upsertCalls = 0;

    const fetchImpl: typeof fetch = async (_input, init) => {
      const body = typeof init?.body === "string" ? JSON.parse(init.body) : {};
      if (body.action === "upsert") {
        upsertCalls += 1;
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }
      return new Response(
        JSON.stringify({ ok: true, rows: [profileToRow(self), profileToRow(other)] }),
        { status: 200 },
      );
    };

    const { result, source } = await resolveTwinWithFallback(
      "alice",
      2026,
      async () => {
        loadWrapCalls += 1;
        throw new Error("buildWrap must not run on pool hit");
      },
      { env: webEnv(), fetchImpl },
    );

    expect(source).toBe("pool");
    expect(result.status).toBe("matched");
    expect(loadWrapCalls).toBe(0);
    expect(upsertCalls).toBe(0);
  });

  it("resolveTwinWithFallback calls loadWrap + upsert when user missing from pool", async () => {
    const other = baseProfile({ username: "bob", year: 2026 });
    let loadWrapCalls = 0;
    const actions: string[] = [];

    const fetchImpl: typeof fetch = async (_input, init) => {
      const body = typeof init?.body === "string" ? JSON.parse(init.body) : {};
      actions.push(String(body.action ?? "unknown"));
      if (body.action === "list") {
        // First list (pool miss check) has only bob; later list after upsert may include alice.
        const includeAlice = actions.filter((a) => a === "upsert").length > 0;
        const rows = [profileToRow(other)];
        if (includeAlice) {
          rows.push(profileToRow(baseProfile({ username: "alice", year: 2026 })));
        }
        return new Response(JSON.stringify({ ok: true, rows }), { status: 200 });
      }
      if (body.action === "upsert") {
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }
      return new Response(JSON.stringify({ ok: false }), { status: 500 });
    };

    const minimalWrap = {
      year: 2026,
      generatedAt: "2026-12-22T00:00:00.000Z",
      dataMode: "public",
      includesPrivate: false,
      limitations: [],
      profile: {
        login: "alice",
        name: "Alice",
        bio: null,
        avatarUrl: "https://example.com/a.png",
        htmlUrl: "https://github.com/alice",
        company: null,
        location: null,
        blog: null,
        createdAt: "2020-01-01T00:00:00Z",
        followers: 1,
        following: 1,
        publicRepos: 1,
      },
      tenureLabel: "6 years",
      contributions: {
        total: 1000,
        source: "public-calendar",
        commits: null,
        pullRequests: null,
        issues: null,
        reviews: null,
        restricted: null,
        days: [{ date: "2026-01-01", count: 10, level: 2 }],
      },
      rhythm: {
        longestStreak: 1,
        currentStreak: 1,
        activeDays: 1,
        totalDays: 1,
        mostProductiveMonth: { month: 1, name: "January", count: 10 },
        peakWeekday: { weekday: 4, name: "Thursday", count: 10 },
        weekendContributions: 0,
        weekdayContributions: 10,
        busiestDay: { date: "2026-01-01", count: 10 },
        monthsActive: 1,
      },
      languages: [{ name: "TypeScript", color: null, repos: 1, weight: 1, share: 1 }],
      shipped: {
        newRepos: [
          {
            name: "pub",
            fullName: "alice/pub",
            description: null,
            htmlUrl: "",
            language: "TypeScript",
            stars: 0,
            forks: 0,
            createdAt: "2026-01-01T00:00:00Z",
            pushedAt: "2026-01-01T00:00:00Z",
            fork: false,
            private: false,
          },
        ],
        topRepos: [],
        totalStars: 0,
        originalRepoCount: 1,
      },
      collaboration: {
        pullRequests: 4,
        mergedPullRequests: null,
        issues: null,
        reviews: null,
        externalPullRequests: null,
        externalRepos: [],
        source: "unavailable",
        pullRequestStatus: {
          submitted: 4,
          merged: null,
          open: null,
          closed: null,
          samples: [],
          source: "unavailable",
          complete: false,
        },
      },
      archetype: {
        id: "serial-launcher",
        title: "Serial Launcher",
        tagline: "",
        rationale: "",
        signals: [],
      },
      achievements: [],
      emptyYear: false,
      slides: ["opening", "finale"],
      narrative: {
        chapters: [],
        slides: ["opening", "finale"],
        claimedHeadlines: [],
        peakWeek: {
          start: "2026-01-01",
          end: "2026-01-07",
          count: 10,
          multipleOfMedian: null,
          drivingRepos: [],
          note: null,
        },
        universe: [],
        openSource: null,
        interest: null,
        identityNarrative: "",
        posterHighlights: [],
        verifiedTotal: 1000,
      },
      intelligence: { projects: { galaxy: [] } },
    } as unknown as WrapData;

    const { result, source } = await resolveTwinWithFallback(
      "alice",
      2026,
      async () => {
        loadWrapCalls += 1;
        return minimalWrap;
      },
      { env: webEnv(), fetchImpl },
    );

    expect(source).toBe("wrap");
    expect(loadWrapCalls).toBe(1);
    expect(actions).toContain("list");
    expect(actions).toContain("upsert");
    expect(result.status).toBe("matched");
  });

  it("resolveTwinWithFallback forces wrap path for fixtures", async () => {
    let loadWrapCalls = 0;
    const { fixtureNearZeroContributions } = await import("@/lib/testing/edgeFixtures");
    const { source } = await resolveTwinWithFallback(
      "fixture-quiet",
      2026,
      async () => {
        loadWrapCalls += 1;
        return fixtureNearZeroContributions();
      },
      {
        isFixture: true,
        env: {},
      },
    );
    expect(source).toBe("wrap");
    expect(loadWrapCalls).toBe(1);
  });
});

describe("twinProfileFromWrap", () => {
  it("extracts public metrics and excludes private repos", () => {
    const wrap = {
      year: 2026,
      generatedAt: "2026-12-22T00:00:00.000Z",
      dataMode: "public",
      includesPrivate: false,
      limitations: [],
      profile: {
        login: "DemoUser",
        name: "Demo",
        bio: null,
        avatarUrl: "https://example.com/a.png",
        htmlUrl: "https://github.com/DemoUser",
        company: null,
        location: null,
        blog: null,
        createdAt: "2020-01-01T00:00:00Z",
        followers: 1,
        following: 1,
        publicRepos: 2,
      },
      tenureLabel: "6 years",
      contributions: {
        total: 10,
        source: "public-calendar",
        commits: null,
        pullRequests: null,
        issues: null,
        reviews: null,
        restricted: null,
        days: [
          { date: "2026-01-01", count: 4, level: 2 },
          { date: "2026-02-01", count: 6, level: 2 },
        ],
      },
      rhythm: {
        longestStreak: 2,
        currentStreak: 1,
        activeDays: 2,
        totalDays: 2,
        mostProductiveMonth: { month: 2, name: "February", count: 6 },
        peakWeekday: { weekday: 0, name: "Sunday", count: 4 },
        weekendContributions: 4,
        weekdayContributions: 6,
        busiestDay: { date: "2026-02-01", count: 6 },
        monthsActive: 2,
      },
      languages: [
        { name: "TypeScript", color: null, repos: 1, weight: 1, share: 1 },
      ],
      shipped: {
        newRepos: [
          {
            name: "pub",
            fullName: "DemoUser/pub",
            description: null,
            htmlUrl: "",
            language: "TypeScript",
            stars: 0,
            forks: 0,
            createdAt: "2026-01-01T00:00:00Z",
            pushedAt: "2026-02-01T00:00:00Z",
            fork: false,
            private: false,
          },
          {
            name: "secret",
            fullName: "DemoUser/secret",
            description: null,
            htmlUrl: "",
            language: "TypeScript",
            stars: 0,
            forks: 0,
            createdAt: "2026-01-01T00:00:00Z",
            pushedAt: "2026-02-01T00:00:00Z",
            fork: false,
            private: true,
          },
        ],
        topRepos: [],
        totalStars: 0,
        originalRepoCount: 2,
      },
      collaboration: {
        pullRequests: 3,
        mergedPullRequests: null,
        issues: null,
        reviews: null,
        externalPullRequests: null,
        externalRepos: [],
        source: "unavailable",
        pullRequestStatus: {
          submitted: 3,
          merged: null,
          open: null,
          closed: null,
          samples: [],
          source: "unavailable",
          complete: false,
        },
      },
      archetype: {
        id: "serial-launcher",
        title: "Serial Launcher",
        tagline: "",
        rationale: "",
        signals: [],
      },
      achievements: [],
      emptyYear: false,
      slides: ["opening", "finale"],
      narrative: {
        chapters: [],
        slides: ["opening", "finale"],
        claimedHeadlines: [],
        peakWeek: {
          start: "2026-02-01",
          end: "2026-02-07",
          count: 6,
          multipleOfMedian: null,
          drivingRepos: [],
          note: null,
        },
        universe: [],
        openSource: null,
        interest: null,
        identityNarrative: "",
        posterHighlights: [],
        verifiedTotal: 10,
      },
      intelligence: {
        projects: { galaxy: [] },
      },
    } as unknown as WrapData;

    const profile = twinProfileFromWrap(wrap);
    expect(profile?.username).toBe("demouser");
    expect(profile?.totalContributions).toBe(10);
    expect(profile?.reposCreated).toBe(1);
    expect(profile?.activeRepos).toBe(1);
    expect(profile?.submittedPrs).toBe(3);
    expect(profile?.peakWeekContributions).toBe(6);
    expect(profile?.topLanguages.TypeScript).toBeCloseTo(1);
  });
});
