"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Camera, CheckCircle, ImageSquare, LockKey, Trash, UploadSimple } from "@phosphor-icons/react";
import Image from "next/image";

import { Button } from "@/components/ui/button";

export function AvatarUploadForm({
  currentAvatarUrl,
  initials,
  name,
}: {
  currentAvatarUrl: string | null;
  initials: string;
  name: string;
}) {
  const inputId = useId();
  const objectUrl = useRef<string | null>(null);
  const [preview, setPreview] = useState(currentAvatarUrl);
  const [fileName, setFileName] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => () => {
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    const response = await fetch("/api/perfil/avatar", { method: "POST", body: new FormData(event.currentTarget) });
    const result = await response.json().catch(() => ({})) as { message?: string };
    if (!response.ok) setMessage(result.message ?? "Não foi possível atualizar o avatar.");
    else window.location.reload();
    setPending(false);
  }

  async function remove() {
    setPending(true);
    setMessage(null);
    const response = await fetch("/api/perfil/avatar", { method: "DELETE" });
    const result = await response.json().catch(() => ({})) as { message?: string };
    if (!response.ok) setMessage(result.message ?? "Não foi possível remover o avatar.");
    else { setPreview(null); setMessage(result.message ?? "Avatar removido."); }
    setPending(false);
  }

  return (
    <div className="space-y-4">
      <form className="grid gap-5 sm:grid-cols-[auto_1fr] sm:items-center" encType="multipart/form-data" onSubmit={submit}>
        <div className="relative mx-auto size-28 overflow-hidden rounded-full border-4 border-background bg-primary/10 shadow-sm ring-1 ring-border sm:mx-0">
          {preview ? <Image alt={`Prévia da foto de ${name}`} className="object-cover" fill sizes="112px" src={preview} unoptimized /> : <span className="flex size-full items-center justify-center text-2xl font-bold text-primary">{initials}</span>}
          <span className="absolute inset-x-0 bottom-0 flex h-8 items-center justify-center bg-foreground/65 text-background backdrop-blur-sm"><Camera aria-hidden="true" className="size-4" /></span>
        </div>

        <div className="min-w-0 space-y-3">
          <div>
            <p className="font-medium">Escolha uma foto que represente você</p>
            <p className="mt-1 text-sm text-muted-foreground">Ela ajuda as pessoas do seu grupo a reconhecer você rapidamente.</p>
          </div>
          <input
            accept="image/jpeg,image/png,image/webp"
            aria-label="Novo avatar"
            className="pointer-events-none absolute size-px overflow-hidden opacity-0"
            id={inputId}
            name="avatar"
            required
            type="file"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
              objectUrl.current = URL.createObjectURL(file);
              setPreview(objectUrl.current);
              setFileName(file.name);
              setMessage(null);
            }}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline"><label className="cursor-pointer" htmlFor={inputId}><ImageSquare aria-hidden="true" /> {fileName ? "Trocar imagem" : "Escolher imagem"}</label></Button>
            <Button disabled={pending || !fileName} type="submit"><UploadSimple aria-hidden="true" /> {pending ? "Enviando…" : "Salvar nova foto"}</Button>
            {currentAvatarUrl ? <Button aria-label="Remover foto atual" disabled={pending} onClick={remove} size="icon" type="button" variant="ghost"><Trash aria-hidden="true" /></Button> : null}
          </div>
          {fileName ? <p className="flex min-w-0 items-center gap-1.5 text-sm text-foreground"><CheckCircle aria-hidden="true" className="size-4 shrink-0 text-primary" weight="fill" /><span className="truncate">{fileName}</span> selecionada</p> : null}
        </div>
      </form>
      <div className="flex flex-wrap gap-x-4 gap-y-1 border-t pt-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5"><ImageSquare aria-hidden="true" className="size-4" />JPG, PNG ou WebP · até 5 MB</span>
        <span className="flex items-center gap-1.5"><LockKey aria-hidden="true" className="size-4" />Sua imagem fica privada</span>
      </div>
      {message ? <p aria-live="polite" className="text-sm text-muted-foreground">{message}</p> : null}
    </div>
  );
}
