import { createSign } from "node:crypto";
import {
  parseGoogleServiceAccount,
  sheetsConfigured,
  sheetsServiceAccountConfigured,
  sheetsSpreadsheetId,
  sheetsTabName,
  sheetsWebAppConfigured,
  sheetsWebAppSecret,
  sheetsWebAppUrl,
  type EnvLike,
  type GoogleServiceAccount,
} from "./credentials";
import { TWIN_SHEET_HEADERS, type TwinProfile } from "./types";

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SHEETS_SCOPE = "https://www.googleapis.com/auth/spreadsheets";
const TOKEN_TTL_MS = 50 * 60 * 1000;
const READ_CACHE_TTL_MS = 300_000;
const WEB_APP_CONTENT_TYPE = "text/plain;charset=utf-8";

type TokenCache = { token: string; expiresAt: number };
type RowsCache = {
  rows: TwinProfile[];
  expiresAt: number;
  /** When set, cache only covers this year (Apps Script list). */
  yearScope?: number;
};

let tokenCache: TokenCache | null = null;
let rowsCache: RowsCache | null = null;

/** Test helpers — reset in-memory caches between cases. */
export function resetSheetsCaches() {
  tokenCache = null;
  rowsCache = null;
}

function base64url(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input) : input;
  return buf
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

/** Strip a secret from error detail text so it never surfaces to callers. */
function redactSecret(detail: string, secret: string | null | undefined): string {
  if (!secret || !detail) return detail;
  return detail.split(secret).join("[redacted]");
}

function sheetsTransportError(
  prefix: string,
  status: number,
  detail?: string,
  secret?: string | null,
): Error {
  const safe = redactSecret((detail ?? "").slice(0, 200), secret);
  return new Error(`${prefix} (${status})${safe ? `: ${safe}` : ""}`);
}

export async function getSheetsAccessToken(
  account: GoogleServiceAccount,
  now = Date.now(),
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  if (tokenCache && tokenCache.expiresAt > now + 60_000) {
    return tokenCache.token;
  }

  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const iat = Math.floor(now / 1000);
  const claim = base64url(
    JSON.stringify({
      iss: account.clientEmail,
      scope: SHEETS_SCOPE,
      aud: TOKEN_URL,
      exp: iat + 3600,
      iat,
    }),
  );
  const unsigned = `${header}.${claim}`;
  const signer = createSign("RSA-SHA256");
  signer.update(unsigned);
  signer.end();
  const signature = base64url(signer.sign(account.privateKey));
  const assertion = `${unsigned}.${signature}`;

  const res = await fetchImpl(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Google OAuth token failed (${res.status}): ${text.slice(0, 200)}`);
  }
  const json = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!json.access_token) throw new Error("Google OAuth response missing access_token");
  const ttl = Math.min(TOKEN_TTL_MS, ((json.expires_in ?? 3600) - 60) * 1000);
  tokenCache = { token: json.access_token, expiresAt: now + Math.max(60_000, ttl) };
  return json.access_token;
}

function encodeA1(tab: string, range: string): string {
  const safe = `'${tab.replace(/'/g, "''")}'`;
  return encodeURIComponent(`${safe}!${range}`);
}

async function sheetsValuesGet(
  spreadsheetId: string,
  tab: string,
  range: string,
  token: string,
  fetchImpl: typeof fetch = fetch,
): Promise<string[][]> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeA1(tab, range)}`;
  const res = await fetchImpl(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Sheets get failed (${res.status}): ${text.slice(0, 200)}`);
  }
  const json = (await res.json()) as { values?: string[][] };
  return json.values ?? [];
}

async function sheetsValuesUpdate(
  spreadsheetId: string,
  tab: string,
  range: string,
  values: string[][],
  token: string,
  fetchImpl: typeof fetch = fetch,
): Promise<void> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeA1(tab, range)}?valueInputOption=RAW`;
  const res = await fetchImpl(url, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ values }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Sheets update failed (${res.status}): ${text.slice(0, 200)}`);
  }
}

async function sheetsValuesAppend(
  spreadsheetId: string,
  tab: string,
  values: string[][],
  token: string,
  fetchImpl: typeof fetch = fetch,
): Promise<void> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeA1(tab, "A:R")}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`;
  const res = await fetchImpl(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ values }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Sheets append failed (${res.status}): ${text.slice(0, 200)}`);
  }
}

export function profileToRow(profile: TwinProfile): string[] {
  return [
    profile.username,
    String(profile.year),
    profile.displayName,
    profile.avatarUrl,
    profile.updatedAt,
    String(profile.totalContributions),
    String(profile.activeDays),
    String(profile.longestStreak),
    String(profile.peakWeekContributions),
    String(profile.reposCreated),
    String(profile.activeRepos),
    String(profile.submittedPrs),
    profile.archetypeId,
    profile.archetypeName,
    JSON.stringify(profile.topLanguages),
    JSON.stringify(profile.monthlyVector),
    JSON.stringify(profile.weekdayVector),
    String(profile.prRatio),
  ];
}

