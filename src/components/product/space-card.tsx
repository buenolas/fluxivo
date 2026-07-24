import Link from "next/link";
import { ArrowUpRight, CalendarBlank, UsersThree } from "@phosphor-icons/react/dist/ssr";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { ProgressBar } from "@/components/product/progress-bar";
import { formatMoney } from "@/lib/money";
import { spaceStatusLabels, type SpaceStatus } from "@/features/spaces/domain";

type SpaceCardProps = {
  space: {
    id: string;
    name: string;
    icon: string | null;
    status: SpaceStatus;
    target_amount_cents: number;
    currency: string;
    target_date: string | null;
    participantCount: number;
    totalReceived: number;
    totalSpent: number;
  };
  archived?: boolean;
  financialsAvailable?: boolean;
};

export function SpaceCard({ space, archived = false, financialsAvailable = true }: SpaceCardProps) {
  const balance = space.totalReceived - space.totalSpent;
  const progress = space.target_amount_cents > 0 ? (space.totalReceived / space.target_amount_cents) * 100 : 0;
  const visualProgress = Math.min(Math.max(progress, 0), 100);
  const roundedProgress = Math.round(progress);
  const roundedVisualProgress = Math.round(visualProgress);
  return (
    <Card className={archived ? "bg-muted/35 shadow-none" : "transition-[box-shadow,translate] duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_45px_oklch(0.25_0.08_258/0.12)]"}>
      <CardHeader className="gap-4 pb-4">
        <div className="flex items-start justify-between gap-4">
          <div aria-hidden="true" className="grid size-11 place-items-center rounded-xl bg-primary/10 text-xl font-bold text-primary">{space.icon || "✦"}</div>
          <Badge variant={archived ? "outline" : space.status === "active" ? "default" : "secondary"}>{spaceStatusLabels[space.status]}</Badge>
        </div>
        <CardTitle className="text-xl">{space.name}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div>
          <div className="flex items-baseline justify-between gap-4"><span className="font-mono text-lg font-semibold">{financialsAvailable ? formatMoney(space.totalReceived, space.currency) : "Indisponível"}</span><span className="text-xs text-muted-foreground">de {formatMoney(space.target_amount_cents, space.currency)}</span></div>
          <ProgressBar
            className="mt-3"
            label={`Progresso de ${space.name}`}
            value={financialsAvailable ? roundedVisualProgress : 0}
            valueLabel={financialsAvailable ? `${roundedProgress}%` : "0%"}
          />
          <p className="mt-2 text-xs text-muted-foreground">{financialsAvailable ? `${roundedProgress}% da meta em entradas confirmadas.` : "Resumo financeiro indisponível no momento."}</p>
        </div>
        <dl className="grid grid-cols-2 gap-4 rounded-xl bg-muted/45 p-4 text-sm">
          <div><dt className="text-xs text-muted-foreground">Saldo atual</dt><dd className="mt-1 font-mono font-medium">{financialsAvailable ? formatMoney(balance, space.currency) : "Indisponível"}</dd></div>
          <div><dt className="flex items-center gap-1 text-xs text-muted-foreground"><UsersThree aria-hidden="true" /> Participantes</dt><dd className="mt-1 font-mono font-medium">{space.participantCount}</dd></div>
        </dl>
        <p className="flex items-center gap-2 text-xs text-muted-foreground"><CalendarBlank aria-hidden="true" className="size-4" /> {space.target_date ? new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${space.target_date}T00:00:00Z`)) : "Sem data-alvo"}</p>
      </CardContent>
      <CardFooter><Button asChild className="w-full"><Link href={`/espacos/${space.id}`}>Abrir Espaço <ArrowUpRight aria-hidden="true" /></Link></Button></CardFooter>
    </Card>
  );
}
