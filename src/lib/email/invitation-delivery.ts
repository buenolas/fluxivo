export type InvitationDeliveryDiagnostic =
  | "configuration"
  | "provider-auth"
  | "provider-rejected"
  | "provider-unavailable"
  | "unknown";

const diagnostics = new Set<InvitationDeliveryDiagnostic>([
  "configuration", "provider-auth", "provider-rejected", "provider-unavailable", "unknown",
]);

export async function invitationDeliveryDiagnostic(error: unknown): Promise<InvitationDeliveryDiagnostic> {
  if (!error || typeof error !== "object" || !("context" in error)) return "unknown";
  const context = error.context;
  if (!(context instanceof Response)) return "unknown";
  try {
    const body = await context.clone().json() as { code?: unknown; diagnostic?: unknown };
    if (typeof body.diagnostic === "string" && diagnostics.has(body.diagnostic as InvitationDeliveryDiagnostic)) {
      return body.diagnostic as InvitationDeliveryDiagnostic;
    }
    if (body.code === "EMAIL_CONFIGURATION_ERROR") return "configuration";
  } catch {
    return "unknown";
  }
  return "unknown";
}

export function invitationDeliveryMessage(diagnostic: InvitationDeliveryDiagnostic) {
  if (diagnostic === "configuration") return "O serviço de e-mail não está configurado neste ambiente.";
  if (diagnostic === "provider-auth") return "O Brevo recusou as credenciais configuradas.";
  if (diagnostic === "provider-rejected") return "O Brevo recusou esta solicitação de envio.";
  if (diagnostic === "provider-unavailable") return "O Brevo está temporariamente indisponível.";
  return "Não foi possível concluir a entrega pelo Brevo.";
}
