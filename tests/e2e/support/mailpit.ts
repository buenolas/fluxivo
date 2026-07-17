const DEFAULT_MAILPIT_URL = "http://127.0.0.1:54324";
const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost"]);

type MailpitAddress = {
  Address: string;
  Name: string;
};

type MailpitMessageSummary = {
  Created: string;
  ID: string;
  Subject: string;
  To: MailpitAddress[];
};

type MailpitSearchResponse = {
  messages: MailpitMessageSummary[];
};

type MailpitMessage = {
  HTML: string;
  ID: string;
  Subject: string;
  Text: string;
  To: MailpitAddress[];
};

type WaitForAuthEmailOptions = {
  after: number;
  recipient: string;
  subject: string;
  timeoutMs?: number;
};

function getMailpitUrl() {
  const candidate = new URL(process.env.FLUXIVO_MAILPIT_URL ?? DEFAULT_MAILPIT_URL);

  if (candidate.protocol !== "http:" || !LOOPBACK_HOSTS.has(candidate.hostname)) {
    throw new Error("FLUXIVO_MAILPIT_URL deve apontar para uma instância HTTP local do Mailpit.");
  }

  return candidate;
}

async function requestMailpit<T>(path: string): Promise<T> {
  const url = new URL(path, getMailpitUrl());
  const response = await fetch(url, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(5_000),
  });

  if (!response.ok) {
    throw new Error(`Mailpit respondeu ${response.status} ao consultar ${url.pathname}.`);
  }

  return (await response.json()) as T;
}

function decodeHtmlAttribute(value: string) {
  return value
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#34;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">");
}

export function extractLocalSupabaseVerificationUrl(message: Pick<MailpitMessage, "HTML" | "Text">) {
  const content = `${message.HTML}\n${message.Text}`;
  const candidates = content.match(/https?:\/\/[^\s"'<>]+/gu) ?? [];

  for (const candidate of candidates) {
    let url: URL;

    try {
      url = new URL(decodeHtmlAttribute(candidate));
    } catch {
      continue;
    }

    if (
      url.protocol === "http:" &&
      LOOPBACK_HOSTS.has(url.hostname) &&
      url.pathname === "/auth/v1/verify" &&
      url.searchParams.has("token") &&
      url.searchParams.has("type") &&
      url.searchParams.has("redirect_to")
    ) {
      return url.toString();
    }
  }

  throw new Error("O e-mail do Mailpit não contém um link local de verificação do Supabase.");
}

export async function waitForAuthEmail({
  after,
  recipient,
  subject,
  timeoutMs = 20_000,
}: WaitForAuthEmailOptions) {
  const deadline = Date.now() + timeoutMs;
  const normalizedRecipient = recipient.toLocaleLowerCase("en-US");
  const query = encodeURIComponent(`to:"${recipient}"`);

  while (Date.now() < deadline) {
    const result = await requestMailpit<MailpitSearchResponse>(
      `/api/v1/search?query=${query}&limit=20`,
    );
    const summary = result.messages.find(
      (message) =>
        message.Subject === subject &&
        Date.parse(message.Created) >= after &&
        message.To.some(
          ({ Address }) => Address.toLocaleLowerCase("en-US") === normalizedRecipient,
        ),
    );

    if (summary) {
      return requestMailpit<MailpitMessage>(
        `/api/v1/message/${encodeURIComponent(summary.ID)}`,
      );
    }

    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  throw new Error(
    `O Mailpit não recebeu "${subject}" para ${recipient} em ${timeoutMs} ms.`,
  );
}
