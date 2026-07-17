"use client";

import { WarningCircle } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";

export default function PublicError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="mx-auto flex min-h-[55vh] w-full max-w-2xl items-center px-4 py-16 sm:px-6" role="alert">
      <div className="w-full rounded-2xl border border-destructive/25 bg-destructive/5 p-6 text-center sm:p-10">
        <span className="mx-auto grid size-12 place-items-center rounded-xl bg-destructive/10 text-destructive">
          <WarningCircle aria-hidden="true" className="size-7" weight="fill" />
        </span>
        <h1 className="mt-5 text-2xl font-bold text-foreground">Não conseguimos abrir esta página</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">Tente carregar novamente. Nenhum dado foi alterado.</p>
        <Button className="mt-6 h-11" onClick={reset} type="button">Tentar novamente</Button>
      </div>
    </section>
  );
}
