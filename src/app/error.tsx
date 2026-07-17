"use client"

import { WarningCircle } from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card"

export default function RootError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto grid min-h-[70vh] w-full max-w-3xl place-items-center px-4 py-16" id="conteudo-principal">
      <Card className="w-full border-danger/50" data-state="error" role="alert">
        <CardHeader>
          <WarningCircle aria-hidden="true" className="mb-3 text-danger" size={32} weight="duotone" />
          <h1 className="text-2xl font-semibold tracking-tight">Não foi possível abrir esta página</h1>
          <CardDescription>
            Tente novamente. Se o problema continuar, volte mais tarde; nenhuma informação foi alterada.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={reset}>Tentar novamente</Button>
        </CardContent>
      </Card>
    </main>
  )
}
