import { CheckCircle, WarningCircle } from "@phosphor-icons/react/dist/ssr";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function PageFeedback({ success, error }: { success?: string; error?: string }) {
  if (!success && !error) return null;
  return (
    <Alert
      aria-live={error ? "assertive" : "polite"}
      role={error ? "alert" : "status"}
      variant={error ? "destructive" : "default"}
    >
      {error ? <WarningCircle aria-hidden="true" /> : <CheckCircle aria-hidden="true" className="text-success" />}
      <AlertTitle>{error ? "Ação não concluída" : "Tudo certo"}</AlertTitle>
      <AlertDescription>{error ?? success}</AlertDescription>
    </Alert>
  );
}
