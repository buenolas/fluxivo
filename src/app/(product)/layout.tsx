import type { Metadata } from "next";

import { ProductShell } from "@/components/product/product-shell";
import { listSpaceNavigation } from "@/features/spaces/data";
import { identityFromClaims, requireVerifiedClaims } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: {
    default: "Meus Espaços | Fluxivo",
    template: "%s | Fluxivo",
  },
  description: "Protótipo navegável da área de objetivos compartilhados do Fluxivo.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function ProductLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const claims = await requireVerifiedClaims();
  const spaces = await listSpaceNavigation();
  return <ProductShell identity={identityFromClaims(claims)} spaces={spaces}>{children}</ProductShell>;
}
