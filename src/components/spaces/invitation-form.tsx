"use client";

import { useActionState } from "react";
import { CheckCircle, Copy, EnvelopeSimple, WarningCircle } from "@phosphor-icons/react";

import { SubmitButton } from "@/components/forms/submit-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createInvitationAction,
  type InvitationActionState,
} from "@/features/spaces/actions";

const initialInvitationState: InvitationActionState = { status: "idle" };

export function InvitationForm({ spaceId }: { spaceId: string }) {
  const action = createInvitationAction.bind(null, spaceId);
  const [state, formAction] = useActionState(action, initialInvitationState);

  async function copyLink() {
    if (state.invitationUrl) await navigator.clipboard.writeText(state.invitationUrl);
  }

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_12rem]">
        <div className="space-y-2">
          <Label htmlFor="invitation-email">E-mail da pessoa</Label>
          <Input autoComplete="email" id="invitation-email" name="email" placeholder="pessoa@exemplo.com" required type="email" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="invitation-role">Papel inicial</Label>
          <select className="h-11 w-full rounded-xl border bg-background px-3 text-sm" defaultValue="collaborator" id="invitation-role" name="role">
            <option value="collaborator">Colaborador</option>
            <option value="viewer">Visualizador</option>
          </select>
        </div>
      </div>
      {state.status !== "idle" ? (
        <Alert variant={state.status === "error" || state.emailDelivered === false ? "destructive" : "default"}>
          {state.status === "error" || state.emailDelivered === false ? <WarningCircle aria-hidden="true" /> : <CheckCircle aria-hidden="true" />}
          <AlertTitle>{state.status === "error" ? "Convite não criado" : state.emailDelivered === false ? "Convite criado; e-mail pendente" : "Convite enviado"}</AlertTitle>
          <AlertDescription>{state.message}</AlertDescription>
          {state.invitationUrl ? (
            <div className="mt-3 flex gap-2">
              <Input aria-label="Link individual do convite" readOnly value={state.invitationUrl} />
              <Button aria-label="Copiar link do convite" onClick={copyLink} size="icon" type="button" variant="outline"><Copy aria-hidden="true" /></Button>
            </div>
          ) : null}
        </Alert>
      ) : null}
      <SubmitButton pendingLabel="Criando convite…"><EnvelopeSimple aria-hidden="true" /> Criar convite</SubmitButton>
    </form>
  );
}
