import type { ReactNode } from "react";
import Link from "next/link";
import { CheckCircle, LockKey, UsersThree } from "@phosphor-icons/react/dist/ssr";

import { BrandLogo } from "@/components/brand/brand-logo";

const assurances = [
  { icon: UsersThree, label: "Um Espaço para cada objetivo em grupo" },
  { icon: CheckCircle, label: "Informações claras para todos os participantes" },
  { icon: LockKey, label: "Acesso e permissões protegidos por padrão" },
];

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-svh bg-muted/25 lg:grid-cols-[minmax(24rem,0.9fr)_minmax(32rem,1.1fr)]">
      <aside className="relative hidden overflow-hidden bg-brand-deep p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <Link
          aria-label="Fluxivo — página inicial"
          className="inline-flex w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-brand-deep"
          href="/"
        >
          <BrandLogo className="w-40" priority variant="white" />
        </Link>

        <div className="relative z-10 max-w-lg py-16">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/60">Objetivos compartilhados</p>
          <h2 className="mt-4 text-4xl font-bold leading-tight tracking-tight xl:text-5xl">
            Todo mundo contribui. Todo mundo acompanha.
          </h2>
          <p className="mt-5 text-base leading-7 text-white/70 xl:text-lg">
            Organize meta, orçamento, contribuições e gastos sem tirar o dinheiro de onde ele já está.
          </p>

          <ul className="mt-9 space-y-4">
            {assurances.map(({ icon: Icon, label }) => (
              <li className="flex items-center gap-3 text-sm text-white/80" key={label}>
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/10">
                  <Icon aria-hidden="true" className="size-5" weight="fill" />
                </span>
                {label}
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs leading-5 text-white/50">Acesso protegido com autenticação segura e confirmação de identidade.</p>
      </aside>

      <div className="flex min-h-svh flex-col">
        <header className="flex h-16 items-center justify-between border-b bg-background px-4 sm:px-6 lg:border-0 lg:bg-transparent">
          <Link
            aria-label="Fluxivo — página inicial"
            className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 lg:hidden"
            href="/"
          >
            <BrandLogo className="w-36" priority />
          </Link>
          <Link
            className="ml-auto rounded-md text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            href="/"
          >
            Voltar ao início
          </Link>
        </header>

        <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6 lg:px-10 lg:py-16" id="conteudo-principal">
          <div className="w-full max-w-md">{children}</div>
        </main>

        <footer className="flex flex-wrap justify-center gap-x-5 gap-y-2 px-4 pb-8 text-xs text-muted-foreground">
          <Link className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href="/privacidade">
            Privacidade
          </Link>
          <Link className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href="/termos">
            Termos
          </Link>
        </footer>
      </div>
    </div>
  );
}
