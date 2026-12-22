import { afterEach, describe, expect, it, vi } from "vitest";
import { resetSearchPause } from "./budget";
import { collectExternalRepos } from "./graphql";
import { assertGitHubUrl } from "./http";
import { fetchSearchCollaboration } from "./search";
import { SECURITY_HEADERS } from "@/lib/securityHeaders";

afterEach(() => {
  vi.unstubAllGlobals();
  resetSearchPause();
});

describe("GitHub URL guard", () => {
  it("allows the GitHub API and rejects other hosts", () => {
    expect(assertGitHubUrl("https://api.github.com/users/octocat").hostname).toBe("api.github.com");
    expect(assertGitHubUrl("https://github.com/users/octocat/contributions").hostname).toBe("github.com");
    expect(() => assertGitHubUrl("https://evil.example/users/octocat")).toThrow(/outside GitHub/);
    expect(() => assertGitHubUrl("http://api.github.com/users/octocat")).toThrow(/non-HTTPS/);
    expect(() => assertGitHubUrl("https://api.github.com.evil.example/users/octocat")).toThrow(/outside GitHub/);
  });
});

describe("search budget", () => {
  it("uses at most two Search calls and keeps going when the second fails", async () => {
    const urls: string[] = [];
    vi.stubGlobal("fetch", async (url: string) => {
      urls.push(String(url));
      if (urls.length === 1) {
        return new Response(JSON.stringify({ total_count: 4, items: [] }), {
          status: 200,
          headers: { "x-ratelimit-remaining": "20" },
        });
      }
      return new Response("nope", { status: 500, headers: { "x-ratelimit-remaining": "19" } });
    });
    const result = await fetchSearchCollaboration("octocat", 2026, "2026-01-01", "2026-12-21");
    expect(urls.filter((url) => url.includes("/search/")).length).toBeLessThanOrEqual(2);
    expect(result.pullRequests).toBe(4);
    expect(result.issues).toBeNull();
    expect(result.reviews).toBeNull();
    expect(result.mergedPullRequests).toBeNull();
    expect(result.pullRequestItems).toEqual([]);
    expect(result.failures.length).toBeGreaterThan(0);
  });

  it("does not throw when Search is rate limited", async () => {
    let calls = 0;
    vi.stubGlobal("fetch", async () => {
      calls += 1;
      return new Response(JSON.stringify({ message: "rate limit" }), {
        status: 403,
        headers: {
          "x-ratelimit-remaining": "0",
          "x-ratelimit-reset": String(Math.floor(Date.now() / 1000) + 60),
        },
      });
    });
    const result = await fetchSearchCollaboration("octocat", 2026, "2026-01-01", "2026-12-21");
    expect(result.pullRequests).toBeNull();
    expect(result.failures.length).toBeGreaterThan(0);
    expect(calls).toBe(1);
  });
});

describe("graphql external repositories", () => {
  it("keeps other people's repositories and drops the wrapped user", () => {
    expect(
      collectExternalRepos("Me", [
        {
          contributions: { totalCount: 4 },
          repository: { nameWithOwner: "Me/app", owner: { login: "me" } },
        },
        {
          contributions: { totalCount: 2 },
          repository: { nameWithOwner: "other/lib", owner: { login: "other" } },
        },
        {
          contributions: { totalCount: 0 },
          repository: { nameWithOwner: "other/empty", owner: { login: "other" } },
        },
      ]),
    ).toEqual([{ repo: "other/lib", author: null }]);
  });
});

describe("security headers", () => {
  it("sets content type, referrer, and CSP", () => {
    const keys = SECURITY_HEADERS.map((header) => header.key);
    expect(keys).toContain("Content-Security-Policy");
    expect(keys).toContain("X-Content-Type-Options");
    expect(keys).toContain("Referrer-Policy");
    const csp = SECURITY_HEADERS.find((header) => header.key === "Content-Security-Policy")?.value ?? "";
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
  });
});
