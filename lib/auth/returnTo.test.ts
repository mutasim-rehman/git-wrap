import { describe, expect, it } from "vitest";
import { safeReturnPath } from "./returnTo";

describe("safeReturnPath", () => {
  it("keeps same-origin paths", () => {
    expect(safeReturnPath("/wrap/octocat?year=2026")).toBe("/wrap/octocat?year=2026");
  });

  it("rejects off-site targets", () => {
    for (const value of ["//evil.com", "/\\evil.com", "https://evil.com", "/..//evil.com", "", null]) {
      expect(safeReturnPath(value)).toBe("/");
    }
  });
});
