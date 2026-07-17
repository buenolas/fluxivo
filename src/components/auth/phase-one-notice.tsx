import { Info } from "@phosphor-icons/react/dist/ssr";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

type PhaseOneNoticeProps = {
  message?: string;
};

export function PhaseOneNotice({
  message = "A autenticação será conectada com segurança na Fase 2. Nenhum dado é enviado por esta tela agora.",
}: PhaseOneNoticeProps) {
  return (
    <Alert className="border-primary/20 bg-primary/5 p-3" role="note">
      <Info aria-hidden="true" className="size-4 text-primary" weight="fill" />
      <AlertTitle>Demonstração da Fase 1</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}
