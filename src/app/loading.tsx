import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

export default function RootLoading() {
  return (
    <main
      aria-busy="true"
      aria-label="Carregando Fluxivo"
      className="mx-auto grid min-h-[70vh] w-full max-w-7xl content-center gap-6 px-4 py-16 sm:px-6"
      data-state="loading"
      id="conteudo-principal"
    >
      <Skeleton className="h-8 w-44" />
      <Card>
        <CardContent className="grid gap-4 p-6">
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-5 w-full max-w-2xl" />
          <Skeleton className="h-5 w-5/6 max-w-xl" />
        </CardContent>
      </Card>
      <span className="sr-only">Carregando conteúdo…</span>
    </main>
  )
}
