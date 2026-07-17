import Link from "next/link";
import { Info } from "@phosphor-icons/react/dist/ssr";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export type LegalSection = {
  title: string;
  paragraphs: readonly string[];
  items?: readonly string[];
};

type LegalPageProps = {
  eyebrow: string;
  title: string;
  description: string;
  sections: readonly LegalSection[];
};

export function LegalPage({ eyebrow, title, description, sections }: LegalPageProps) {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
      <header className="max-w-3xl">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">{eyebrow}</p>
          <Badge variant="secondary">Texto preliminar · Fase 1</Badge>
        </div>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-5xl">{title}</h1>
        <p className="mt-5 text-base leading-7 text-muted-foreground sm:text-lg">{description}</p>
        <p className="mt-4 font-mono text-xs text-muted-foreground">Atualizado em 15 jul. 2026</p>
      </header>

      <Alert className="mt-8 border-primary/20 bg-primary/5 p-4" role="note">
        <Info aria-hidden="true" className="size-5 text-primary" weight="fill" />
        <AlertTitle>Documento em preparação</AlertTitle>
        <AlertDescription>
          Este resumo acompanha o comportamento planejado do MVP. A versão jurídica será revisada antes do lançamento e poderá ser ajustada sem ampliar o uso de dados definido no produto.
        </AlertDescription>
      </Alert>

      <div className="mt-12 space-y-10">
        {sections.map((section) => (
          <section aria-labelledby={`legal-${section.title.toLowerCase().replaceAll(" ", "-")}`} key={section.title}>
            <h2
              className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
              id={`legal-${section.title.toLowerCase().replaceAll(" ", "-")}`}
            >
              {section.title}
            </h2>
            <div className="mt-3 space-y-3 text-sm leading-7 text-muted-foreground sm:text-base">
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              {section.items ? (
                <ul className="list-disc space-y-2 pl-5 marker:text-primary">
                  {section.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          </section>
        ))}
      </div>

      <div className="mt-14 flex flex-wrap gap-3 border-t pt-8">
        <Button asChild>
          <Link href="/">Voltar ao início</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/cadastro">Conhecer o cadastro</Link>
        </Button>
      </div>
    </div>
  );
}
