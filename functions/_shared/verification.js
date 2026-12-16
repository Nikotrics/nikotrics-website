import { hashPassword } from "./auth.js";

export const VERIFICATION_CODE_TTL_MS = 5 * 60 * 1000;
export const VERIFICATION_RESEND_DELAY_MS = 60 * 1000;
export const VERIFICATION_MAX_ATTEMPTS = 5;
export const PENDING_REGISTRATION_TTL_MS = 24 * 60 * 60 * 1000;

export function createVerificationCode() {
  const value = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
  return String(value).padStart(6, "0");
}

export function createVerificationSalt() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");
}

export async function hashVerificationCode(code, saltHex) {
  if (!/^[0-9a-f]{32}$/i.test(saltHex)) {
    throw new Error("Invalid verification-code salt.");
  }
  const salt = Uint8Array.from(
    saltHex.match(/.{2}/g),
    (byte) => parseInt(byte, 16)
  );
  return hashPassword(code, salt);
}

export async function sendVerificationCode(env, email, code) {
  if (!env.DEOMAIL_API_KEY) {
    throw new Error("Email delivery is missing the DEOMAIL_API_KEY configuration.");
  }

  const emailResponse = await fetch("https://api.deomail.com/v1/send", {
    method: "POST",
    headers: {
      "X-API-Key": env.DEOMAIL_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM || "nikolink@nikotrics.com",
      to: [email],
      subject: "Your NikoLink Verification Code",
      text: `Your Nikolink verification code is ${code}. It expires in 5 minutes. If you did not request this, you can ignore this email.`,
      html: `<p>Your Nikolink verification code is <strong>${code}</strong>.</p><p>It expires in 5 minutes. If you did not request this, you can ignore this email.</p>`,
    }),
  });

  if (!emailResponse.ok) {
    const errorText = await emailResponse.text();
    throw new Error(`DeoMail send failed (${emailResponse.status}): ${errorText.slice(0, 500)}`);
  }
}
