"use client";

import type { ComponentType, ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowsLeftRight,
  Bell,
  CaretUpDown,
  ClockCounterClockwise,
  GearSix,
  House,
  List,
  SquaresFour,
  UserCircle,
  UsersThree,
  Wallet,
} from "@phosphor-icons/react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { LogoutButton } from "@/components/auth/logout-button";
import { hasUnreadNotifications, notificationAriaLabel } from "@/features/notifications/presentation";
import type { AuthIdentity } from "@/lib/auth/session";

type NavIcon = ComponentType<{
  "aria-hidden"?: boolean;
  className?: string;
  weight?: "regular" | "fill" | "bold";
}>;

type NavItem = {
  label: string;
  href: string;
  icon: NavIcon;
  exact?: boolean;
};

const globalItems: NavItem[] = [
  { label: "Meus Espaços", href: "/espacos", icon: SquaresFour, exact: true },
  { label: "Notificações", href: "/notificacoes", icon: Bell },
  { label: "Meu perfil", href: "/perfil", icon: UserCircle },
];

function getSpaceItems(id: string): NavItem[] {
  return [
    { label: "Visão geral", href: `/espacos/${id}`, icon: House, exact: true },
    { label: "Orçamento", href: `/espacos/${id}/orcamento`, icon: Wallet },
    { label: "Movimentações", href: `/espacos/${id}/movimentacoes`, icon: ArrowsLeftRight },
    { label: "Participantes", href: `/espacos/${id}/participantes`, icon: UsersThree },
    { label: "Histórico", href: `/espacos/${id}/historico`, icon: ClockCounterClockwise },
    { label: "Configurações", href: `/espacos/${id}/configuracoes`, icon: GearSix },
  ];
}

type NavigationSpace = { id: string; name: string; status: string };

function currentSpaceForPath(pathname: string, spaces: NavigationSpace[]) {
  const id = pathname.match(/^\/espacos\/([^/]+)/)?.[1];
  return id ? spaces.find((space) => space.id === id) : undefined;
}

function isCurrent(pathname: string, item: NavItem) {
  return item.exact ? pathname === item.href : pathname.startsWith(item.href);
}

function NavigationLink({ item, pathname, closeOnSelect = false }: { item: NavItem; pathname: string; closeOnSelect?: boolean }) {
  const Icon = item.icon;
  const active = isCurrent(pathname, item);
  const link = (
    <Link
      aria-current={active ? "page" : undefined}
      className={`flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${
        active ? "bg-white text-brand-deep" : "text-white/75 hover:bg-white/10 hover:text-white"
      }`}
      href={item.href}
    >
      <Icon aria-hidden={true} className="size-5 shrink-0" weight={active ? "fill" : "regular"} />
      <span>{item.label}</span>
    </Link>
  );

  return closeOnSelect ? <SheetClose asChild>{link}</SheetClose> : link;
}

function SidebarNavigation({ pathname, spaces, closeOnSelect = false }: { pathname: string; spaces: NavigationSpace[]; closeOnSelect?: boolean }) {
  const currentSpace = currentSpaceForPath(pathname, spaces);
  const spaceItems = currentSpace ? getSpaceItems(currentSpace.id) : [];

  return (
    <div className="flex min-h-0 h-full flex-col">
      <div className="shrink-0 px-4 pb-5 pt-6">
        <Link className="inline-flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white" href="/espacos">
          <span className="relative block h-8 w-28">
            <Image alt="Fluxivo" className="object-contain object-left" fill priority sizes="112px" src="/brand/logos/fluxivo-logo-white.png" />
          </span>
        </Link>
        <p className="mt-1 text-xs text-white/55">Objetivos que avançam juntos.</p>
      </div>
      <Separator className="bg-white/10" />

      <nav aria-label="Navegação principal" className="scrollbar-hidden min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4">
        <p className="px-3 pb-2 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-white/55">Conta</p>
        <div className="space-y-1">
          {globalItems.map((item) => (
            <NavigationLink closeOnSelect={closeOnSelect} item={item} key={item.href} pathname={pathname} />
          ))}
        </div>

        {currentSpace ? (
          <>
            <Separator className="my-5 bg-white/10" />
            <div className="mb-3 px-3">
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-white/55">Espaço atual</p>
              <p className="mt-2 truncate text-sm font-semibold text-white">{currentSpace.name}</p>
              <p className="mt-0.5 text-xs text-white/55">Acesso protegido por associação</p>
            </div>
            <div className="space-y-1">
              {spaceItems.map((item) => (
                <NavigationLink closeOnSelect={closeOnSelect} item={item} key={item.href} pathname={pathname} />
              ))}
            </div>
          </>
        ) : null}
      </nav>

      <div className="shrink-0 p-3">
        <div className="rounded-xl bg-white/8 p-3 text-xs leading-5 text-white/65">
          <Badge className="mb-2 border-white/15 bg-white/10 text-white hover:bg-white/10" variant="outline">Ambiente seguro</Badge>
          Dados isolados por Espaço e papel.
        </div>
      </div>
    </div>
  );
}

