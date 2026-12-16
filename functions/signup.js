import {
  createSalt,
  createSession,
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

  try {
    const userId = crypto.randomUUID();
    const salt = createSalt();
    const passwordHash = await hashPassword(password, salt);
    const saltHex = Array.from(salt, (byte) => byte.toString(16).padStart(2, "0")).join("");
    const termsAcceptedAt = new Date().toISOString();

    await env.DB.batch([
      env.DB
        .prepare(
          "INSERT INTO nikolink_users (id, email, password_hash, salt, full_name) VALUES (?, ?, ?, ?, ?)"
        )
        .bind(userId, email, passwordHash, saltHex, fullName),
      env.DB
        .prepare(
          `INSERT INTO nikolink_profiles
             (user_id, university, institution_country, department, date_of_birth, phone, terms_accepted_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(userId, university, country, department, dateOfBirth, phone, termsAcceptedAt),
    ]);

    const user = await env.DB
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
         FROM nikolink_users
         JOIN nikolink_profiles ON nikolink_profiles.user_id = nikolink_users.id
         WHERE nikolink_users.id = ?`
      )
      .bind(userId)
      .first();
    if (!user) throw new Error("Created account profile could not be loaded.");

    const setCookie = await createSession(request, env.DB, userId);
    return jsonResponse(
      { success: true, user },
      201,
      { "Set-Cookie": setCookie }
    );
  } catch (error) {
    if (String(error).includes("UNIQUE constraint failed")) {
      return jsonResponse({ success: false, error: "An account with this email already exists." }, 409);
    }
    console.error("Authentication sign-up failed:", error);
    return jsonResponse({ success: false, error: "Account creation is temporarily unavailable." }, 500);
  }
}
