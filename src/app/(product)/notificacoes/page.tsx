import type { Metadata } from "next";
import Link from "next/link";
import { Bell, Check, GearSix } from "@phosphor-icons/react/dist/ssr";

import { SubmitButton } from "@/components/forms/submit-button";
import { PageHeader } from "@/components/product/page-header";
import { StatePanel } from "@/components/product/state-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { markAllNotificationsReadAction, markNotificationReadAction } from "@/features/notifications/actions";
import { listNotifications } from "@/features/notifications/data";

export const metadata: Metadata = { title: "Notificações" };

export default async function NotificationsPage() {
  const notifications = await listNotifications();
  const unread = notifications.filter((notification) => !notification.read_at);

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <PageHeader
        action={unread.length ? <form action={markAllNotificationsReadAction}><SubmitButton pendingLabel="Marcando…" variant="outline"><Check aria-hidden="true" /> Marcar todas como lidas</SubmitButton></form> : null}
        description="Alertas priorizam o que pede ação, sem misturar projeções com totais oficiais."
        eyebrow="Central de atenção"
        title="Notificações"
      />
      <div aria-label="Resumo de notificações" className="flex flex-wrap gap-2"><Badge>Todos · {notifications.length}</Badge><Badge variant="outline">Não lidas · {unread.length}</Badge></div>
      {notifications.length ? <Card><CardContent className="divide-y p-0">{notifications.map((notification) => { const markRead = markNotificationReadAction.bind(null, notification.id); return <article className={`grid gap-4 p-5 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-start sm:p-6 ${notification.read_at ? "" : "bg-primary/[0.035]"}`} key={notification.id}><div className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><Bell aria-hidden="true" className="size-5" weight="fill" /></div><div><div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">{notification.title}</h2>{notification.read_at ? null : <Badge variant="secondary">Não lida</Badge>}</div><p className="mt-1 text-sm leading-6 text-muted-foreground">{notification.body}</p><div className="mt-3 flex flex-wrap gap-2">{notification.action_url?.startsWith("/") ? <Button asChild size="sm" variant="outline"><Link href={notification.action_url}>Abrir</Link></Button> : null}{notification.read_at ? null : <form action={markRead}><SubmitButton pendingLabel="Marcando…" size="sm" variant="ghost">Marcar como lida</SubmitButton></form>}</div></div><time className="font-mono text-xs text-muted-foreground" dateTime={notification.created_at}>{new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(notification.created_at))}</time></article>; })}</CardContent></Card> : <StatePanel description="Alertas de convite, prazo, orçamento, movimentação e status aparecerão aqui." icon={<Bell className="size-7" weight="fill" />} state="empty" title="Nenhuma notificação" />}
      <Card className="bg-muted/30"><CardHeader className="flex-row items-start gap-3"><GearSix aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" /><div><CardTitle className="text-base">Preferências</CardTitle><CardDescription>Preferências de e-mail ficam no perfil; alertas transacionais essenciais permanecem ativos.</CardDescription></div></CardHeader></Card>
    </div>
  );
}
