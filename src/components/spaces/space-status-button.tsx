"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArrowCounterClockwise,
  Play,
  Stop,
} from "@phosphor-icons/react";

import { SubmitButton } from "@/components/forms/submit-button";
import {
  transitionSpaceStatusAction,
  type SpaceStatusActionState,
} from "@/features/spaces/actions";
import {
  spaceStatusLabels,
  type SpaceStatus,
} from "@/features/spaces/domain";

const initialState: SpaceStatusActionState = { status: "idle" };

export function SpaceStatusButton({
  currentStatus,
  spaceId,
  status,
}: {
  currentStatus: SpaceStatus;
  spaceId: string;
  status: SpaceStatus;
}) {
  const router = useRouter();
  const action = transitionSpaceStatusAction.bind(null, spaceId, status);
  const [state, formAction] = useActionState(action, initialState);
  const Icon = status === "active"
    ? currentStatus === "planning" ? Play : ArrowCounterClockwise
    : status === "finalized" ? Stop : Archive;
  const label = status === "active" && currentStatus !== "planning"
    ? "Reabrir"
    : spaceStatusLabels[status];

  useEffect(() => {
    if (state.status !== "success" || !state.message) return;
    const params = new URLSearchParams({ sucesso: state.message });
    router.replace(`/espacos/${spaceId}/configuracoes?${params.toString()}`);
  }, [router, spaceId, state.message, state.status]);

  return (
    <form action={formAction}>
      <SubmitButton
        pendingLabel="Atualizando…"
        variant={status === "archived" ? "destructive" : "outline"}
      >
        <Icon aria-hidden="true" /> {label}
      </SubmitButton>
      {state.status === "error" && state.message ? (
        <p className="mt-2 text-xs text-destructive" role="alert">{state.message}</p>
      ) : null}
    </form>
  );
}
