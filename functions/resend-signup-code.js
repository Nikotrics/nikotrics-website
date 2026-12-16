import {
  createVerificationCode,
  createVerificationSalt,
  hashVerificationCode,
  PENDING_REGISTRATION_TTL_MS,
  sendVerificationCode,
  VERIFICATION_CODE_TTL_MS,
  VERIFICATION_RESEND_DELAY_MS,
} from "./_shared/verification.js";
import { hasEduDomain, jsonResponse, readJson } from "./_shared/auth.js";

export async function onRequestPost({ request, env }) {
  if (!env.DB) {
    return jsonResponse({ success: false, error: "Authentication database is not configured." }, 500);
  }
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
    return jsonResponse(
      { success: false, error: "Email verification is not configured. Set the RESEND_API_KEY Cloudflare secret and ensure EMAIL_FROM is configured." },
      500
    );
  }

  const body = await readJson(request);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email || !hasEduDomain(email)) {
    return jsonResponse({ success: false, error: "Enter a valid educational email address." }, 400);
  }

  try {
    const pending = await env.DB
      .prepare("SELECT created_at, last_sent_at FROM nikolink_signup_verifications WHERE email = ?")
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

    const retryAfter = VERIFICATION_RESEND_DELAY_MS - (now - Date.parse(pending.last_sent_at));
    if (retryAfter > 0) {
      return jsonResponse(
        { success: false, error: `Please wait ${Math.ceil(retryAfter / 1000)} seconds before requesting another code.` },
        429
      );
    }

    const code = createVerificationCode();
    const codeSalt = createVerificationSalt();
    const codeHash = await hashVerificationCode(code, codeSalt);
    const sentAt = new Date(now).toISOString();
    const expiresAt = new Date(now + VERIFICATION_CODE_TTL_MS).toISOString();
    await env.DB
      .prepare(
        `UPDATE nikolink_signup_verifications
         SET verification_code_hash = ?, verification_code_salt = ?, expires_at = ?, last_sent_at = ?, attempts = 0
         WHERE email = ?`
      )
      .bind(codeHash, codeSalt, expiresAt, sentAt, email)
      .run();

    await sendVerificationCode(env, email, code);
    return jsonResponse({ success: true, message: "A new verification code has been sent." });
  } catch (error) {
    console.error("Verification code resend failed:", error);
    return jsonResponse({ success: false, error: "We couldn't send a new code. Please try again later." }, 502);
  }
}
