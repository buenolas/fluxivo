"use client";

import { WarningCircle } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { StatePanel } from "@/components/product/state-panel";

export default function ProductError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <StatePanel
      action={<Button onClick={reset}>Tentar novamente</Button>}
      description="Não foi possível carregar esta parte do protótipo. Tente novamente; se o problema continuar, volte para Meus Espaços."
      icon={<WarningCircle className="size-7" weight="fill" />}
      key={error.digest ?? error.name}
      state="error"
      title="Algo interrompeu o carregamento"
      titleLevel={1}
    />
  );
}
