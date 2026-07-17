import type { Metadata } from "next";
import Link from "next/link";
import { Key } from "@phosphor-icons/react/dist/ssr";

import { AuthCard } from "@/components/auth/auth-card";
import { AuthForm } from "@/components/auth/auth-form";
import { requireVerifiedClaims } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Recuperar senha" };

export default async function RecoverPasswordPage({ searchParams }: { searchParams: Promise<{ modo?: string }> }) {
  const { modo } = await searchParams;
  const isReset = modo === "redefinir";

  if (isReset) {
    await requireVerifiedClaims("/recuperar-senha?modo=redefinir");
  }

  return (
    <AuthCard
      description={isReset ? "Escolha uma senha nova. Ao concluir, as sessões atuais serão encerradas por segurança." : "Enviaremos um link de redefinição para o e-mail confirmado da conta."}
      eyebrow={isReset ? "Segurança da conta" : "Recuperação"}
      footer={
        <Link className="font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href="/login">
          Voltar ao login
        </Link>
      }
      icon={<Key aria-hidden="true" className="size-6" weight="fill" />}
      title={isReset ? "Defina uma nova senha" : "Recupere seu acesso"}
    >
      <AuthForm variant={isReset ? "reset" : "recovery"} />
    </AuthCard>
  );
}
