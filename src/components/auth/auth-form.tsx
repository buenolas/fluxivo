"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  EnvelopeSimple,
  Eye,
  EyeSlash,
  GoogleLogo,
  LockKey,
  ShieldCheck,
  User,
} from "@phosphor-icons/react";

import { AuthFeedback, type AuthFeedbackValue } from "@/components/auth/auth-feedback";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { createAuthCallbackUrl, sanitizePostAuthPath } from "@/lib/auth/redirects";
import { hardNavigate } from "@/lib/browser-navigation";
import { createClient } from "@/lib/supabase/client";
import { isGoogleAuthEnabled } from "@/lib/supabase/config";

type AuthFormVariant = "login" | "signup" | "recovery" | "reset";

type AuthFormProps = {
  variant: AuthFormVariant;
  nextPath?: string;
  initialFeedback?: AuthFeedbackValue;
  googleAuthEnabled?: boolean;
};

const PASSWORD_POLICY = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
const REAUTHENTICATION_NONCE = /^\d{6}$/;
const PASSWORD_REQUIREMENTS = "Use no mínimo 8 caracteres, com letra maiúscula, letra minúscula e número.";

const submitLabels: Record<AuthFormVariant, string> = {
  login: "Entrar",
  signup: "Criar conta",
  recovery: "Enviar instruções",
  reset: "Definir nova senha",
};

function readableAuthError(code: string | undefined, context: AuthFormVariant): string {
  if (code === "email_not_confirmed") return "Confirme seu e-mail antes de entrar.";
  if (code === "invalid_credentials") return "E-mail ou senha inválidos.";
  if (code === "weak_password") return PASSWORD_REQUIREMENTS;
  if (code === "same_password") return "A nova senha deve ser diferente da senha atual.";
  if (code === "reauthentication_not_valid") return "O código de confirmação está incorreto. Revise-o e tente novamente.";
  if (code === "otp_expired") return "O código de confirmação expirou. Solicite um novo código.";
  if (code === "reauth_nonce_missing") return "Informe o código de confirmação enviado ao seu e-mail.";
  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit") {
    return "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.";
  }
  if (context === "recovery") return "Não foi possível enviar as instruções agora. Tente novamente em instantes.";
  return "Não foi possível concluir a operação. Revise os dados e tente novamente.";
}

function Field({
  id,
  label,
  type,
  autoComplete,
  placeholder,
  icon,
  minLength,
  maxLength,
  required = true,
}: {
  id: string;
  label: string;
  type: "text" | "email";
  autoComplete: string;
  placeholder: string;
  icon: ReactNode;
  minLength?: number;
  maxLength?: number;
  required?: boolean;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted-foreground">{icon}</span>
        <Input
          autoComplete={autoComplete}
          className="h-11 pl-10"
          id={id}
          maxLength={maxLength}
          minLength={minLength}
          name={id}
          placeholder={placeholder}
          required={required}
          type={type}
        />
      </div>
    </div>
  );
}

function PasswordField({
  id,
  label,
  autoComplete,
  enforcePolicy,
  describedBy,
}: {
  id: string;
  label: string;
  autoComplete: string;
  enforcePolicy: boolean;
  describedBy?: string;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <LockKey aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-describedby={describedBy}
          autoComplete={autoComplete}
          className="h-11 px-10"
          id={id}
          minLength={enforcePolicy ? 8 : 1}
          name={id}
          pattern={enforcePolicy ? "(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,}" : undefined}
          placeholder="••••••••"
          required
          title={enforcePolicy ? PASSWORD_REQUIREMENTS : undefined}
          type={visible ? "text" : "password"}
        />
        <button
          aria-controls={id}
          aria-label={visible ? `Ocultar ${label.toLocaleLowerCase("pt-BR")}` : `Mostrar ${label.toLocaleLowerCase("pt-BR")}`}
          className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => setVisible((current) => !current)}
          type="button"
        >
          {visible ? <EyeSlash aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
        </button>
      </div>
    </div>
  );
}

