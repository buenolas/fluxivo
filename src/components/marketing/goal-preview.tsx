import { ArrowDown, ArrowUp, CalendarDots, UsersThree } from "@phosphor-icons/react/dist/ssr";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export function GoalPreview() {
  return (
    <Card className="relative mx-auto w-full max-w-xl border-primary/15 bg-card shadow-xl shadow-primary/5">
      <CardHeader className="border-b pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Espaço demonstrativo</p>
            <h2 className="mt-2 text-xl font-semibold text-foreground">Viagem em grupo</h2>
          </div>
          <Badge variant="secondary">Em andamento</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-6 p-5 sm:p-6">
        <div>
          <div className="mb-2 flex items-end justify-between gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Recebido até agora</p>
              <p className="mt-1 font-mono text-2xl font-medium tracking-tight text-foreground">R$ 13.600</p>
            </div>
            <p className="font-mono text-sm font-medium text-primary">68%</p>
          </div>
          <div
            aria-label="Progresso da meta: 68 por cento"
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={68}
            className="h-2.5 overflow-hidden rounded-full bg-muted"
            role="progressbar"
          >
            <div className="h-full w-[68%] rounded-full bg-primary" />
          </div>
          <div className="mt-2 flex justify-between gap-4 text-xs text-muted-foreground">
            <span>Meta compartilhada</span>
            <span className="font-mono">R$ 20.000</span>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border bg-muted/25 p-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <ArrowDown aria-hidden="true" className="size-4 text-success" weight="bold" />
              Entradas confirmadas
            </div>
            <p className="mt-2 font-mono text-lg font-medium text-foreground">R$ 13.600</p>
          </div>
          <div className="rounded-xl border bg-muted/25 p-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <ArrowUp aria-hidden="true" className="size-4 text-destructive" weight="bold" />
              Gastos confirmados
            </div>
            <p className="mt-2 font-mono text-lg font-medium text-foreground">R$ 4.250</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-x-5 gap-y-3 border-t pt-4 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <UsersThree aria-hidden="true" className="size-4 text-primary" />
            6 participantes
          </span>
          <span className="inline-flex items-center gap-2">
            <CalendarDots aria-hidden="true" className="size-4 text-primary" />
            Prazo em 18 set. 2026
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
