import { CheckCircle, WarningCircle } from "@phosphor-icons/react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export type AuthFeedbackValue = {
  tone: "error" | "success";
  title: string;
  message: string;
};

export function AuthFeedback({ feedback }: { feedback: AuthFeedbackValue }) {
  const Icon = feedback.tone === "success" ? CheckCircle : WarningCircle;

  return (
    <Alert
      aria-atomic="true"
      aria-live={feedback.tone === "error" ? "assertive" : "polite"}
      className={feedback.tone === "success" ? "border-success/30 bg-success/8 text-success-foreground" : undefined}
      role={feedback.tone === "error" ? "alert" : "status"}
      variant={feedback.tone === "error" ? "destructive" : "default"}
    >
      <Icon aria-hidden="true" className="size-4" weight="fill" />
      <AlertTitle>{feedback.title}</AlertTitle>
      <AlertDescription>{feedback.message}</AlertDescription>
    </Alert>
  );
}
