"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { SignOut } from "@phosphor-icons/react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

type LogoutButtonProps = React.ComponentProps<"button"> & {
  asMenuItem?: boolean;
  onSelect?: (event: Event) => void;
};

export function LogoutButton({ asMenuItem = false, className, onSelect, ...props }: LogoutButtonProps) {
  const router = useRouter();
  const failureId = useId();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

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
      return false;
    }

    router.replace("/login?status=sessao-encerrada");
    router.refresh();
    return true;
  }

  const triggerContent = (
    <>
      <SignOut aria-hidden="true" />
      {failed ? "Tentar sair novamente" : "Sair de todos os dispositivos"}
    </>
  );

  const trigger = asMenuItem ? (
    <DropdownMenuItem
      aria-describedby={failed ? failureId : props["aria-describedby"]}
      className={cn("flex w-full items-center gap-2", className)}
      disabled={pending || props.disabled}
      onSelect={(event) => {
        event.preventDefault();
        onSelect?.(event);
      }}
    >
      {triggerContent}
    </DropdownMenuItem>
  ) : (
    <button
      {...props}
      aria-describedby={failed ? failureId : props["aria-describedby"]}
      className={cn("flex w-full items-center gap-2", className)}
      disabled={pending || props.disabled}
      onSelect={(event) => {
        event.preventDefault();
        onSelect?.(event);
      }}
      type="button"
    >
      {triggerContent}
    </button>
  );

  return (
    <AlertDialog
      onOpenChange={(open) => {
        setConfirmOpen(open);
        if (open) setFailed(false);
      }}
      open={confirmOpen}
    >
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Encerrar sessão em todos os dispositivos?</AlertDialogTitle>
          <AlertDialogDescription>
            Você será desconectado neste navegador e em todos os outros dispositivos. Será necessário entrar novamente para acessar sua conta.
          </AlertDialogDescription>
          {failed ? (
            <p className="text-sm font-medium text-destructive" id={failureId} role="alert">
              Não foi possível encerrar a sessão. Sua conta continua conectada neste navegador.
            </p>
          ) : null}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            disabled={pending}
            onClick={async (event) => {
              event.preventDefault();
              if (await logout()) setConfirmOpen(false);
            }}
          >
            {pending ? "Saindo…" : failed ? "Tentar novamente" : "Confirmar saída"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
