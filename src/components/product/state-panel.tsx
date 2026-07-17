import type { ReactNode } from "react";

import { Card, CardContent } from "@/components/ui/card";

type StatePanelProps = {
  state: "loading" | "empty" | "error" | "invitation" | "success";
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
  titleLevel?: 1 | 2;
};

export function StatePanel({ state, title, description, icon, action, titleLevel = 2 }: StatePanelProps) {
  return (
    <Card className="border-dashed" data-state={state}>
      <CardContent className="flex min-h-72 flex-col items-center justify-center px-6 py-12 text-center">
        {icon ? (
          <div className="mb-5 grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary" aria-hidden="true">
            {icon}
          </div>
        ) : null}
        {titleLevel === 1 ? (
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        ) : (
          <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        )}
        <p className="mt-2 max-w-lg text-sm leading-6 text-muted-foreground">{description}</p>
        {action ? <div className="mt-6">{action}</div> : null}
      </CardContent>
    </Card>
  );
}
