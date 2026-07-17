import { Skeleton } from "@/components/ui/skeleton";

export default function PublicLoading() {
  return (
    <div aria-busy="true" aria-label="Carregando conteúdo" className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <span className="sr-only">Carregando conteúdo…</span>
      <div className="grid gap-12 lg:grid-cols-2">
        <div className="space-y-5">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-14 w-full max-w-xl" />
          <Skeleton className="h-14 w-4/5" />
          <Skeleton className="h-24 w-full max-w-xl" />
          <div className="flex gap-3"><Skeleton className="h-12 w-44" /><Skeleton className="h-12 w-40" /></div>
        </div>
        <Skeleton className="min-h-96 rounded-2xl" />
      </div>
    </div>
  );
}
