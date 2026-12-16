import {
  createVerificationCode,
  createVerificationSalt,
  hashVerificationCode,
  PENDING_REGISTRATION_TTL_MS,
  sendVerificationCode,
  VERIFICATION_CODE_TTL_MS,
  VERIFICATION_RESEND_DELAY_MS,
} from "./_shared/verification.js";
import {
  createSalt,
  hasEduDomain,
  hashPassword,
  jsonResponse,
  readJson,
} from "./_shared/auth.js";

function validDateOfBirth(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return false;
  const cutoff = new Date();
  cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 18);
  return date <= cutoff;
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) {
    return jsonResponse({ success: false, error: "Authentication database is not configured." }, 500);
  }

  const body = await readJson(request);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const fullName = typeof body?.fullName === "string" ? body.fullName.trim() : "";
  const department = typeof body?.department === "string" ? body.department.trim() : "";
  const university = typeof body?.university === "string" ? body.university.trim() : "";
  const country = typeof body?.country === "string" ? body.country.trim() : "";
  const dateOfBirth = typeof body?.dateOfBirth === "string" ? body.dateOfBirth : "";
  const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
  const acceptedTerms = body?.acceptedTerms === true;

  if (!email || email.length > 254 || !hasEduDomain(email)) {
    return jsonResponse({ success: false, error: "Enter a valid email with an .edu domain." }, 400);
  }
  if (
    fullName.length < 2 || fullName.length > 120 ||
    !department || department.length > 160 ||
    !university || university.length > 300 ||
    !country || country.length > 100 ||
    !validDateOfBirth(dateOfBirth) ||
    phone.length < 7 || phone.length > 24 || !/^[+0-9(). -]+$/.test(phone)
  ) {
    return jsonResponse({ success: false, error: "Complete all profile details with valid information." }, 400);
  }
  if (!acceptedTerms) {
    return jsonResponse({ success: false, error: "Accept the Terms of Service and Privacy Policy to register." }, 400);
  }
  if (
    password.length < 8 || password.length > 1024 ||
    !/[A-Z]/.test(password) || !/[0-9]/.test(password) || !/[^a-zA-Z0-9]/.test(password)
  ) {
    return jsonResponse({ success: false, error: "Choose a password that meets all the listed requirements." }, 400);
  }
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
    return jsonResponse(
      { success: false, error: "Email verification is not configured. Set the RESEND_API_KEY Cloudflare secret and ensure EMAIL_FROM is configured." },
      500
    );
  }

  try {
    const existingUser = await env.DB
      .prepare("SELECT id FROM nikolink_users WHERE email = ?")
      .bind(email)
      .first();
    if (existingUser) {
      return jsonResponse({ success: false, error: "An account with this email already exists." }, 409);
    }

    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    await env.DB
      .prepare("DELETE FROM nikolink_signup_verifications WHERE created_at <= ?")
      .bind(new Date(now - PENDING_REGISTRATION_TTL_MS).toISOString())
      .run();

    const pending = await env.DB
      .prepare("SELECT last_sent_at FROM nikolink_signup_verifications WHERE email = ?")
      .bind(email)
      .first();
    const retryAfter = pending
      ? VERIFICATION_RESEND_DELAY_MS - (now - Date.parse(pending.last_sent_at))
      : 0;
    if (retryAfter > 0) {
      return jsonResponse(
        { success: false, error: `Please wait ${Math.ceil(retryAfter / 1000)} seconds before requesting another code.` },
        429
      );
    }

    const passwordSalt = createSalt();
    const passwordSaltHex = Array.from(passwordSalt, (byte) => byte.toString(16).padStart(2, "0")).join("");
    const code = createVerificationCode();
    const codeSalt = createVerificationSalt();
    const [passwordHash, codeHash] = await Promise.all([
      hashPassword(password, passwordSalt),
      hashVerificationCode(code, codeSalt),
    ]);
    const termsAcceptedAt = nowIso;
    const expiresAt = new Date(now + VERIFICATION_CODE_TTL_MS).toISOString();

    await env.DB
      .prepare(
        `INSERT INTO nikolink_signup_verifications
           (email, full_name, password_hash, salt, university, institution_country, department,
            date_of_birth, phone, terms_accepted_at, verification_code_hash, verification_code_salt,
            expires_at, last_sent_at, attempts, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
         ON CONFLICT(email) DO UPDATE SET
           full_name = excluded.full_name,
           password_hash = excluded.password_hash,
           salt = excluded.salt,
           university = excluded.university,
           institution_country = excluded.institution_country,
           department = excluded.department,
           date_of_birth = excluded.date_of_birth,
           phone = excluded.phone,
           terms_accepted_at = excluded.terms_accepted_at,
           verification_code_hash = excluded.verification_code_hash,
           verification_code_salt = excluded.verification_code_salt,
           expires_at = excluded.expires_at,
           last_sent_at = excluded.last_sent_at,
           attempts = 0,
           created_at = excluded.created_at`
      )
      .bind(
        email,
        fullName,
        passwordHash,
        passwordSaltHex,
        university,
        country,
        department,
        dateOfBirth,
        phone,
        termsAcceptedAt,
        codeHash,
        codeSalt,
        expiresAt,
        nowIso,
        nowIso
      )
      .run();

    try {
      await sendVerificationCode(env, email, code);
    } catch (error) {
      console.error("Verification email could not be sent:", error);
      await env.DB
        .prepare("DELETE FROM nikolink_signup_verifications WHERE email = ?")
        .bind(email)
        .run();
      return jsonResponse({ success: false, error: "We couldn't send a verification code. Please try again later." }, 502);
    }

    return jsonResponse({ success: true, message: "A 6-digit verification code has been sent. It expires in 5 minutes." }, 202);
  } catch (error) {
    if (String(error).includes("UNIQUE constraint failed")) {
      return jsonResponse({ success: false, error: "An account with this email already exists." }, 409);
    }
    console.error("Authentication sign-up failed:", error);
    return jsonResponse({ success: false, error: "Account creation is temporarily unavailable." }, 500);
  }
}
