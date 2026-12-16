const PASSWORD_ITERATIONS = 100000;
const SESSION_COOKIE = "nikolink_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7;

function bytesToHex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(hex) {
  if (typeof hex !== "string" || hex.length % 2 !== 0 || !/^[0-9a-f]*$/i.test(hex)) {
    return new Uint8Array();
  }
  return Uint8Array.from(hex.match(/.{2}/g) || [], (byte) => parseInt(byte, 16));
}

export async function hashPassword(password, salt) {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: PASSWORD_ITERATIONS, hash: "SHA-256" },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(bits));
}

export function createSalt() {
  return crypto.getRandomValues(new Uint8Array(16));
}

export function secureHexEqual(left, right) {
  const leftBytes = hexToBytes(left);
  const rightBytes = hexToBytes(right);
  if (leftBytes.length !== rightBytes.length || leftBytes.length === 0) return false;
  let difference = 0;
  for (let index = 0; index < leftBytes.length; index += 1) {
    difference |= leftBytes[index] ^ rightBytes[index];
  }
  return difference === 0;
}

export function hasEduDomain(email) {
  const parts = email.trim().split("@");
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (!local || !domain || !domain.includes(".")) return false;
  if (!/^[a-zA-Z0-9._%+-]+$/.test(local) || !/^[a-zA-Z0-9.-]+$/.test(domain)) {
    return false;
  }
  return domain.toLowerCase().split(".").some((label) => label === "edu");
}

export function jsonResponse(data, status = 200, headers = {}) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function readSessionToken(request) {
  const cookieHeader = request.headers.get("Cookie") || "";
  const cookie = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  return cookie ? cookie.slice(SESSION_COOKIE.length + 1) : "";
}

async function hashSessionToken(token) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return bytesToHex(new Uint8Array(digest));
}

function cookieHeader(request, value, maxAge) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${SESSION_COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

export async function createSession(request, db, userId) {
  const tokenBytes = crypto.getRandomValues(new Uint8Array(32));
  const token = btoa(String.fromCharCode(...tokenBytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
  const tokenHash = await hashSessionToken(token);
  const expiresAt = new Date(Date.now() + SESSION_DURATION_SECONDS * 1000).toISOString();

  await db
    .prepare("INSERT INTO nikolink_sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
    .bind(tokenHash, userId, expiresAt)
    .run();

  return cookieHeader(request, token, SESSION_DURATION_SECONDS);
}

export async function getSession(request, db) {
  const token = readSessionToken(request);
  if (!token || !/^[A-Za-z0-9_-]{40,50}$/.test(token)) return null;

  const tokenHash = await hashSessionToken(token);
  return db
    .prepare(
      `SELECT nikolink_users.id, nikolink_users.email,
              nikolink_users.full_name AS fullName,
              nikolink_users.created_at AS createdAt,
              nikolink_profiles.university,
              nikolink_profiles.institution_country AS institutionCountry,
              nikolink_profiles.department,
              nikolink_profiles.date_of_birth AS dateOfBirth,
              nikolink_profiles.phone,
              nikolink_profiles.terms_accepted_at AS termsAcceptedAt
       FROM nikolink_sessions
       JOIN nikolink_users ON nikolink_users.id = nikolink_sessions.user_id
       LEFT JOIN nikolink_profiles ON nikolink_profiles.user_id = nikolink_users.id
       WHERE nikolink_sessions.token_hash = ? AND nikolink_sessions.expires_at > ?`
    )
    .bind(tokenHash, new Date().toISOString())
    .first();
}

export async function revokeSession(request, db) {
  const token = readSessionToken(request);
  if (token && /^[A-Za-z0-9_-]{40,50}$/.test(token)) {
    const tokenHash = await hashSessionToken(token);
    await db.prepare("DELETE FROM nikolink_sessions WHERE token_hash = ?").bind(tokenHash).run();
  }
  return cookieHeader(request, "", 0);
}
