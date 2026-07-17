import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function AuthLoading() {
  return (
    <Card aria-busy="true" aria-label="Carregando tela de acesso" className="w-full">
      <span className="sr-only">Carregando tela de acesso…</span>
      <CardHeader className="space-y-4 border-b pb-5">
        <Skeleton className="size-11 rounded-xl" />
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-9 w-3/4" />
        <Skeleton className="h-10 w-full" />
      </CardHeader>
      <CardContent className="space-y-4 p-6">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
      </CardContent>
    </Card>
  );
}
