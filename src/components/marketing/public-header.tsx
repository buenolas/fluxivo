import Link from "next/link";

import { BrandLogo } from "@/components/brand/brand-logo";
import { Button } from "@/components/ui/button";

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          aria-label="Fluxivo — página inicial"
          className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
          href="/"
        >
          <span className="sm:hidden">
            <BrandLogo priority variant="symbol-primary" />
          </span>
          <span className="hidden sm:block">
            <BrandLogo className="w-36" priority />
          </span>
        </Link>

        <nav aria-label="Navegação principal" className="flex items-center gap-1 sm:gap-2">
          <div className="mr-3 hidden items-center gap-6 lg:flex">
            <Link
              className="rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              href="/#como-funciona"
            >
              Como funciona
            </Link>
            <Link
              className="rounded-md text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              href="/#o-que-organiza"
            >
              O que você organiza
            </Link>
          </div>
          <Button asChild className="h-10 px-3 sm:px-4" variant="ghost">
            <Link href="/login">Entrar</Link>
          </Button>
          <Button asChild className="h-10 px-3 sm:px-4">
            <Link href="/cadastro">Criar conta</Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}
