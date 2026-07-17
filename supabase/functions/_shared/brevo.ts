const BREVO_ENDPOINT = "https://api.brevo.com/v3/smtp/email";

declare const Deno: { env: { get: (name: string) => string | undefined } };

export type BrevoEmailInput = {
  html: string;
  idempotencySource: string;
  subject: string;
  tags: string[];
  to: string;
  trackingReference: string;
};

export class BrevoError extends Error {
  constructor(
    readonly code: string,
    readonly status?: number,
  ) {
    super(code);
    this.name = "BrevoError";
  }
}

export async function deterministicUuid(source: string) {
  const digest = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(source)),
  ).slice(0, 16);

  digest[6] = (digest[6] & 0x0f) | 0x40;
  digest[8] = (digest[8] & 0x3f) | 0x80;

  const hex = Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export async function sendBrevoEmail(input: BrevoEmailInput) {
  const apiKey = Deno.env.get("BREVO_API_KEY");
  const from = Deno.env.get("EMAIL_FROM");
  const fromName = Deno.env.get("EMAIL_FROM_NAME") ?? "Fluxivo";

  if (!apiKey || !from) throw new BrevoError("EMAIL_CONFIGURATION_ERROR");

  const idempotencyKey = await deterministicUuid(input.idempotencySource);
  let response: Response;

  try {
    response = await fetch(BREVO_ENDPOINT, {
      method: "POST",
      headers: {
        accept: "application/json",
        "api-key": apiKey,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        sender: { email: from, name: fromName },
        to: [{ email: input.to }],
        subject: input.subject,
        htmlContent: input.html,
        tags: input.tags,
        headers: {
          "Idempotency-Key": idempotencyKey,
          "X-Mailin-custom": input.trackingReference,
        },
      }),
    });
  } catch {
    throw new BrevoError("EMAIL_PROVIDER_UNAVAILABLE");
  }

  const result = await response.json().catch(() => ({})) as { messageId?: unknown };
  if (!response.ok || typeof result.messageId !== "string" || !result.messageId) {
    throw new BrevoError(`BREVO_${response.status}`, response.status);
  }

  return { messageId: result.messageId };
}
