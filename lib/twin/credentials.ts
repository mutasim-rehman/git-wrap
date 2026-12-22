export type GoogleServiceAccount = {
  clientEmail: string;
  privateKey: string;
};

/**
 * Parse Google Service Account credentials from env.
 * Supports:
 * - GOOGLE_SERVICE_ACCOUNT_JSON (raw JSON or base64-encoded JSON)
 * - GOOGLE_SERVICE_ACCOUNT_EMAIL + GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY
 */
export type EnvLike = Record<string, string | undefined>;

export function parseGoogleServiceAccount(
  env: EnvLike = process.env,
): GoogleServiceAccount | null {
  const jsonRaw = env.GOOGLE_SERVICE_ACCOUNT_JSON?.trim();
  if (jsonRaw) {
    const parsed = parseServiceAccountJson(jsonRaw);
    if (parsed) return parsed;
  }

  const email = env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim();
  const privateKeyRaw = env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY;
  if (email && privateKeyRaw) {
    const privateKey = normalizePrivateKey(privateKeyRaw);
    if (privateKey) return { clientEmail: email, privateKey };
  }

  return null;
}

export function parseServiceAccountJson(raw: string): GoogleServiceAccount | null {
  const candidates = [raw];
  // Try base64 decode when it doesn't look like JSON
  if (!raw.trimStart().startsWith("{")) {
    try {
      candidates.push(Buffer.from(raw, "base64").toString("utf8"));
    } catch {
      // ignore
    }
  }

  for (const candidate of candidates) {
    try {
      const obj = JSON.parse(candidate) as Record<string, unknown>;
      const email =
        typeof obj.client_email === "string"
          ? obj.client_email
          : typeof obj.clientEmail === "string"
            ? obj.clientEmail
            : null;
      const keyRaw =
        typeof obj.private_key === "string"
          ? obj.private_key
          : typeof obj.privateKey === "string"
            ? obj.privateKey
            : null;
      if (!email || !keyRaw) continue;
      const privateKey = normalizePrivateKey(keyRaw);
      if (!privateKey) continue;
      return { clientEmail: email, privateKey };
    } catch {
      // try next candidate
    }
  }
  return null;
}

export function normalizePrivateKey(raw: string): string | null {
  let key = raw.trim();
  // Strip surrounding quotes sometimes present in .env files
  if (
    (key.startsWith('"') && key.endsWith('"')) ||
    (key.startsWith("'") && key.endsWith("'"))
  ) {
    key = key.slice(1, -1);
  }
  key = key.replace(/\\n/g, "\n");
  if (!key.includes("BEGIN") || !key.includes("PRIVATE KEY")) return null;
  return key;
}

/** Apps Script Web App transport — preferred when both URL and secret are set. */
export function sheetsWebAppConfigured(env: EnvLike = process.env): boolean {
  return Boolean(
    env.GOOGLE_SHEETS_WEB_APP_URL?.trim() && env.GOOGLE_SHEETS_WEB_APP_SECRET?.trim(),
  );
}

export function sheetsWebAppUrl(env: EnvLike = process.env): string | null {
  return env.GOOGLE_SHEETS_WEB_APP_URL?.trim() || null;
}

export function sheetsWebAppSecret(env: EnvLike = process.env): string | null {
  return env.GOOGLE_SHEETS_WEB_APP_SECRET?.trim() || null;
}

/** True when either the Apps Script Web App or Service Account transport is ready. */
export function sheetsConfigured(env: EnvLike = process.env): boolean {
  if (sheetsWebAppConfigured(env)) return true;
  const spreadsheetId = env.GOOGLE_SHEETS_SPREADSHEET_ID?.trim();
  if (!spreadsheetId) return false;
  return parseGoogleServiceAccount(env) != null;
}

export function sheetsServiceAccountConfigured(env: EnvLike = process.env): boolean {
  const spreadsheetId = env.GOOGLE_SHEETS_SPREADSHEET_ID?.trim();
  if (!spreadsheetId) return false;
  return parseGoogleServiceAccount(env) != null;
}

export function sheetsTabName(env: EnvLike = process.env): string {
  return env.GOOGLE_SHEETS_TAB_NAME?.trim() || "Profiles";
}

export function sheetsSpreadsheetId(env: EnvLike = process.env): string | null {
  return env.GOOGLE_SHEETS_SPREADSHEET_ID?.trim() || null;
}
