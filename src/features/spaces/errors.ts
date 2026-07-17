const domainMessages: Record<string, string> = {
  UNAUTHENTICATED: "Sua sessão expirou. Entre novamente para continuar.",
  FORBIDDEN: "Você não tem permissão para realizar esta ação.",
  SPACE_READ_ONLY: "Este Espaço está somente leitura. Reabra-o antes de alterar dados.",
  LAST_OWNER: "Promova outra pessoa antes de remover ou rebaixar o último Responsável.",
  INVITATION_EXPIRED: "Este convite expirou. Peça um novo link ao Responsável.",
  INVITATION_REVOKED: "Este convite foi revogado e não pode mais ser usado.",
  INVITATION_EMAIL_MISMATCH: "Entre com a conta que recebeu este convite.",
  CURRENCY_LOCKED: "A moeda não pode ser alterada depois da primeira movimentação.",
  INVALID_STATUS_TRANSITION: "Essa mudança de status não é permitida no estado atual.",
  CONFLICT: "A ação entrou em conflito com o estado atual. Atualize a página e tente novamente.",
  VALIDATION_ERROR: "Revise os dados informados e tente novamente.",
  BUDGET_ITEM_REQUIRED: "Toda saída precisa estar vinculada a um item de orçamento ativo.",
  CROSS_SPACE_REFERENCE: "Uma referência pertence a outro Espaço e foi bloqueada.",
  ONLY_OWNER_CAN_CONFIRM: "Somente um Responsável pode confirmar movimentações.",
  PLANNING_REQUIRES_PLANNED_TRANSACTION: "Durante o Planejamento, movimentações devem permanecer como Previstas.",
  INVALID_TRANSACTION_STATUS_TRANSITION: "Essa mudança de status da movimentação não é permitida.",
  CANCELLED_TRANSACTION_READ_ONLY: "Uma movimentação cancelada não pode mais ser alterada.",
  ATTACHMENT_INVALID: "O comprovante é inválido ou não corresponde ao arquivo enviado.",
};

export function domainErrorMessage(error: unknown, fallback: string) {
  const message =
    typeof error === "object" && error && "message" in error
      ? String(error.message)
      : "";

  const code = Object.keys(domainMessages).find((candidate) =>
    message.includes(candidate),
  );

  return code ? domainMessages[code] : fallback;
}
