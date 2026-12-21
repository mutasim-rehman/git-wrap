type Entry<T> = {
  value: T;
  freshUntil: number;
  staleUntil: number;
};

const store = new Map<string, Entry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();

let maxEntries = 400;

export const WRAP_TTL_MS = 15 * 60 * 1000;
export const WRAP_SWR_MS = 60 * 60 * 1000;

export function setCacheLimit(limit: number): void {
  maxEntries = Math.max(1, limit);
  evict();
}

function evict(): void {
  while (store.size > maxEntries) {
    const oldest = store.keys().next().value;
    if (oldest === undefined) break;
    store.delete(oldest);
  }
}

function touch<T>(key: string, entry: Entry<T>): void {
  store.delete(key);
  store.set(key, entry);
  evict();
}

export function cacheGet<T>(
  key: string,
  now = Date.now(),
): { value: T; state: "fresh" | "stale" } | undefined {
  const hit = store.get(key) as Entry<T> | undefined;
  if (!hit) return undefined;
  if (now > hit.staleUntil) {
    store.delete(key);
    return undefined;
  }
  touch(key, hit);
  return { value: hit.value, state: now <= hit.freshUntil ? "fresh" : "stale" };
}

export function cacheSet<T>(key: string, value: T, ttlMs: number, swrMs = WRAP_SWR_MS): void {
  const now = Date.now();
  touch(key, { value, freshUntil: now + ttlMs, staleUntil: now + ttlMs + swrMs });
}

export function cacheClear(): void {
  store.clear();
}

export function cacheSize(): number {
  return store.size;
}

/** Concurrent callers for the same key share one in-flight promise. */
export function singleflight<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const existing = inflight.get(key) as Promise<T> | undefined;
  if (existing) return existing;
  const promise = fn().finally(() => {
    if (inflight.get(key) === promise) inflight.delete(key);
  });
  inflight.set(key, promise);
  return promise;
}
