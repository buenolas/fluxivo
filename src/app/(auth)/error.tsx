"use client";

import { WarningCircle } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";

export default function AuthError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="rounded-2xl border border-destructive/25 bg-card p-6 text-center shadow-lg" role="alert">
      <span className="mx-auto grid size-12 place-items-center rounded-xl bg-destructive/10 text-destructive">
        <WarningCircle aria-hidden="true" className="size-7" weight="fill" />
      </span>
      <h1 className="mt-5 text-2xl font-bold text-foreground">Não foi possível abrir esta etapa</h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">Tente novamente. Nenhum dado de acesso foi enviado.</p>
      <Button className="mt-6 h-11" onClick={reset} type="button">Tentar novamente</Button>
    </div>
  );
}
