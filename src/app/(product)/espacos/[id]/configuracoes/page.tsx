import type { Metadata } from "next";
import { FloppyDisk, Info, LockKey } from "@phosphor-icons/react/dist/ssr";

import { SubmitButton } from "@/components/forms/submit-button";
import { PageFeedback } from "@/components/product/page-feedback";
import { PageHeader } from "@/components/product/page-header";
import { SpaceHeader } from "@/components/product/space-header";
import { SpaceStatusButton } from "@/components/spaces/space-status-button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { updateSpaceAction } from "@/features/spaces/actions";
import {
  isSpaceReadOnly,
  nextStatusOptions,
  spaceStatusLabels,
} from "@/features/spaces/domain";
import { formatMoney } from "@/lib/money";
import { requireSpace, type SpaceRouteProps } from "@/lib/spaces/require-space";

export const metadata: Metadata = { title: "Configurações" };

export default async function SettingsPage({
  params,
  searchParams,
}: SpaceRouteProps & {
  searchParams: Promise<{ sucesso?: string; erro?: string }>;
}) {
  const { space, currentMembership } = await requireSpace(params);
  const feedback = await searchParams;
  const isOwner = currentMembership.role === "owner";
  const readOnly = isSpaceReadOnly(space.status);
  const updateAction = updateSpaceAction.bind(null, space.id);

  return (
    <div className="space-y-8">
      <SpaceHeader
        current="Configurações"
        id={space.id}
        name={space.name}
        role={currentMembership.role}
        status={space.status}
      />
      <PageHeader
        description="Gerencie a identidade e o ciclo de vida deste Espaço."
        eyebrow={space.name}
        title="Configurações"
      />
      <PageFeedback error={feedback.erro} success={feedback.sucesso} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <Card>
            <form action={updateAction}>
              <CardHeader className="border-b pb-5">
                <CardTitle>Identidade do Espaço</CardTitle>
                <CardDescription>
                  Apenas Responsáveis podem alterar estes dados.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5 pt-1">
                <div className="grid gap-5 sm:grid-cols-[7rem_minmax(0,1fr)]">
                  <div className="space-y-2">
                    <Label htmlFor="settings-icon">Símbolo</Label>
                    <Input
                      defaultValue={space.icon ?? ""}
                      disabled={!isOwner || readOnly}
                      id="settings-icon"
                      maxLength={8}
                      name="icon"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="settings-name">Nome</Label>
                    <Input
                      defaultValue={space.name}
                      disabled={!isOwner || readOnly}
                      id="settings-name"
                      maxLength={100}
                      minLength={2}
                      name="name"
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="settings-description">Descrição</Label>
                  <textarea
                    className="min-h-24 w-full rounded-xl border bg-background px-3 py-2 text-sm disabled:opacity-50"
                    defaultValue={space.description ?? ""}
                    disabled={!isOwner || readOnly}
                    id="settings-description"
                    maxLength={1000}
                    name="description"
                  />
                </div>
                <div className="grid gap-5 sm:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="settings-goal">Meta total</Label>
                    <Input
                      defaultValue={(space.target_amount_cents / 100)
                        .toFixed(2)
                        .replace(".", ",")}
                      disabled={!isOwner || readOnly}
                      id="settings-goal"
                      inputMode="decimal"
                      name="targetAmount"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="settings-currency">Moeda</Label>
                    <Input
                      defaultValue={space.currency}
                      disabled={!isOwner || readOnly}
                      id="settings-currency"
                      maxLength={3}
                      name="currency"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="settings-date">Data-alvo</Label>
                    <Input
                      defaultValue={space.target_date ?? ""}
                      disabled={!isOwner || readOnly}
                      id="settings-date"
                      name="targetDate"
                      type="date"
                    />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  Meta atual:{" "}
                  <span className="font-mono">
                    {formatMoney(space.target_amount_cents, space.currency)}
                  </span>
                  . A moeda será bloqueada após a primeira movimentação.
                </p>
              </CardContent>
              {isOwner && !readOnly ? (
                <CardFooter className="justify-end border-t">
                  <SubmitButton pendingLabel="Salvando…">
                    <FloppyDisk aria-hidden="true" /> Salvar alterações
                  </SubmitButton>
                </CardFooter>
              ) : null}
            </form>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Ciclo de vida</CardTitle>
              <CardDescription>
                Transições manuais são validadas e auditadas.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-xl border bg-muted/30 p-4">
                <p className="text-xs text-muted-foreground">Status atual</p>
                <p className="mt-1 font-semibold">
                  {spaceStatusLabels[space.status]}
                </p>
              </div>
              <Separator className="my-5" />
              <div className="flex items-start gap-3 text-sm text-muted-foreground">
                <Info
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-primary"
                  weight="fill"
                />
                <p>
                  Em Planejamento, somente lançamentos previstos serão aceitos.
                  Finalizados e arquivados ficam somente leitura até a
                  reabertura.
                </p>
              </div>
            </CardContent>
            {isOwner ? (
              <CardFooter className="flex-wrap gap-2 border-t">
                {nextStatusOptions(space.status).map((status) => (
                  <SpaceStatusButton
                    currentStatus={space.status}
                    key={status}
                    spaceId={space.id}
                    status={status}
                  />
                ))}
              </CardFooter>
            ) : null}
          </Card>
        </div>
        <aside aria-label="Permissões" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <LockKey aria-hidden="true" className="text-primary" /> Seu
                acesso
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>
                {isOwner
                  ? "Você pode gerenciar configurações, participantes e o ciclo de vida."
                  : "Você pode consultar as configurações, mas somente um Responsável pode alterá-las."}
              </p>
              <p>O último Responsável nunca pode ser removido ou rebaixado.</p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
