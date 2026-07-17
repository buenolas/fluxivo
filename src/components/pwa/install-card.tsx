"use client";

import { useEffect, useState } from "react";
import { DownloadSimple, ShareNetwork } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

function isIosDevice() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches ||
    ("standalone" in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
}

export function InstallCard() {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(() => typeof window !== "undefined" && isStandalone());
  const [ios] = useState(() => typeof navigator !== "undefined" && isIosDevice());

  useEffect(() => {
    const handlePrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handlePrompt);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handlePrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const install = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") setInstalled(true);
    setInstallPrompt(null);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><DownloadSimple aria-hidden="true" className="text-primary" /> Instalar o Fluxivo</CardTitle>
        <CardDescription>Use como aplicativo, com ícone próprio e abertura em janela independente.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {installed ? <p className="rounded-xl bg-success/10 p-4 text-success">O Fluxivo já está instalado neste dispositivo.</p> : null}
        {!installed && installPrompt ? <Button onClick={install}><DownloadSimple aria-hidden="true" /> Instalar agora</Button> : null}
        {!installed && ios ? <div className="flex items-start gap-3 rounded-xl bg-muted p-4 text-muted-foreground"><ShareNetwork aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" /><p>No Safari, toque em <strong>Compartilhar</strong> e depois em <strong>Adicionar à Tela de Início</strong>.</p></div> : null}
        {!installed && !installPrompt && !ios ? <p className="text-muted-foreground">Quando o navegador considerar a instalação disponível, o botão aparecerá aqui. No menu do navegador, procure por “Instalar Fluxivo”.</p> : null}
        <p className="text-xs text-muted-foreground">O modo instalado não habilita alterações offline: movimentações e formulários continuam exigindo conexão.</p>
      </CardContent>
    </Card>
  );
}
