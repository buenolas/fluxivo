import Link from "next/link";
import { Compass } from "@phosphor-icons/react/dist/ssr";

import { Button } from "@/components/ui/button";
import { StatePanel } from "@/components/product/state-panel";

export default function ProductNotFound() {
  return (
    <StatePanel
      action={<Button asChild><Link href="/espacos">Voltar para Meus Espaços</Link></Button>}
      description="O endereço não corresponde a uma tela disponível neste protótipo. Volte para a lista e escolha um caminho válido."
      icon={<Compass className="size-7" weight="fill" />}
      state="empty"
      title="Página não encontrada"
      titleLevel={1}
    />
  );
}
