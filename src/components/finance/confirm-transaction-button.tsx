"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Check } from "@phosphor-icons/react";

import { SubmitButton } from "@/components/forms/submit-button";
import {
  confirmTransactionAction,
  type TransactionConfirmationState,
} from "@/features/finance/actions";

const initialState: TransactionConfirmationState = { status: "idle" };

export function ConfirmTransactionButton({
  spaceId,
  transactionId,
}: {
  spaceId: string;
  transactionId: string;
}) {
  const router = useRouter();
  const action = confirmTransactionAction.bind(null, spaceId, transactionId);
  const [state, formAction] = useActionState(action, initialState);

  useEffect(() => {
    if (state.status !== "success" || !state.message) return;
    const params = new URLSearchParams({ sucesso: state.message });
    router.replace(`/espacos/${spaceId}/movimentacoes?${params.toString()}`);
  }, [router, spaceId, state.message, state.status]);

  return (
    <form action={formAction}>
      <SubmitButton pendingLabel="Confirmando…" variant="outline">
        <Check aria-hidden="true" /> Confirmar
      </SubmitButton>
      {state.status === "error" && state.message ? (
        <p className="mt-2 text-xs text-destructive" role="alert">{state.message}</p>
      ) : null}
    </form>
  );
}
