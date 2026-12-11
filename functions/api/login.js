const ITERATIONS = 100000;

function hexToBytes(hex) {
  const clean = hex.trim();
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < clean.length; i += 2) {
    bytes[i / 2] = parseInt(clean.slice(i, i + 2), 16);
  }
  return bytes;
}

function bytesToHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function hashPassword(password, saltBytes) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: saltBytes,
      iterations: ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    256
  );

  return bytesToHex(bits);
}

function constantTimeEqualHex(aHex, bHex) {
  if (typeof aHex !== "string" || typeof bHex !== "string") return false;
  if (aHex.length !== bHex.length) return false;
  let diff = 0;
  for (let i = 0; i < aHex.length; i++) {
    diff |= aHex.charCodeAt(i) ^ bHex.charCodeAt(i);
  }
  return diff === 0;
}

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const email = String(body.email || "").toLowerCase().trim();
    const password = String(body.password || "");

    if (!email || !password) {
      return Response.json(
        { ok: false, error: "Email and password are required." },
        { status: 400 }
      );
    }

    const user = await env.DB.prepare(
      `SELECT id, email, password_hash, salt, full_name, university, phone
       FROM users
       WHERE email = ?`
    )
      .bind(email)
      .first();

    if (!user || !user.password_hash || !user.salt) {
      return Response.json(
        { ok: false, error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const saltBytes = hexToBytes(user.salt);
    const candidateHash = await hashPassword(password, saltBytes);
    const isValid = constantTimeEqualHex(candidateHash, user.password_hash);

    if (!isValid) {
      return Response.json(
        { ok: false, error: "Invalid email or password." },
        { status: 401 }
      );
    }

    return Response.json({
      ok: true,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        university: user.university,
        phone: user.phone,
      },
    });
  } catch (err) {
    return Response.json(
      { ok: false, error: "Server error during login." },
      { status: 500 }
    );
  }
}