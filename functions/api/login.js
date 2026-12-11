async function hashPassword(password, saltHex) {
  const enc = new TextEncoder();
  const salt = saltHex
    ? new Uint8Array(saltHex.match(/.{1,2}/g).map((b) => parseInt(b, 16)))
    : crypto.getRandomValues(new Uint8Array(16));

  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
    keyMaterial,
    256
  );

  const hashHex = Array.from(new Uint8Array(bits))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  const outSalt = Array.from(salt)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  return { hashHex, saltHex: outSalt };
}

export async function onRequestPost({ request, env }) {
  try {
    const { email, password, fullName, university, phone } = await request.json();

    if (!email || !password || !fullName) {
      return Response.json({ ok: false, error: "Missing required fields" }, { status: 400 });
    }

    const { hashHex, saltHex } = await hashPassword(password);
    const id = crypto.randomUUID();

    await env.DB.prepare(
      `INSERT INTO users (id, email, password_hash, salt, full_name, university, phone)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(id, email.toLowerCase().trim(), hashHex, saltHex, fullName.trim(), university, phone)
      .run();

    return Response.json({ ok: true, id }, { status: 201 });
  } catch (err) {
    if (String(err).includes("UNIQUE")) {
      return Response.json({ ok: false, error: "Email is already registered" }, { status: 409 });
    }
    return Response.json({ ok: false, error: "Server error during signup" }, { status: 500 });
  }
}