function parseJsonObject(raw: string | undefined): Record<string, number> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      const n = typeof v === "number" ? v : Number(v);
      if (Number.isFinite(n) && n >= 0) out[k] = n;
    }
    return out;
  } catch {
    return {};
  }
}

function parseJsonNumberArray(raw: string | undefined, length: number): number[] {
  const zeros = () => Array.from({ length }, () => 0);
  if (!raw) return zeros();
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return zeros();
    const nums = parsed.map((v) => {
      const n = typeof v === "number" ? v : Number(v);
      return Number.isFinite(n) && n >= 0 ? n : 0;
    });
    if (nums.length === length) return nums;
    const out = zeros();
    for (let i = 0; i < Math.min(length, nums.length); i++) out[i] = nums[i]!;
    return out;
  } catch {
    return zeros();
  }
}

export function rowToProfile(row: string[]): TwinProfile | null {
  const username = (row[0] ?? "").trim().toLowerCase();
  const year = Number(row[1]);
  if (!username || !Number.isFinite(year)) return null;
  return {
    username,
    year,
    displayName: (row[2] ?? username).trim() || username,
    avatarUrl: (row[3] ?? "").trim(),
    updatedAt: (row[4] ?? "").trim() || new Date(0).toISOString(),
    totalContributions: Math.max(0, Number(row[5]) || 0),
    activeDays: Math.max(0, Number(row[6]) || 0),
    longestStreak: Math.max(0, Number(row[7]) || 0),
    peakWeekContributions: Math.max(0, Number(row[8]) || 0),
    reposCreated: Math.max(0, Number(row[9]) || 0),
    activeRepos: Math.max(0, Number(row[10]) || 0),
    submittedPrs: Math.max(0, Number(row[11]) || 0),
    archetypeId: (row[12] ?? "").trim(),
    archetypeName: (row[13] ?? "").trim(),
    topLanguages: parseJsonObject(row[14]),
    monthlyVector: parseJsonNumberArray(row[15], 12),
    weekdayVector: parseJsonNumberArray(row[16], 7),
    prRatio: Math.min(1, Math.max(0, Number(row[17]) || 0)),
  };
}

export type SheetsClientOptions = {
  env?: EnvLike;
  fetchImpl?: typeof fetch;
  now?: number;
};

/** True when either Apps Script Web App or Service Account Sheets transport is configured. */
export function isSheetsConfigured(env: EnvLike = process.env): boolean {
  return sheetsConfigured(env);
}

/** @deprecated Prefer isSheetsConfigured — kept for existing call sites. */
export function isSheetsReady(env: EnvLike = process.env): boolean {
  return isSheetsConfigured(env);
}

type WebAppListResponse = {
  ok?: boolean;
  rows?: string[][];
  error?: string;
};

type WebAppUpsertResponse = {
  ok?: boolean;
  error?: string;
};

async function listProfilesViaWebApp(
  year: number,
  options: SheetsClientOptions,
): Promise<TwinProfile[]> {
  const env = options.env ?? process.env;
  const fetchImpl = options.fetchImpl ?? fetch;
  const url = sheetsWebAppUrl(env);
  const secret = sheetsWebAppSecret(env);
  if (!url || !secret) {
    throw new Error("Google Sheets Web App is not configured");
  }

  const res = await fetchImpl(url, {
    method: "POST",
    redirect: "follow",
    headers: { "Content-Type": WEB_APP_CONTENT_TYPE },
    body: JSON.stringify({ secret, action: "list", year }),
  });

  let data: WebAppListResponse | null = null;
  try {
    data = (await res.json()) as WebAppListResponse;
  } catch {
    data = null;
  }

  if (!res.ok || !data?.ok) {
    throw sheetsTransportError(
      "Sheets Web App list failed",
      res.status,
      data?.error ?? (res.ok ? "response not ok" : undefined),
      secret,
    );
  }

  const profiles: TwinProfile[] = [];
  for (const row of data.rows ?? []) {
    const profile = rowToProfile(row);
    if (profile) profiles.push(profile);
  }
  return profiles.filter((p) => p.year === year);
}

async function upsertProfileViaWebApp(
  profile: TwinProfile,
  options: SheetsClientOptions,
): Promise<"updated" | "appended"> {
  const env = options.env ?? process.env;
  const fetchImpl = options.fetchImpl ?? fetch;
  const url = sheetsWebAppUrl(env);
  const secret = sheetsWebAppSecret(env);
  if (!url || !secret) {
    throw new Error("Google Sheets Web App is not configured");
  }

  const targetUser = profile.username.toLowerCase();
  const row = profileToRow({ ...profile, username: targetUser });

  const res = await fetchImpl(url, {
    method: "POST",
    redirect: "follow",
    headers: { "Content-Type": WEB_APP_CONTENT_TYPE },
    body: JSON.stringify({ secret, action: "upsert", row }),
  });

  let data: WebAppUpsertResponse | null = null;
  try {
    data = (await res.json()) as WebAppUpsertResponse;
  } catch {
    data = null;
  }

  if (!res.ok || !data?.ok) {
    throw sheetsTransportError(
      "Sheets Web App upsert failed",
      res.status,
      data?.error ?? (res.ok ? "response not ok" : undefined),
      secret,
    );
  }

  rowsCache = null;
  // Apps Script upsert is opaque — treat success as an in-place update.
  return "updated";
}

