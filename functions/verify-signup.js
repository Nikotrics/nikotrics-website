import {
  hashVerificationCode,
  VERIFICATION_MAX_ATTEMPTS,
  PENDING_REGISTRATION_TTL_MS,
} from "./_shared/verification.js";
import {
  hasEduDomain,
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
  const code = typeof body?.code === "string" ? body.code.trim() : "";
  if (!email || !hasEduDomain(email) || !/^\d{6}$/.test(code)) {
    return jsonResponse({ success: false, error: "Enter the 6-digit code sent to your email." }, 400);
  }

  try {
    const pending = await env.DB
      .prepare("SELECT * FROM nikolink_signup_verifications WHERE email = ?")
      .bind(email)
      .first();
    if (!pending) {
      return jsonResponse({ success: false, error: "Registration expired. Please start again." }, 404);
    }

    const now = Date.now();
    if (Date.parse(pending.created_at) + PENDING_REGISTRATION_TTL_MS <= now) {
      await env.DB
        .prepare("DELETE FROM nikolink_signup_verifications WHERE email = ?")
        .bind(email)
        .run();
      return jsonResponse({ success: false, error: "Registration expired. Please start again." }, 404);
    }
    if (Date.parse(pending.expires_at) <= now) {
      return jsonResponse({ success: false, error: "That code has expired. Request a new code to continue." }, 400);
    }
    if (pending.attempts >= VERIFICATION_MAX_ATTEMPTS) {
      return jsonResponse({ success: false, error: "Too many incorrect attempts. Request a new code." }, 429);
    }

    const codeHash = await hashVerificationCode(code, pending.verification_code_salt);
    if (!secureHexEqual(codeHash, pending.verification_code_hash)) {
      await env.DB
        .prepare(
          "UPDATE nikolink_signup_verifications SET attempts = attempts + 1 WHERE email = ? AND attempts < ?"
        )
        .bind(email, VERIFICATION_MAX_ATTEMPTS)
        .run();
      return jsonResponse({ success: false, error: "The verification code is incorrect." }, 400);
    }

    const existingUser = await env.DB
      .prepare("SELECT id FROM nikolink_users WHERE email = ?")
      .bind(email)
      .first();
    if (existingUser) {
      await env.DB
        .prepare("DELETE FROM nikolink_signup_verifications WHERE email = ?")
        .bind(email)
        .run();
      return jsonResponse({ success: false, error: "An account with this email already exists." }, 409);
    }

    const userId = crypto.randomUUID();
    const verificationCutoff = new Date(Date.now() - PENDING_REGISTRATION_TTL_MS).toISOString();
    const verifiedAt = new Date().toISOString();
    const results = await env.DB.batch([
      env.DB
        .prepare(
          `INSERT INTO nikolink_users (id, email, password_hash, salt, full_name)
           SELECT ?, email, password_hash, salt, full_name FROM nikolink_signup_verifications
           WHERE email = ? AND verification_code_hash = ? AND verification_code_salt = ?
             AND expires_at > ? AND created_at > ? AND attempts < ?`
        )
        .bind(
          userId,
          email,
          pending.verification_code_hash,
          pending.verification_code_salt,
          verifiedAt,
          verificationCutoff,
          VERIFICATION_MAX_ATTEMPTS
        ),
      env.DB
        .prepare(
          `INSERT INTO nikolink_profiles
             (user_id, university, institution_country, department, date_of_birth, phone, terms_accepted_at)
           SELECT ?, university, institution_country, department, date_of_birth, phone, terms_accepted_at
           FROM nikolink_signup_verifications
           WHERE email = ? AND verification_code_hash = ? AND verification_code_salt = ?
             AND expires_at > ? AND created_at > ? AND attempts < ?`
        )
        .bind(
          userId,
          email,
          pending.verification_code_hash,
          pending.verification_code_salt,
          verifiedAt,
          verificationCutoff,
          VERIFICATION_MAX_ATTEMPTS
        ),
      env.DB
        .prepare(
          `DELETE FROM nikolink_signup_verifications
           WHERE email = ? AND verification_code_hash = ? AND verification_code_salt = ?
             AND expires_at > ? AND created_at > ? AND attempts < ?`
        )
        .bind(
          email,
          pending.verification_code_hash,
          pending.verification_code_salt,
          verifiedAt,
          verificationCutoff,
          VERIFICATION_MAX_ATTEMPTS
        ),
    ]);

    if (!results[0]?.meta?.changes) {
      return jsonResponse(
        { success: false, error: "That code is no longer valid. Request a new code to continue." },
        400
      );
    }

    return jsonResponse({ success: true }, 201);
  } catch (error) {
    if (String(error).includes("UNIQUE constraint failed")) {
      await env.DB
        .prepare("DELETE FROM nikolink_signup_verifications WHERE email = ?")
        .bind(email)
        .run();
      return jsonResponse({ success: false, error: "An account with this email already exists." }, 409);
    }
    console.error("Email verification failed:", error);
    return jsonResponse({ success: false, error: "Email verification is temporarily unavailable." }, 500);
  }
}
