"use client";

import { FileArrowUp } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type UploadResult = { kind?: "sucesso" | "erro"; message?: string };

export function ReceiptUploadForm({ action, spaceId }: { action: string; spaceId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);

    try {
      const response = await fetch(action, {
        method: "POST",
        body: new FormData(event.currentTarget),
        headers: { accept: "application/json" },
      });
      const result = await response.json() as UploadResult;

      if (response.status === 401) {
        router.push(`/login?next=${encodeURIComponent(`/espacos/${spaceId}/movimentacoes`)}`);
        return;
      }

      const kind = response.ok && result.kind === "sucesso" ? "sucesso" : "erro";
      const message = result.message ?? "Não foi possível enviar o comprovante.";
      router.replace(`/espacos/${spaceId}/movimentacoes?${kind}=${encodeURIComponent(message)}`);
      router.refresh();
    } catch {
      router.replace(`/espacos/${spaceId}/movimentacoes?erro=${encodeURIComponent("Não foi possível enviar o comprovante.")}`);
    } finally {
      setPending(false);
    }
  }

  return (
    <form action={action} className="flex items-end gap-2" encType="multipart/form-data" method="post" onSubmit={submit}>
      <label className="flex-1 space-y-1 text-xs">
        <span className="block text-muted-foreground">Comprovante privado (até 10 MB)</span>
        <Input accept="image/jpeg,image/png,image/webp,application/pdf" name="receipt" required type="file" />
      </label>
      <Button disabled={pending} type="submit" variant="outline">
        <FileArrowUp aria-hidden="true" /> {pending ? "Anexando…" : "Anexar"}
      </Button>
    </form>
  );
}
