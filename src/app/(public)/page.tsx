import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  ChartLineUp,
  ClipboardText,
  Eye,
  FlagBanner,
  LockKey,
  Receipt,
  ShieldCheck,
  UsersThree,
} from "@phosphor-icons/react/dist/ssr";

import { GoalPreview } from "@/components/marketing/goal-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getVerifiedClaims } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Fluxivo — objetivos financeiros compartilhados",
  description: "Reúna meta, orçamento, contribuições, gastos e histórico de um objetivo em grupo em um único Espaço.",
};

const benefits = [
  {
    icon: FlagBanner,
    title: "Planeje o objetivo",
    description: "Defina a meta, detalhe o orçamento e deixe o que falta visível desde o começo.",
  },
  {
    icon: Receipt,
    title: "Registre o que aconteceu",
    description: "Organize entradas, saídas e comprovantes sem depender de mensagens espalhadas.",
  },
  {
    icon: Eye,
    title: "Acompanhe em conjunto",
    description: "Todos veem o andamento; papéis e histórico deixam responsabilidades claras.",
  },
] as const;

const steps = [
  {
    number: "01",
    icon: ClipboardText,
    title: "Crie um Espaço",
    description: "Dê um nome ao objetivo, escolha a meta e organize o orçamento previsto.",
  },
  {
    number: "02",
    icon: UsersThree,
    title: "Convide o grupo",
    description: "Cada participante entra com o papel adequado e acompanha as mesmas informações.",
  },
  {
    number: "03",
    icon: ChartLineUp,
    title: "Atualize o progresso",
    description: "Registre contribuições e gastos para saber quanto entrou, saiu e ainda falta.",
  },
] as const;

const examples = ["Viagem", "Festa", "Presente coletivo", "Reforma", "Evento", "Projeto em grupo"];

export default async function HomePage() {
  const claims = await getVerifiedClaims();

  if (claims) redirect("/espacos");

  return (
    <>
      <section className="relative overflow-hidden">
        <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-[34rem] bg-[radial-gradient(circle_at_75%_10%,oklch(0.72_0.145_220/0.16),transparent_38%),radial-gradient(circle_at_20%_0%,oklch(0.57_0.225_259/0.1),transparent_34%)]" />
        <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(28rem,0.9fr)] lg:px-8 lg:py-24">
          <div className="max-w-2xl">
            <Badge className="mb-6" variant="secondary">
              Organização financeira para objetivos em grupo
            </Badge>
            <h1 className="text-4xl font-bold leading-[1.08] tracking-[-0.035em] text-foreground sm:text-5xl lg:text-6xl">
              Um objetivo em comum. Tudo claro para todo mundo.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
              Reúna meta, orçamento, contribuições, gastos e histórico em um Espaço compartilhado — sem movimentar o dinheiro pelo aplicativo.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild className="h-12 px-5 text-base">
                <Link href="/cadastro">
                  Criar minha conta
                  <ArrowRight aria-hidden="true" className="size-5" weight="bold" />
                </Link>
              </Button>
              <Button asChild className="h-12 px-5 text-base" variant="outline">
                <Link href="/login">Já tenho uma conta</Link>
              </Button>
            </div>
            <div className="mt-7 flex items-start gap-3 text-sm leading-6 text-muted-foreground">
              <ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" weight="fill" />
              <p>O Fluxivo registra e organiza. Pix, transferências e pagamentos continuam acontecendo fora da plataforma.</p>
            </div>
          </div>

          <div className="relative lg:pl-4">
            <div aria-hidden="true" className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-primary/6 blur-sm" />
            <GoalPreview />
          </div>
        </div>
      </section>

      <section aria-labelledby="beneficios-title" className="bg-muted/25 py-16 sm:py-20" id="o-que-organiza">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Tudo no mesmo fluxo</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl" id="beneficios-title">
              Menos planilhas paralelas. Mais clareza para decidir.
            </h2>
            <p className="mt-4 text-base leading-7 text-muted-foreground">
              Um Espaço conecta o planejamento ao que realmente aconteceu, sem virar um aplicativo de finanças pessoais.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {benefits.map(({ icon: Icon, title, description }) => (
              <Card className="border-border/80" key={title}>
                <CardContent className="p-6">
                  <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
                    <Icon aria-hidden="true" className="size-6" weight="fill" />
                  </span>
                  <h3 className="mt-5 text-lg font-semibold text-foreground">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap gap-2" aria-label="Exemplos de objetivos">
            {examples.map((example) => (
              <Badge className="px-3 py-1.5" key={example} variant="outline">
                {example}
              </Badge>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="como-funciona-title" className="py-16 sm:py-24" id="como-funciona">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Como funciona</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl" id="como-funciona-title">
                Do plano ao próximo passo, em três etapas.
              </h2>
              <p className="mt-4 text-base leading-7 text-muted-foreground">
                Cada participante sabe onde olhar e o que pode fazer, enquanto o histórico preserva as mudanças relevantes.
              </p>
            </div>

            <ol className="grid gap-4">
              {steps.map(({ number, icon: Icon, title, description }) => (
                <li className="grid gap-4 rounded-2xl border p-5 sm:grid-cols-[auto_1fr] sm:items-start sm:p-6" key={number}>
                  <div className="flex items-center gap-3 sm:block">
                    <span className="font-mono text-xs font-medium text-primary">{number}</span>
                    <span className="ml-auto grid size-10 place-items-center rounded-xl bg-primary/10 text-primary sm:ml-0 sm:mt-3">
                      <Icon aria-hidden="true" className="size-5" weight="fill" />
                    </span>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">{title}</h3>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">{description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="px-4 pb-16 sm:px-6 sm:pb-24 lg:px-8">
        <div className="mx-auto grid w-full max-w-7xl gap-8 overflow-hidden rounded-3xl bg-brand-deep px-6 py-10 text-white sm:px-10 sm:py-12 lg:grid-cols-[1fr_auto] lg:items-center lg:px-14">
          <div className="max-w-2xl">
            <div className="flex items-center gap-3 text-sm font-medium text-white/70">
              <LockKey aria-hidden="true" className="size-5" weight="fill" />
              Segurança e transparência desde a base
            </div>
            <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">O objetivo fica mais perto quando todos enxergam o caminho.</h2>
            <p className="mt-4 text-sm leading-6 text-white/70 sm:text-base">
              Crie sua conta ou entre para organizar um objetivo compartilhado com segurança e clareza.
            </p>
          </div>
          <Button asChild className="h-12 bg-white px-5 text-base text-brand-deep hover:bg-white/90">
            <Link href="/cadastro">
              Criar minha conta
              <ArrowRight aria-hidden="true" className="size-5" weight="bold" />
            </Link>
          </Button>
        </div>
      </section>

    </>
  );
}
