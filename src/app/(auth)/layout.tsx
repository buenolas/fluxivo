import type { Metadata } from "next";

import { AuthShell } from "@/components/auth/auth-shell";

export const metadata: Metadata = {
  title: {
    default: "Acessar | Fluxivo",
    template: "%s | Fluxivo",
  },
  description: "Acesse com segurança sua conta Fluxivo.",
  robots: { index: false, follow: false },
};

export default function AuthLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <AuthShell>{children}</AuthShell>;
}
