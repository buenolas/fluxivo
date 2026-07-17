"use client";

import { Compass, MagnifyingGlass } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";

function subscribeToHydration() {
  return () => undefined;
}

export default function RootNotFound() {
  const pathname = usePathname();
  const isHydrated = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  );
  const isMissingSpace = isHydrated && pathname.startsWith("/espacos/");
  const Icon = isMissingSpace ? MagnifyingGlass : Compass;

  return (
    <main className="mx-auto grid min-h-[70vh] w-full max-w-3xl place-items-center px-4 py-16" id="conteudo-principal">
      <Card className="w-full" data-state="not-found">
        <CardHeader>
          <Icon aria-hidden="true" className="mb-3 text-primary" size={32} weight="duotone" />
          <h1 className="text-2xl font-semibold tracking-tight">
            {isMissingSpace ? "Espaço não encontrado" : "Página não encontrada"}
          </h1>
          <CardDescription>
            {isMissingSpace
              ? "O Espaço pode ter saído da sua lista ou o endereço está incorreto. Nenhum dado foi alterado."
              : "Este endereço não existe ou mudou. Volte ao início para continuar com segurança."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href={isMissingSpace ? "/espacos" : "/"}>
              {isMissingSpace ? "Voltar para Meus Espaços" : "Voltar ao início"}
            </Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
