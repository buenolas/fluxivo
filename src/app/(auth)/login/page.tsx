import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignIn } from "@phosphor-icons/react/dist/ssr";

import { AuthCard } from "@/components/auth/auth-card";
import type { AuthFeedbackValue } from "@/components/auth/auth-feedback";
import { AuthForm } from "@/components/auth/auth-form";
import { createAuthSwitchPath, sanitizePostAuthPath } from "@/lib/auth/redirects";
import { getVerifiedClaims } from "@/lib/auth/session";
import { isGoogleAuthEnabled } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Entrar" };

function getFeedback(status?: string, error?: string): AuthFeedbackValue | undefined {
  if (status === "sessao-encerrada") {
    return { tone: "success", title: "Sessão encerrada", message: "Você saiu de todos os dispositivos conectados." };
  }
  if (status === "senha-atualizada") {
    return { tone: "success", title: "Senha atualizada", message: "Entre novamente usando sua nova senha." };
  }
  if (error === "callback-invalido") {
    return { tone: "error", title: "Não foi possível concluir o acesso", message: "O link expirou ou não é válido. Inicie o acesso novamente." };
  }
  return undefined;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; status?: string; erro?: string }>;
}) {
  const params = await searchParams;
  const nextPath = sanitizePostAuthPath(params.next);
  const googleAuthEnabled = isGoogleAuthEnabled();
  const claims = await getVerifiedClaims();

  if (claims) redirect(nextPath);

  return (
    <AuthCard
      description={
        googleAuthEnabled
          ? "Use seu e-mail e senha ou continue com sua conta Google."
          : "Use seu e-mail e senha. O acesso com Google não está disponível neste ambiente."
      }
      eyebrow="Boas-vindas"
      footer={
        <p>
          Ainda não tem uma conta?{" "}
          <Link
            className="font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            href={createAuthSwitchPath("/cadastro", nextPath)}
          >
            Criar uma conta
          </Link>
        </p>
      }
      icon={<SignIn aria-hidden="true" className="size-6" weight="bold" />}
      title="Entre no Fluxivo"
    >
      <AuthForm
        googleAuthEnabled={googleAuthEnabled}
        initialFeedback={getFeedback(params.status, params.erro)}
        nextPath={nextPath}
        variant="login"
      />
      <div className="text-right">
        <Link className="rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" href="/recuperar-senha">
          Esqueci minha senha
        </Link>
      </div>
    </AuthCard>
  );
}
