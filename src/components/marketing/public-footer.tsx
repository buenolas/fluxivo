import Link from "next/link";

import { BrandLogo } from "@/components/brand/brand-logo";

const footerLinks = [
  { href: "/privacidade", label: "Privacidade" },
  { href: "/termos", label: "Termos" },
  { href: "/login", label: "Entrar" },
];

export function PublicFooter() {
  return (
    <footer className="border-t bg-muted/30">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-end md:justify-between lg:px-8">
        <div>
          <Link
            aria-label="Fluxivo — página inicial"
            className="inline-flex rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
            href="/"
          >
            <BrandLogo className="w-36" variant="navy" />
          </Link>
          <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
            Objetivos financeiros compartilhados, organizados com clareza.
          </p>
        </div>

        <div className="flex flex-col gap-4 md:items-end">
          <nav aria-label="Links institucionais" className="flex flex-wrap gap-x-5 gap-y-2">
            {footerLinks.map((link) => (
              <Link
                className="rounded-sm text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                href={link.href}
                key={link.href}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <p className="text-xs text-muted-foreground">© 2026 Fluxivo. Versão demonstrativa.</p>
        </div>
      </div>
    </footer>
  );
}
