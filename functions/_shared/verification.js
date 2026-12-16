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

  const configuredSender = env.EMAIL_FROM || "nikolink@nikotrics.com";
  const senderAddress = configuredSender.match(/<([^<>]+)>/)?.[1]?.trim() || configuredSender.trim();
  const emailResponse = await fetch("https://api.deomail.com/v1/send", {
    method: "POST",
    headers: {
      "X-API-Key": env.DEOMAIL_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: senderAddress,
      to: [email],
      subject: "Your NikoLink verification code",
      text: `Your NikoLink verification code is ${code}. It expires in 5 minutes.`,
      html: `<p>Your NikoLink verification code is: <strong>${code}</strong></p><p>This code expires in 5 minutes.</p>`,
    }),
  });

  if (!emailResponse.ok) {
    const errorText = await emailResponse.text();
    throw new Error(`DeoMail send failed (${emailResponse.status}): ${errorText.slice(0, 500)}`);
  }
}

export function describeEmailDeliveryError(error) {
  const match = error instanceof Error && /^DeoMail send failed \((\d{3})\)/.exec(error.message);
  if (!match) {
    return "Could not contact DeoMail. Check the Cloudflare Worker logs and try again.";
  }

  const status = Number(match[1]);
  if (status === 401) {
    return "DeoMail rejected the API key (401). Check that DEOMAIL_API_KEY contains an active key.";
  }
  if (status === 403) {
    return "DeoMail rejected the sender (403). Verify the sender address and domain in DeoMail.";
  }
  if (status === 400 || status === 422) {
    return `DeoMail rejected the email request (HTTP ${status}). Check the sender format and request fields.`;
  }
  if (status === 429) {
    return "DeoMail rate-limited the request (429). Wait before requesting another code.";
  }

  return `DeoMail returned HTTP ${status}. Check its delivery logs and try again.`;
}
