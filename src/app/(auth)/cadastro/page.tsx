import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { UserPlus } from "@phosphor-icons/react/dist/ssr";

import { AuthCard } from "@/components/auth/auth-card";
import { AuthForm } from "@/components/auth/auth-form";
import { createAuthSwitchPath, sanitizePostAuthPath } from "@/lib/auth/redirects";
import { getVerifiedClaims } from "@/lib/auth/session";
import { isGoogleAuthEnabled } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Criar conta" };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const nextPath = sanitizePostAuthPath(next);
  const googleAuthEnabled = isGoogleAuthEnabled();
  const claims = await getVerifiedClaims();

  if (claims) redirect(nextPath);

  return (
    <AuthCard
      description="Crie seu perfil para iniciar Espaços ou participar de um convite."
      eyebrow="Sua conta"
      footer={
        <p>
          Já possui uma conta?{" "}
          <Link
            className="font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            href={createAuthSwitchPath("/login", nextPath)}
          >
            Entrar
          </Link>
        </p>
      }
      icon={<UserPlus aria-hidden="true" className="size-6" weight="bold" />}
      title="Comece pelo cadastro"
    >
      <AuthForm googleAuthEnabled={googleAuthEnabled} nextPath={nextPath} variant="signup" />
      <p className="text-xs leading-5 text-muted-foreground">
        Ao criar sua conta, você concorda com os{" "}
        <Link className="font-medium text-foreground underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href="/termos">Termos</Link>{" "}
        e a{" "}
        <Link className="font-medium text-foreground underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href="/privacidade">Privacidade</Link>.
      </p>
    </AuthCard>
  );
}
