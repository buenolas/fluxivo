"use client";

import { useActionState } from "react";
import { Copy, EnvelopeSimple } from "@phosphor-icons/react";

import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  resendInvitationAction,
  type InvitationActionState,
} from "@/features/spaces/actions";

const initialInvitationState: InvitationActionState = { status: "idle" };

export function ResendInvitationButton({ spaceId, invitationId }: { spaceId: string; invitationId: string }) {
  const action = resendInvitationAction.bind(null, spaceId, invitationId);
  const [state, formAction] = useActionState(action, initialInvitationState);

  async function copyLink() {
    if (state.invitationUrl) await navigator.clipboard.writeText(state.invitationUrl);
  }

  return (
    <div className="space-y-2">
      <form action={formAction}>
        <SubmitButton pendingLabel="Gerando…" size="sm" variant="outline"><EnvelopeSimple aria-hidden="true" /> Reenviar</SubmitButton>
      </form>
      {state.message ? <p className={`text-xs ${state.status === "error" || state.emailDelivered === false ? "text-destructive" : "text-success"}`} role="status">{state.message}</p> : null}
      {state.invitationUrl ? (
        <div className="flex gap-2">
          <Input aria-label="Novo link do convite" className="h-9" readOnly value={state.invitationUrl} />
          <Button aria-label="Copiar novo link" onClick={copyLink} size="icon" type="button" variant="outline"><Copy aria-hidden="true" /></Button>
        </div>
      ) : null}
    </div>
  );
}
