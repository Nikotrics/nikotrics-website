import { getSession, jsonResponse } from "./_shared/auth.js";

export async function onRequestGet({ request, env }) {
  if (!env.DB) {
    return jsonResponse({ authenticated: false, error: "Authentication database is not configured." }, 500);
  }

  try {
    const user = await getSession(request, env.DB);
    if (!user) return jsonResponse({ authenticated: false }, 401);
    return jsonResponse({ authenticated: true, user });
  } catch (error) {
    console.error("Authentication session lookup failed:", error);
    return jsonResponse({ authenticated: false, error: "Session lookup is temporarily unavailable." }, 500);
  }
}
