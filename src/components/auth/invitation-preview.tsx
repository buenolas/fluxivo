import Link from "next/link";
import { CalendarDots, EnvelopeOpen, ShieldCheck, UsersThree } from "@phosphor-icons/react/dist/ssr";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function InvitationPreview() {
  return (
    <div className="space-y-5">
      <div className="rounded-xl border bg-muted/25 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>Convite demonstrativo</Badge>
          <Badge variant="secondary">Expira em 36 horas</Badge>
        </div>
        <dl className="mt-5 grid gap-4 text-sm">
          <div className="flex items-start gap-3">
            <EnvelopeOpen aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" weight="fill" />
            <div>
              <dt className="text-muted-foreground">Espaço</dt>
              <dd className="mt-0.5 font-semibold text-foreground">Casa na Serra</dd>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <UsersThree aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" weight="fill" />
            <div>
              <dt className="text-muted-foreground">Convite de</dt>
              <dd className="mt-0.5 font-semibold text-foreground">Beatriz Alves · perfil fictício</dd>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" weight="fill" />
            <div>
              <dt className="text-muted-foreground">Papel proposto</dt>
              <dd className="mt-0.5 font-semibold text-foreground">Colaborador</dd>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <CalendarDots aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" weight="fill" />
            <div>
              <dt className="text-muted-foreground">Validade demonstrativa</dt>
              <dd className="mt-0.5 font-mono font-medium text-foreground">17 jul. 2026 · 18:00</dd>
            </div>
          </div>
        </dl>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Button className="h-11" disabled type="button">
          Aceitar — Fase 3
        </Button>
        <Button asChild className="h-11" variant="outline">
          <Link href="/login">Ir para o login</Link>
        </Button>
      </div>
      <p className="text-xs leading-5 text-muted-foreground">
        Na versão funcional, o convite só poderá ser aceito pela conta autenticada com o e-mail correto. O token da URL não é exibido nesta demonstração.
      </p>
    </div>
  );
}
