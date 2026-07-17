import { escapeHtml } from "./email-templates.ts";

export type AuthEmailAction =
  | "email_change"
  | "invite"
  | "magiclink"
  | "reauthentication"
  | "recovery"
  | "signup";

type AuthEmailData = {
  email_action_type: AuthEmailAction;
  redirect_to: string;
  token: string;
  token_hash: string;
  token_hash_new?: string;
  token_new?: string;
};

type AuthEmailUser = {
  email: string;
  id: string;
  new_email?: string;
};

export type AuthEmailMessage = {
  html: string;
  idempotencySource: string;
  messageKind: string;
  subject: string;
  to: string;
};

function safeRedirect(value: string, fallback: string) {
  try {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return fallback;
    return url.toString();
  } catch {
    return fallback;
  }
}

function verificationUrl(
  supabaseUrl: string,
  tokenHash: string,
  type: Exclude<AuthEmailAction, "reauthentication">,
  redirectTo: string,
) {
  const url = new URL("/auth/v1/verify", supabaseUrl);
  url.searchParams.set("token", tokenHash);
  url.searchParams.set("type", type);
  url.searchParams.set("redirect_to", redirectTo);
  return url.toString();
}

function emailLayout(input: { buttonLabel?: string; description: string; href?: string; title: string }) {
  const action = input.href && input.buttonLabel
    ? `<p style="margin:24px 0"><a href="${escapeHtml(input.href)}" style="display:inline-block;padding:13px 20px;border-radius:999px;background:#126bff;color:#fff;font-weight:700;text-decoration:none">${escapeHtml(input.buttonLabel)}</a></p>`
    : "";

  return `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#f5f9ff;color:#081225;font-family:Arial,sans-serif"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td style="padding:32px 16px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:auto;background:#fff;border:1px solid #d8e5f5;border-radius:20px"><tr><td style="padding:32px"><p style="margin:0;color:#126bff;font-weight:700">FLUXIVO</p><h1 style="margin:16px 0 12px;color:#061b49;font-size:28px">${escapeHtml(input.title)}</h1><p style="line-height:1.6">${input.description}</p>${action}<p style="color:#46566f;font-size:14px;line-height:1.6">Se você não solicitou esta ação, ignore esta mensagem.</p></td></tr></table></td></tr></table></body></html>`;
}

function linkMessage(input: {
  action: Exclude<AuthEmailAction, "reauthentication">;
  buttonLabel: string;
  description: string;
  redirectTo: string;
  subject: string;
  supabaseUrl: string;
  title: string;
  to: string;
  tokenHash: string;
  userId: string;
}) {
  const href = verificationUrl(input.supabaseUrl, input.tokenHash, input.action, input.redirectTo);
  return {
    html: emailLayout({
      buttonLabel: input.buttonLabel,
      description: input.description,
      href,
      title: input.title,
    }),
    idempotencySource: `auth:${input.userId}:${input.action}:${input.tokenHash}`,
    messageKind: `auth.${input.action}`,
    subject: input.subject,
    to: input.to,
  } satisfies AuthEmailMessage;
}

export function buildAuthEmailMessages(input: {
  appUrl: string;
  emailData: AuthEmailData;
  supabaseUrl: string;
  user: AuthEmailUser;
}): AuthEmailMessage[] {
  const { emailData, user } = input;
  const redirectTo = safeRedirect(emailData.redirect_to, input.appUrl);

  if (emailData.email_action_type === "reauthentication") {
    const code = escapeHtml(emailData.token);
    return [{
      html: emailLayout({
        description: `Use o código <strong style="font-size:22px;letter-spacing:4px">${code}</strong> para confirmar que é você.`,
        title: "Confirme sua identidade",
      }),
      idempotencySource: `auth:${user.id}:reauthentication:${emailData.token_hash}`,
      messageKind: "auth.reauthentication",
      subject: "Seu código de confirmação do Fluxivo",
      to: user.email,
    }];
  }

  if (emailData.email_action_type === "email_change") {
    const messages: AuthEmailMessage[] = [];
    if (emailData.token_hash_new) {
      messages.push(linkMessage({
        action: "email_change",
        buttonLabel: "Confirmar no e-mail atual",
        description: "Confirme a alteração usando seu endereço de e-mail atual.",
        redirectTo,
        subject: "Confirme a alteração do seu e-mail no Fluxivo",
        supabaseUrl: input.supabaseUrl,
        title: "Alteração de e-mail",
        to: user.email,
        tokenHash: emailData.token_hash_new,
        userId: user.id,
      }));
    }

    const newEmail = user.new_email;
    const newEmailHash = emailData.token_hash || emailData.token_hash_new;
    if (newEmail && newEmailHash) {
      messages.push(linkMessage({
        action: "email_change",
        buttonLabel: "Confirmar novo e-mail",
        description: "Confirme este endereço como o novo e-mail da sua conta Fluxivo.",
        redirectTo,
        subject: "Confirme seu novo e-mail no Fluxivo",
        supabaseUrl: input.supabaseUrl,
        title: "Confirme seu novo e-mail",
        to: newEmail,
        tokenHash: newEmailHash,
        userId: user.id,
      }));
    }

    if (!messages.length) throw new Error("INVALID_EMAIL_CHANGE_PAYLOAD");
    return messages;
  }

  const content = {
    signup: {
      buttonLabel: "Confirmar e-mail",
      description: "Confirme este endereço para concluir sua conta e começar a organizar seus objetivos.",
      subject: "Confirme seu e-mail no Fluxivo",
      title: "Confirme seu e-mail",
    },
    recovery: {
      buttonLabel: "Criar nova senha",
      description: "Recebemos uma solicitação para redefinir a senha da sua conta Fluxivo.",
      subject: "Redefina sua senha do Fluxivo",
      title: "Redefina sua senha",
    },
    magiclink: {
      buttonLabel: "Entrar no Fluxivo",
      description: "Use este link seguro para entrar na sua conta Fluxivo.",
      subject: "Seu link de acesso ao Fluxivo",
      title: "Entre no Fluxivo",
    },
    invite: {
      buttonLabel: "Aceitar convite",
      description: "Você recebeu um convite de autenticação para acessar o Fluxivo.",
      subject: "Você foi convidado para o Fluxivo",
      title: "Convite para o Fluxivo",
    },
  }[emailData.email_action_type];

  if (!content) throw new Error("UNSUPPORTED_EMAIL_ACTION");
  return [linkMessage({
    action: emailData.email_action_type,
    redirectTo,
    supabaseUrl: input.supabaseUrl,
    to: user.email,
    tokenHash: emailData.token_hash,
    userId: user.id,
    ...content,
  })];
}
