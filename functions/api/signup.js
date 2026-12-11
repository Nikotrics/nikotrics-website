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

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const email = String(body.email || "").toLowerCase().trim();
    const password = String(body.password || "");
    const fullName = String(body.fullName || "").trim();
    const university = body.university ? String(body.university).trim() : null;
    const phone = body.phone ? String(body.phone).trim() : null;

    if (!email || !password || !fullName) {
      return Response.json(
        { ok: false, error: "Email, password, and full name are required." },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return Response.json(
        { ok: false, error: "Password must be at least 8 characters." },
        { status: 400 }
      );
    }

    const saltBytes = crypto.getRandomValues(new Uint8Array(16));
    const passwordHash = await hashPassword(password, saltBytes);
    const saltHex = bytesToHex(saltBytes);
    const id = crypto.randomUUID();

    await env.DB.prepare(
      `INSERT INTO users (id, email, password_hash, salt, full_name, university, phone)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(id, email, passwordHash, saltHex, fullName, university, phone)
      .run();

    return Response.json(
      {
        ok: true,
        user: {
          id,
          email,
          fullName,
          university,
          phone,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    const msg = String(err);
    if (msg.includes("UNIQUE") || msg.includes("constraint failed")) {
      return Response.json(
        { ok: false, error: "An account with this email already exists." },
        { status: 409 }
      );
    }
    return Response.json(
      { ok: false, error: "Server error during signup." },
      { status: 500 }
    );
  }
}