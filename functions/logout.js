import { jsonResponse, revokeSession } from "./_shared/auth.js";

export async function onRequestPost({ request, env }) {
  if (!env.DB) {
    return jsonResponse({ success: false, error: "Authentication database is not configured." }, 500);
  }

  try {
    const setCookie = await revokeSession(request, env.DB);
    return jsonResponse({ success: true }, 200, { "Set-Cookie": setCookie });
  } catch (error) {
    console.error("Authentication sign-out failed:", error);
    return jsonResponse({ success: false, error: "Sign-out is temporarily unavailable." }, 500);
  }
}
