import { describe, expect, it } from "vitest";
import { assertPrStatusInvariant, breakdownFromSearchItems } from "./pullRequests";

describe("PR status invariant", () => {
  it("omits sampled merged/open/closed beside a complete submitted total", () => {
    const breakdown = breakdownFromSearchItems(49, [
      {
        title: "Fix A",
        state: "closed",
        pull_request: { merged_at: "2026-03-01T00:00:00Z" },
        repository_url: "https://api.github.com/repos/org/a",
        html_url: "https://github.com/org/a/pull/1",
        created_at: "2026-02-01T00:00:00Z",
      },
      {
        title: "Fix B",
        state: "open",
        pull_request: { merged_at: null },
        repository_url: "https://api.github.com/repos/org/b",
        html_url: "https://github.com/org/b/pull/2",
        created_at: "2026-02-02T00:00:00Z",
      },
      {
        title: "Fix C",
        state: "closed",
        pull_request: { merged_at: null },
        repository_url: "https://api.github.com/repos/org/c",
        html_url: "https://github.com/org/c/pull/3",
        created_at: "2026-02-03T00:00:00Z",
      },
    ]);

    expect(breakdown.submitted).toBe(49);
    expect(breakdown.merged).toBeNull();
    expect(breakdown.open).toBeNull();
    expect(breakdown.closed).toBeNull();
    expect(breakdown.complete).toBe(false);
    expect(breakdown.samples.length).toBeGreaterThan(0);
    expect(breakdown.note).toMatch(/omitted|total_count/i);
    expect(assertPrStatusInvariant(breakdown)).toEqual([]);
  });

  it("rejects mixing a complete submitted total with sample state counts", () => {
    const errors = assertPrStatusInvariant({
      submitted: 49,
      merged: 2,
      open: 12,
      closed: 3,
      samples: [],
      source: "search",
      complete: false,
      note: undefined,
    });
    expect(errors.length).toBeGreaterThan(0);
  });

  it("allows a complete GraphQL census when parts sum to submitted", () => {
    const errors = assertPrStatusInvariant({
      submitted: 49,
      merged: 20,
      open: 12,
      closed: 17,
      samples: [],
      source: "graphql",
      complete: true,
    });
    expect(errors).toEqual([]);
  });

  it("flags a complete census whose parts do not sum", () => {
    const errors = assertPrStatusInvariant({
      submitted: 49,
      merged: 2,
      open: 12,
      closed: 3,
      samples: [],
      source: "graphql",
      complete: true,
    });
    expect(errors.some((error) => error.includes("merged+open+closed"))).toBe(true);
  });
});
