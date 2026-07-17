import type { ReactNode } from "react";

import { Card, CardContent, CardHeader } from "@/components/ui/card";

type AuthCardProps = {
  eyebrow: string;
  title: string;
  description: string;
  icon: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
};

export function AuthCard({ eyebrow, title, description, icon, children, footer }: AuthCardProps) {
  return (
    <Card className="border-border/80 bg-card shadow-lg shadow-primary/5">
      <CardHeader className="space-y-4 border-b pb-5">
        <div className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">{icon}</div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">{eyebrow}</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{title}</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
        </div>
      </CardHeader>
      <CardContent className="space-y-5 p-5 sm:p-6">
        {children}
        {footer ? <div className="border-t pt-5 text-center text-sm text-muted-foreground">{footer}</div> : null}
      </CardContent>
    </Card>
  );
}
