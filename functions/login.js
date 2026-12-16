import {
  createSession,
  hashPassword,
  jsonResponse,
  readJson,
  secureHexEqual,
} from "./_shared/auth.js";

export async function onRequestPost({ request, env }) {
  if (!env.DB) {
    return jsonResponse({ success: false, error: "Authentication database is not configured." }, 500);
  }

  const body = await readJson(request);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!email || !password || email.length > 254 || password.length > 1024) {
    return jsonResponse({ success: false, error: "Email and password are required." }, 400);
  }

  try {
    const user = await env.DB
      .prepare("SELECT id, email, password_hash, salt FROM nikolink_users WHERE email = ?")
      .bind(email)
      .first();
    const saltIsValid = user && typeof user.salt === "string" && /^[a-f0-9]{32}$/i.test(user.salt);
    const salt = saltIsValid
      ? Uint8Array.from(user.salt.match(/.{2}/g), (byte) => parseInt(byte, 16))
      : new Uint8Array(16);
    const candidateHash = await hashPassword(password, salt);
    const isValid = saltIsValid && secureHexEqual(candidateHash, user.password_hash);

    if (!isValid) {
      return jsonResponse({ success: false, error: "Incorrect email or password." }, 401);
    }

    const setCookie = await createSession(request, env.DB, user.id);
    return jsonResponse(
      { success: true },
      200,
      { "Set-Cookie": setCookie }
    );
  } catch (error) {
    console.error("Authentication sign-in failed:", error);
    return jsonResponse({ success: false, error: "Sign-in is temporarily unavailable." }, 500);
  }
}
