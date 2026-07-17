import type { Metadata } from "next";

import { PublicFooter } from "@/components/marketing/public-footer";
import { PublicHeader } from "@/components/marketing/public-header";

export const metadata: Metadata = {
  title: {
    default: "Fluxivo — objetivos financeiros compartilhados",
    template: "%s | Fluxivo",
  },
  description: "Planeje metas, contribuições e gastos de objetivos em grupo com clareza para todos.",
};

export default function PublicLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <PublicHeader />
      <main className="flex-1" id="conteudo-principal">
        {children}
      </main>
      <PublicFooter />
    </div>
  );
}
