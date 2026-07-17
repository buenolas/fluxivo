"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { SignOut } from "@phosphor-icons/react";

import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

export function LogoutButton({ className, ...props }: React.ComponentProps<"button">) {
  const router = useRouter();
  const failureId = useId();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function logout() {
    setPending(true);
    setFailed(false);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut({ scope: "global" });
      if (error) throw error;
    } catch {
      setPending(false);
      setFailed(true);
      return;
    }

    router.replace("/login?status=sessao-encerrada");
    router.refresh();
  }

  return (
    <button
      {...props}
      aria-describedby={failed ? failureId : props["aria-describedby"]}
      className={cn("flex w-full items-center gap-2", className)}
      disabled={pending || props.disabled}
      onClick={logout}
      type="button"
    >
      <SignOut aria-hidden="true" />
      {pending ? "Saindo…" : failed ? "Tentar sair novamente" : "Sair de todos os dispositivos"}
      {failed ? (
        <span className="sr-only" id={failureId} role="alert">
          Não foi possível encerrar a sessão. Sua conta continua conectada neste navegador.
        </span>
      ) : null}
    </button>
  );
}
