import type { Metadata } from "next";
import { ArrowLeft, CheckCircle, Sparkle } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";

import { SubmitButton } from "@/components/forms/submit-button";
import { PageFeedback } from "@/components/product/page-feedback";
import { PageHeader } from "@/components/product/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createSpaceAction } from "@/features/spaces/actions";

export const metadata: Metadata = { title: "Criar novo Espaço" };

export default async function NewSpacePage({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <Button asChild size="sm" variant="ghost"><Link href="/espacos"><ArrowLeft aria-hidden="true" /> Meus Espaços</Link></Button>
      <PageHeader description="Defina o objetivo compartilhado. Você será incluído atomicamente como primeiro Responsável." eyebrow="Novo objetivo" title="Criar novo Espaço" />
      <PageFeedback error={erro} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <Card>
          <form action={createSpaceAction}>
            <CardHeader><CardTitle>Dados do objetivo</CardTitle><CardDescription>A meta representa o custo global previsto. O orçamento detalhado poderá divergir com alerta.</CardDescription></CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2"><Label htmlFor="space-name">Nome do Espaço</Label><Input id="space-name" maxLength={100} minLength={2} name="name" placeholder="Ex.: Viagem em grupo" required /></div>
              <div className="space-y-2"><Label htmlFor="space-description">Descrição opcional</Label><textarea className="min-h-24 w-full rounded-xl border bg-background px-3 py-2 text-sm" id="space-description" maxLength={1000} name="description" placeholder="Contexto e propósito do objetivo" /></div>
              <div className="grid gap-5 sm:grid-cols-3">
                <div className="space-y-2 sm:col-span-2"><Label htmlFor="space-goal">Meta total</Label><Input id="space-goal" inputMode="decimal" name="targetAmount" placeholder="35.000,00" required /></div>
                <div className="space-y-2"><Label htmlFor="space-currency">Moeda ISO 4217</Label><Input defaultValue="BRL" id="space-currency" maxLength={3} minLength={3} name="currency" pattern="[A-Za-z]{3}" required /></div>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2"><Label htmlFor="space-date">Data-alvo opcional</Label><Input id="space-date" name="targetDate" type="date" /></div>
                <div className="space-y-2"><Label htmlFor="space-icon">Símbolo opcional</Label><Input id="space-icon" maxLength={8} name="icon" placeholder="✦" /></div>
              </div>
            </CardContent>
            <CardFooter className="flex-col items-stretch gap-3 border-t sm:flex-row sm:justify-end"><Button asChild variant="outline"><Link href="/espacos">Cancelar</Link></Button><SubmitButton pendingLabel="Criando Espaço…"><Sparkle aria-hidden="true" /> Criar Espaço</SubmitButton></CardFooter>
          </form>
        </Card>
        <Card className="h-fit bg-muted/30"><CardHeader><CardTitle className="text-base">O que será preparado</CardTitle></CardHeader><CardContent><ul className="space-y-4 text-sm text-muted-foreground">{["Um objetivo em Planejamento", "Você como primeiro Responsável", "Isolamento por RLS", "Auditoria desde a criação"].map((item) => <li className="flex items-start gap-2" key={item}><CheckCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" weight="fill" /> {item}</li>)}</ul></CardContent></Card>
      </div>
    </div>
  );
}

