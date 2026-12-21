import { describe, expect, it } from "vitest";
import { isValidUsername, parseYear } from "./validate";

describe("username validation", () => {
  it("accepts real GitHub logins and rejects junk", () => {
    expect(isValidUsername("mutasim-rehman")).toBe(true);
    expect(isValidUsername("@sindresorhus")).toBe(true);
    expect(isValidUsername("nonexistent user")).toBe(false);
    expect(isValidUsername("-bad")).toBe(false);
  });

  it("defaults unknown years to 2026", () => {
    expect(parseYear("2025")).toBe(2025);
    expect(parseYear("1999")).toBe(2026);
    expect(parseYear("2026;drop")).toBe(2026);
  });

  it("rejects path and host injection in a username", () => {
    expect(isValidUsername("../admin")).toBe(false);
    expect(isValidUsername("octocat/repo")).toBe(false);
    expect(isValidUsername("https://evil.example")).toBe(false);
    expect(isValidUsername("user\u0000name")).toBe(false);
    expect(isValidUsername("%2e%2e")).toBe(false);
  });
});
