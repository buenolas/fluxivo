export type InvitationEmailInput = {
  eventType: "invitation.created" | "invitation.resent";
  expiresAt: string;
  invitationUrl: string;
  inviterName: string;
  role: "collaborator" | "viewer";
  spaceName: string;
};

export function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;",
  })[character] ?? character);
}

export function buildInvitationEmail(input: InvitationEmailInput) {
  const spaceName = escapeHtml(input.spaceName);
  const inviterName = escapeHtml(input.inviterName);
  const invitationUrl = escapeHtml(input.invitationUrl);
  const role = input.role === "collaborator" ? "Colaborador" : "Visualizador";
  const expiry = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(new Date(input.expiresAt));
  const subject = `${input.eventType === "invitation.resent" ? "Novo convite" : "Convite"} para ${input.spaceName} no Fluxivo`;
  const text = `${input.inviterName} convidou você para participar de ${input.spaceName} como ${role}. O link individual expira em ${expiry}: ${input.invitationUrl}`;
  const html = `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#f5f9ff;color:#081225;font-family:Arial,sans-serif"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td style="padding:32px 16px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:auto;background:#fff;border:1px solid #d8e5f5;border-radius:20px"><tr><td style="padding:32px"><p style="margin:0;color:#126bff;font-weight:700">FLUXIVO</p><h1 style="margin:16px 0 12px;color:#061b49;font-size:28px">Você foi convidado</h1><p style="line-height:1.6">${inviterName} convidou você para participar de <strong>${spaceName}</strong> como <strong>${role}</strong>.</p><p style="margin:24px 0"><a href="${invitationUrl}" style="display:inline-block;padding:13px 20px;border-radius:999px;background:#126bff;color:#fff;font-weight:700;text-decoration:none">Abrir convite</a></p><p style="color:#46566f;font-size:14px;line-height:1.6">Este link é individual, funciona somente para o e-mail convidado e expira em ${escapeHtml(expiry)}. Se você não esperava esta mensagem, ignore-a.</p></td></tr></table></td></tr></table></body></html>`;
  return { html, subject, text };
}

export function buildTransactionalEmail(input: { eventType: string; payload: Record<string, unknown>; actionUrl: string }) {
  const spaceName = String(input.payload.spaceName ?? "seu Espaço");
  const escapedSpace = escapeHtml(spaceName);
  const actionUrl = escapeHtml(input.actionUrl);
  const content = input.eventType === "space.achieved"
    ? { subject: `Objetivo alcançado em ${spaceName}`, title: "Objetivo alcançado", message: `As entradas confirmadas atingiram a meta de <strong>${escapedSpace}</strong>. A finalização continua manual.` }
    : input.eventType === "member.role_changed"
      ? { subject: `Seu papel mudou em ${spaceName}`, title: "Papel atualizado", message: `Seu papel em <strong>${escapedSpace}</strong> agora é <strong>${escapeHtml(String(input.payload.role ?? "atualizado"))}</strong>.` }
      : { subject: `Seu acesso foi removido de ${spaceName}`, title: "Acesso removido", message: `Seu acesso a <strong>${escapedSpace}</strong> foi removido. O histórico financeiro preserva a autoria anterior.` };
  const textMessage = content.message.replace(/<[^>]+>/g, "");
  return {
    subject: content.subject,
    text: `${content.title}. ${textMessage} ${input.actionUrl}`,
    html: `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#f5f9ff;color:#081225;font-family:Arial,sans-serif"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td style="padding:32px 16px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:auto;background:#fff;border:1px solid #d8e5f5;border-radius:20px"><tr><td style="padding:32px"><p style="margin:0;color:#126bff;font-weight:700">FLUXIVO</p><h1 style="margin:16px 0 12px;color:#061b49;font-size:28px">${content.title}</h1><p style="line-height:1.6">${content.message}</p><p style="margin:24px 0"><a href="${actionUrl}" style="display:inline-block;padding:13px 20px;border-radius:999px;background:#126bff;color:#fff;font-weight:700;text-decoration:none">Abrir Fluxivo</a></p></td></tr></table></td></tr></table></body></html>`,
  };
}