function AccountMenu({ avatarUrl, identity }: { avatarUrl: string | null; identity: AuthIdentity }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button aria-label="Abrir menu da conta" className="h-11 gap-2 rounded-xl px-2" variant="ghost">
          <Avatar className="size-8">
            <AvatarImage alt={`Avatar de ${identity.name}`} src={avatarUrl ?? undefined} />
            <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">{identity.initials}</AvatarFallback>
          </Avatar>
          <span className="hidden text-left text-sm sm:block">
            <span className="block max-w-32 truncate font-medium">{identity.name}</span>
            <span className="block max-w-32 truncate text-xs text-muted-foreground">{identity.email}</span>
          </span>
          <CaretUpDown aria-hidden="true" className="hidden size-4 text-muted-foreground sm:block" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>Minha conta</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/perfil"><UserCircle aria-hidden="true" /> Meu perfil</Link>
        </DropdownMenuItem>
        <LogoutButton asMenuItem />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MobileNavigation({ pathname, spaces }: { pathname: string; spaces: NavigationSpace[] }) {
  const currentSpace = currentSpaceForPath(pathname, spaces);
  const mobilePrimaryItems = currentSpace ? getSpaceItems(currentSpace.id).slice(0, 3) : globalItems;
  return (
    <nav aria-label="Navegação móvel" className="fixed inset-x-0 bottom-0 z-50 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <div className="grid h-17 grid-cols-4">
        {mobilePrimaryItems.map((item) => {
          const Icon = item.icon;
          const active = isCurrent(pathname, item);
          return (
            <Link
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-1 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${active ? "text-primary" : "text-muted-foreground"}`}
              href={item.href}
              key={item.href}
            >
              <Icon aria-hidden={true} className="size-5" weight={active ? "fill" : "regular"} />
              <span>{item.label === "Visão geral" ? "Visão" : item.label}</span>
            </Link>
          );
        })}
        <Sheet>
          <SheetTrigger asChild>
            <Button className="h-full w-full flex-col gap-1 rounded-none px-0 py-0 text-xs text-muted-foreground" type="button" variant="ghost">
              <List aria-hidden="true" className="size-5" />
              <span>Menu</span>
            </Button>
          </SheetTrigger>
          <SheetContent className="w-[min(22rem,90vw)] border-0 bg-brand-deep p-0 text-white" side="right">
            <SheetHeader className="sr-only">
              <SheetTitle>Menu do Fluxivo</SheetTitle>
              <SheetDescription>Acesse as rotas secundárias do produto.</SheetDescription>
            </SheetHeader>
            <SidebarNavigation closeOnSelect pathname={pathname} spaces={spaces} />
          </SheetContent>
        </Sheet>
      </div>
    </nav>
  );
}

export function ProductShell({ avatarUrl, children, identity, spaces, unreadNotificationCount }: { avatarUrl: string | null; children: ReactNode; identity: AuthIdentity; spaces: NavigationSpace[]; unreadNotificationCount: number | null }) {
  const pathname = usePathname();
  const currentSpace = currentSpaceForPath(pathname, spaces);
  const hasUnread = hasUnreadNotifications(unreadNotificationCount);

  return (
    <div className="min-h-svh">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 bg-brand-deep lg:m-3 lg:flex lg:h-[calc(100svh-1.5rem)] lg:min-h-0 lg:flex-col lg:rounded-3xl lg:shadow-[0_20px_60px_oklch(0.25_0.08_258/0.22)]">
        <SidebarNavigation pathname={pathname} spaces={spaces} />
      </aside>

      <div className="min-h-svh lg:pl-[19rem]">
        <header className="sticky top-0 z-30 flex h-18 items-center justify-between gap-4 bg-background/85 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Sheet>
              <SheetTrigger asChild>
                <Button aria-label="Abrir navegação principal" className="hidden md:inline-flex lg:hidden" size="icon" variant="outline">
                  <List aria-hidden="true" className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent className="w-72 border-0 bg-brand-deep p-0 text-white" side="left">
                <SheetHeader className="sr-only">
                  <SheetTitle>Navegação do Fluxivo</SheetTitle>
                  <SheetDescription>Acesse as áreas do produto.</SheetDescription>
                </SheetHeader>
                <SidebarNavigation closeOnSelect pathname={pathname} spaces={spaces} />
              </SheetContent>
            </Sheet>
            <Link className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden" href="/espacos">
              <span className="relative block h-7 w-24"><Image alt="Fluxivo" className="object-contain object-left" fill priority sizes="96px" src="/brand/logos/fluxivo-logo-primary.png" /></span>
            </Link>
            <div className="hidden min-w-0 border-l pl-4 md:block lg:border-0 lg:pl-0">
              <p className="truncate text-sm font-medium">{currentSpace?.name ?? "Área do produto"}</p>
              <p className="text-xs text-muted-foreground">Fluxivo</p>
            </div>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <Button aria-label={notificationAriaLabel(unreadNotificationCount)} asChild size="icon" variant="ghost">
              <Link className="relative" href="/notificacoes">
                <Bell aria-hidden="true" className="size-5" />
                {hasUnread ? <span aria-hidden="true" className="absolute right-2 top-2 size-2 rounded-full bg-warning ring-2 ring-background" /> : null}
              </Link>
            </Button>
            <AccountMenu avatarUrl={avatarUrl} identity={identity} />
          </div>
        </header>

        <main className="mx-auto w-full max-w-[96rem] px-4 py-5 pb-28 sm:px-6 md:pb-8 lg:px-8 lg:py-7" id="conteudo-principal">
          {children}
        </main>
      </div>

      <MobileNavigation pathname={pathname} spaces={spaces} />
    </div>
  );
}
