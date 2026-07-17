import Link from "next/link";
import { MagnifyingGlass } from "@phosphor-icons/react/dist/ssr";

import { Button } from "@/components/ui/button";
import { StatePanel } from "@/components/product/state-panel";

export default function SpaceNotFound() {
  return (
    <StatePanel
      action={<Button asChild><Link href="/espacos">Voltar para Meus Espaços</Link></Button>}
      description="O Espaço pode ter sido removido da sua lista ou o endereço está incorreto. Nenhum dado foi alterado."
      icon={<MagnifyingGlass className="size-7" weight="bold" />}
      state="empty"
      title="Espaço não encontrado"
      titleLevel={1}
    />
  );
}
