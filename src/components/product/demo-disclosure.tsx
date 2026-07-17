import { Flask } from "@phosphor-icons/react/dist/ssr";

export function DemoDisclosure() {
  return (
    <div className="flex items-start gap-3 border-b border-warning bg-warning/15 px-4 py-2.5 text-xs leading-5 text-brand-deep sm:px-6">
      <Flask aria-hidden="true" className="mt-0.5 size-4 shrink-0" weight="fill" />
      <p>
        <strong>Protótipo do domínio.</strong> A autenticação está ativa, mas os dados, pessoas e valores desta interface continuam fictícios até as próximas fases.
      </p>
    </div>
  );
}