export function AuthForm({
  variant,
  nextPath = "/espacos",
  initialFeedback,
  googleAuthEnabled = isGoogleAuthEnabled(),
}: AuthFormProps) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<AuthFeedbackValue | undefined>(initialFeedback);
  const [pending, setPending] = useState(false);
  const [reauthenticationRequired, setReauthenticationRequired] = useState(false);
  const destination = sanitizePostAuthPath(nextPath);
  const hasGoogle = variant === "login" || variant === "signup";
  const hasEmail = variant !== "reset";
  const hasPassword = variant === "login" || variant === "signup" || variant === "reset";
  const passwordRequirementsId = `${variant}-password-requirements`;

  async function sendReauthenticationCode() {
    setPending(true);
    setFeedback(undefined);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.reauthenticate();
      if (error) throw error;

      setReauthenticationRequired(true);
      setFeedback({
        tone: "success",
        title: "Confirme que é você",
        message: "Enviamos um código de 6 dígitos para o contato confirmado da sua conta.",
      });
    } catch (error) {
      const code = typeof error === "object" && error && "code" in error ? String(error.code) : undefined;
      setFeedback({
        tone: "error",
        title: "Não foi possível enviar o código",
        message: readableAuthError(code, "reset"),
      });
    } finally {
      setPending(false);
    }
  }

  async function signInWithGoogle() {
    if (!googleAuthEnabled) return;

    setPending(true);
    setFeedback(undefined);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: createAuthCallbackUrl(window.location.origin, destination),
          queryParams: { prompt: "select_account" },
        },
      });

      if (error) throw error;
    } catch (error) {
      const code = typeof error === "object" && error && "code" in error ? String(error.code) : undefined;
      setFeedback({ tone: "error", title: "Não foi possível entrar com Google", message: readableAuthError(code, variant) });
      setPending(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setPending(true);
    setFeedback(undefined);

    const formData = new FormData(form);
    const email = String(formData.get(`${variant}-email`) ?? "").trim().toLocaleLowerCase("pt-BR");
    const password = String(formData.get(`${variant}-password`) ?? "");
    const passwordConfirmation = String(formData.get(`${variant}-password-confirmation`) ?? "");
    const reauthenticationNonce = String(formData.get("reset-reauthentication-nonce") ?? "").trim();

    if ((variant === "signup" || variant === "reset") && !PASSWORD_POLICY.test(password)) {
      setFeedback({ tone: "error", title: "A senha não atende aos requisitos", message: PASSWORD_REQUIREMENTS });
      setPending(false);
      return;
    }

    if ((variant === "signup" || variant === "reset") && password !== passwordConfirmation) {
      setFeedback({ tone: "error", title: "As senhas não coincidem", message: "Digite a mesma senha nos dois campos." });
      setPending(false);
      return;
    }

    if (variant === "reset" && reauthenticationRequired && !REAUTHENTICATION_NONCE.test(reauthenticationNonce)) {
      setFeedback({
        tone: "error",
        title: "Código de confirmação inválido",
        message: "Digite os 6 números enviados ao contato confirmado da sua conta.",
      });
      setPending(false);
      return;
    }

    try {
      const supabase = createClient();

      if (variant === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.replace(destination);
        router.refresh();
        return;
      }

      if (variant === "signup") {
        const fullName = String(formData.get("signup-name") ?? "").trim();
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
            emailRedirectTo: createAuthCallbackUrl(window.location.origin, destination),
          },
        });
        if (error) throw error;

        if (data.session) {
          router.replace(destination);
          router.refresh();
          return;
        }

        setFeedback({
          tone: "success",
          title: "Confirme seu e-mail",
          message: "Enviamos um link de confirmação. Abra-o neste navegador para concluir o cadastro.",
        });
        setPending(false);
        form.reset();
        return;
      }

      if (variant === "recovery") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: createAuthCallbackUrl(window.location.origin, "/recuperar-senha?modo=redefinir"),
        });
        if (error) throw error;
        setFeedback({
          tone: "success",
          title: "Verifique seu e-mail",
          message: "Se existir uma conta para este endereço, enviaremos as instruções de redefinição.",
        });
        setPending(false);
        form.reset();
        return;
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password,
        ...(reauthenticationRequired ? { nonce: reauthenticationNonce } : {}),
      });
      const updateErrorCode =
        updateError && typeof updateError === "object" && "code" in updateError
          ? String(updateError.code)
          : undefined;

      if (
        updateError &&
        !reauthenticationRequired &&
        (updateErrorCode === "reauthentication_needed" || updateErrorCode === "reauth_nonce_missing")
      ) {
        await sendReauthenticationCode();
        return;
      }

      if (updateError) throw updateError;
      setReauthenticationRequired(false);

      const signOutResponse = await fetch("/auth/signout", { method: "POST" });
      const { error: localSignOutError } = signOutResponse.ok
        ? await supabase.auth.signOut({ scope: "local" })
        : { error: new Error("SIGNOUT_FAILED") };
      if (!signOutResponse.ok || localSignOutError) {
        setFeedback({
          tone: "error",
          title: "Senha alterada, mas a sessão continua ativa",
          message: "Sua nova senha já foi salva. Tente sair novamente antes de deixar este navegador.",
        });
        setPending(false);
        return;
      }

      hardNavigate("/login?status=senha-atualizada");
    } catch (error) {
      const code = typeof error === "object" && error && "code" in error ? String(error.code) : undefined;
      setFeedback({ tone: "error", title: "Não foi possível continuar", message: readableAuthError(code, variant) });
      setPending(false);
    }
  }

  return (
    <form
      action="/login"
      aria-busy={pending}
      aria-label="Formulário de autenticação"
      className="space-y-4"
      method="post"
      onSubmit={handleSubmit}
    >
      {feedback ? <AuthFeedback feedback={feedback} /> : null}

      {hasGoogle && googleAuthEnabled ? (
        <>
          <Button className="h-11 w-full" disabled={pending} onClick={signInWithGoogle} type="button" variant="outline">
            <GoogleLogo aria-hidden="true" className="size-5" weight="bold" />
            Continuar com Google
          </Button>
          <div className="flex items-center gap-3 py-1" aria-hidden="true">
            <Separator className="flex-1" />
            <span className="text-xs uppercase tracking-[0.14em] text-muted-foreground">ou</span>
            <Separator className="flex-1" />
          </div>
        </>
      ) : hasGoogle ? (
        <div
          className="flex items-start gap-3 rounded-lg border bg-muted/35 px-3 py-2.5 text-sm text-muted-foreground"
          role="status"
        >
          <GoogleLogo aria-hidden="true" className="mt-0.5 size-5 shrink-0" weight="bold" />
          <span>
            <strong className="block font-medium text-foreground">Google indisponível</strong>
            Este método de acesso ainda não foi configurado neste ambiente.
          </span>
        </div>
      ) : null}

      {variant === "signup" ? (
        <Field
          autoComplete="name"
          icon={<User aria-hidden="true" className="size-4" />}
          id="signup-name"
          label="Nome"
          maxLength={80}
          minLength={2}
          placeholder="Como você quer aparecer"
          type="text"
        />
      ) : null}

      {hasEmail ? (
        <Field
          autoComplete="email"
          icon={<EnvelopeSimple aria-hidden="true" className="size-4" />}
          id={`${variant}-email`}
          label="E-mail"
          maxLength={254}
          placeholder="voce@exemplo.com"
          type="email"
        />
      ) : null}

      {hasPassword ? (
        <PasswordField
          autoComplete={variant === "login" ? "current-password" : "new-password"}
          describedBy={variant === "login" ? undefined : passwordRequirementsId}
          enforcePolicy={variant !== "login"}
          id={`${variant}-password`}
          label={variant === "reset" ? "Nova senha" : "Senha"}
        />
      ) : null}

      {hasPassword && variant !== "login" ? (
        <p className="text-xs leading-5 text-muted-foreground" id={passwordRequirementsId}>
          {PASSWORD_REQUIREMENTS}
        </p>
      ) : null}

      {variant === "signup" || variant === "reset" ? (
        <PasswordField
          autoComplete="new-password"
          enforcePolicy
          id={`${variant}-password-confirmation`}
          label="Confirmar senha"
        />
      ) : null}

      {variant === "reset" && reauthenticationRequired ? (
        <div className="space-y-2">
          <Label htmlFor="reset-reauthentication-nonce">Código de confirmação</Label>
          <div className="relative">
            <ShieldCheck
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              autoComplete="one-time-code"
              className="h-11 pl-10 font-mono tracking-[0.25em]"
              id="reset-reauthentication-nonce"
              inputMode="numeric"
              maxLength={6}
              name="reset-reauthentication-nonce"
              pattern="[0-9]{6}"
              placeholder="000000"
              required
              title="Digite o código de 6 números enviado ao contato confirmado da sua conta."
            />
          </div>
          <Button
            className="h-auto px-0 py-1"
            disabled={pending}
            onClick={sendReauthenticationCode}
            size="sm"
            type="button"
            variant="link"
          >
            Reenviar código
          </Button>
        </div>
      ) : null}

      {variant === "signup" ? (
        <label className="flex items-start gap-3 text-xs leading-5 text-muted-foreground">
          <input className="mt-1 size-4 rounded border-input accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" name="terms" required type="checkbox" />
          <span>Li e concordo com os Termos de Uso e a Política de Privacidade.</span>
        </label>
      ) : null}

      <Button className="h-11 w-full" disabled={pending} type="submit">
        {pending ? "Aguarde…" : submitLabels[variant]}
      </Button>
    </form>
  );
}
