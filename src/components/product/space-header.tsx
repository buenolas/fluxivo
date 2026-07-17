import Link from "next/link";
import { CaretRight } from "@phosphor-icons/react/dist/ssr";

import { Badge } from "@/components/ui/badge";
import { memberRoleLabels, spaceStatusLabels, type MemberRole, type SpaceStatus } from "@/features/spaces/domain";

type SpaceHeaderProps = {
  id: string;
  name: string;
  role: MemberRole;
  status: SpaceStatus;
  current?: string;
};

export function SpaceHeader({ id, name, role, status, current }: SpaceHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-3 border-b pb-5 sm:flex-row sm:items-center sm:justify-between">
      <nav aria-label="Caminho do Espaço" className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
        <Link className="transition-colors hover:text-foreground" href="/espacos">Meus Espaços</Link>
        <CaretRight aria-hidden="true" className="size-4 shrink-0" />
        {current ? <><Link className="truncate transition-colors hover:text-foreground" href={`/espacos/${id}`}>{name}</Link><CaretRight aria-hidden="true" className="size-4 shrink-0" /><span aria-current="page" className="truncate font-medium text-foreground">{current}</span></> : <span aria-current="page" className="truncate font-medium text-foreground">{name}</span>}
      </nav>
      <div className="flex items-center gap-2"><Badge variant="secondary">{spaceStatusLabels[status]}</Badge><Badge variant="outline">{memberRoleLabels[role]}</Badge></div>
    </div>
  );
}