async function listProfilesViaServiceAccount(
  year: number,
  options: SheetsClientOptions,
): Promise<TwinProfile[]> {
  const env = options.env ?? process.env;
  const fetchImpl = options.fetchImpl ?? fetch;
  const now = options.now ?? Date.now();
  const spreadsheetId = sheetsSpreadsheetId(env);
  const account = parseGoogleServiceAccount(env);
  if (!spreadsheetId || !account) {
    throw new Error("Google Sheets is not configured");
  }

  const token = await getSheetsAccessToken(account, now, fetchImpl);
  const tab = sheetsTabName(env);
  const values = await sheetsValuesGet(spreadsheetId, tab, "A2:R", token, fetchImpl);
  const profiles: TwinProfile[] = [];
  for (const row of values) {
    const profile = rowToProfile(row);
    if (profile) profiles.push(profile);
  }
  rowsCache = { rows: profiles, expiresAt: now + READ_CACHE_TTL_MS };
  return profiles.filter((p) => p.year === year);
}

async function upsertProfileViaServiceAccount(
  profile: TwinProfile,
  options: SheetsClientOptions,
): Promise<"updated" | "appended"> {
  const env = options.env ?? process.env;
  const fetchImpl = options.fetchImpl ?? fetch;
  const now = options.now ?? Date.now();
  const spreadsheetId = sheetsSpreadsheetId(env);
  const account = parseGoogleServiceAccount(env);
  if (!spreadsheetId || !account) {
    throw new Error("Google Sheets is not configured");
  }

  const token = await getSheetsAccessToken(account, now, fetchImpl);
  const tab = sheetsTabName(env);
  const values = await sheetsValuesGet(spreadsheetId, tab, "A2:R", token, fetchImpl);

  const targetUser = profile.username.toLowerCase();
  let matchIndex = -1;
  for (let i = 0; i < values.length; i++) {
    const row = values[i]!;
    const user = (row[0] ?? "").trim().toLowerCase();
    const year = Number(row[1]);
    if (user === targetUser && year === profile.year) {
      matchIndex = i;
      break;
    }
  }

  const row = profileToRow({ ...profile, username: targetUser });
  // Ensure header presence is assumed (A1:R1 already created). Row index in sheet = matchIndex + 2
  if (matchIndex >= 0) {
    const sheetRow = matchIndex + 2;
    await sheetsValuesUpdate(
      spreadsheetId,
      tab,
      `A${sheetRow}:R${sheetRow}`,
      [row],
      token,
      fetchImpl,
    );
    rowsCache = null;
    return "updated";
  }

  // If sheet is completely empty (no header consumed), still append data row —
  // headers are already created per product setup.
  void TWIN_SHEET_HEADERS;
  await sheetsValuesAppend(spreadsheetId, tab, [row], token, fetchImpl);
  rowsCache = null;
  return "appended";
}

export async function listTwinProfiles(
  year: number,
  options: SheetsClientOptions = {},
): Promise<TwinProfile[]> {
  const env = options.env ?? process.env;
  const now = options.now ?? Date.now();

  if (!isSheetsConfigured(env)) {
    throw new Error("Google Sheets is not configured");
  }

  if (rowsCache && rowsCache.expiresAt > now) {
    if (rowsCache.yearScope == null || rowsCache.yearScope === year) {
      return rowsCache.rows.filter((p) => p.year === year);
    }
  }

  if (sheetsWebAppConfigured(env)) {
    const profiles = await listProfilesViaWebApp(year, options);
    rowsCache = { rows: profiles, expiresAt: now + READ_CACHE_TTL_MS, yearScope: year };
    return profiles;
  }

  if (!sheetsServiceAccountConfigured(env)) {
    throw new Error("Google Sheets is not configured");
  }

  return listProfilesViaServiceAccount(year, options);
}

/**
 * Upsert by (lowercase username, year). Updates in place when found; otherwise appends.
 * Invalidates the read cache after a successful write.
 * Prefers Apps Script Web App when configured; otherwise Service Account REST.
 */
export async function upsertTwinProfile(
  profile: TwinProfile,
  options: SheetsClientOptions = {},
): Promise<"updated" | "appended"> {
  const env = options.env ?? process.env;

  if (!isSheetsConfigured(env)) {
    throw new Error("Google Sheets is not configured");
  }

  if (sheetsWebAppConfigured(env)) {
    return upsertProfileViaWebApp(profile, options);
  }

  if (!sheetsServiceAccountConfigured(env)) {
    throw new Error("Google Sheets is not configured");
  }

  return upsertProfileViaServiceAccount(profile, options);
}

/** Fire-and-forget safe upsert used by /api/wrap — never throws to caller. */
export async function tryUpsertTwinProfile(profile: TwinProfile): Promise<void> {
  if (!isSheetsConfigured()) return;
  try {
    await upsertTwinProfile(profile);
  } catch {
    // Swallow — wrap generation must never fail because of Sheets.
  }
}
