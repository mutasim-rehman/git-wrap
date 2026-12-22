import { AsyncLocalStorage } from "node:async_hooks";

export type ApiBudget = {
  apiCalls: number;
  searchCalls: number;
  graphqlCalls: number;
  restCalls: number;
  calendarCalls: number;
};

const storage = new AsyncLocalStorage<ApiBudget>();
let searchPausedUntil = 0;

export function createBudget(): ApiBudget {
  return { apiCalls: 0, searchCalls: 0, graphqlCalls: 0, restCalls: 0, calendarCalls: 0 };
}

export function runWithBudget<T>(budget: ApiBudget, fn: () => Promise<T>): Promise<T> {
  return storage.run(budget, fn);
}

export function noteApiCall(kind: "search" | "graphql" | "rest" | "calendar"): void {
  const budget = storage.getStore();
  if (!budget) return;
  budget.apiCalls += 1;
  if (kind === "search") budget.searchCalls += 1;
  if (kind === "graphql") budget.graphqlCalls += 1;
  if (kind === "rest") budget.restCalls += 1;
  if (kind === "calendar") budget.calendarCalls += 1;
}

export function noteFromUrl(url: string): void {
  if (url.includes("/search/")) noteApiCall("search");
  else if (url.includes("/graphql")) noteApiCall("graphql");
  else if (url.includes("/contributions")) noteApiCall("calendar");
  else noteApiCall("rest");
}

export function pauseSearchUntil(when: Date): void {
  searchPausedUntil = Math.max(searchPausedUntil, when.getTime());
}

export function isSearchPaused(now = Date.now()): boolean {
  return now < searchPausedUntil;
}

export function resetSearchPause(): void {
  searchPausedUntil = 0;
}
