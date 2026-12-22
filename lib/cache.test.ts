import { afterEach, describe, expect, it } from "vitest";
import { cacheClear, cacheGet, cacheSet, cacheSize, setCacheLimit, singleflight } from "./cache";

afterEach(() => {
  cacheClear();
  setCacheLimit(400);
});

describe("bounded cache", () => {
  it("evicts the least recently used entry", () => {
    setCacheLimit(2);
    cacheSet("a", 1, 10_000);
    cacheSet("b", 2, 10_000);
    expect(cacheGet("a")?.value).toBe(1);
    cacheSet("c", 3, 10_000);
    expect(cacheGet("b")).toBeUndefined();
    expect(cacheGet("a")?.value).toBe(1);
    expect(cacheGet("c")?.value).toBe(3);
    expect(cacheSize()).toBe(2);
  });

  it("returns a stale value inside the revalidate window and drops it after", () => {
    cacheSet("k", "value", -50, 10_000);
    expect(cacheGet("k")).toEqual({ value: "value", state: "stale" });
    cacheSet("gone", "value", -50, -10);
    expect(cacheGet("gone")).toBeUndefined();
  });
});

describe("singleflight", () => {
  it("shares one in-flight promise for the same key", async () => {
    let calls = 0;
    const run = () =>
      new Promise<number>((resolve) => {
        calls += 1;
        setTimeout(() => resolve(calls), 15);
      });
    const [first, second] = await Promise.all([singleflight("wrap:dev", run), singleflight("wrap:dev", run)]);
    expect(first).toBe(1);
    expect(second).toBe(1);
    expect(calls).toBe(1);
  });
});
