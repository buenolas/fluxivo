import type { ReactNode } from "react";

type PageHeaderProps = {
  eyebrow?: string;
  title: string;
  description: string;
  action?: ReactNode;
};

export function PageHeader({ eyebrow, title, description, action }: PageHeaderProps) {
  return (
    <header className="relative flex flex-col gap-6 overflow-hidden rounded-3xl bg-brand-deep px-6 py-7 text-white shadow-[0_18px_50px_oklch(0.25_0.08_258/0.18)] sm:flex-row sm:items-end sm:justify-between sm:px-8 sm:py-9">
      <div aria-hidden="true" className="absolute -right-16 -top-24 size-72 rounded-full bg-brand-cyan/20 blur-3xl" />
      <div className="relative min-w-0">
        {eyebrow ? <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-brand-cyan">{eyebrow}</p> : null}
        <h1 className="text-3xl font-bold tracking-[-0.025em] text-white sm:text-4xl">{title}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-white/70 sm:text-base">{description}</p>
      </div>
      {action ? <div className="relative shrink-0 [&_[data-variant=default]]:bg-white [&_[data-variant=default]]:text-brand-deep [&_[data-variant=default]]:hover:bg-white/90 [&_[data-variant=outline]]:border-white/25 [&_[data-variant=outline]]:bg-white [&_[data-variant=outline]]:text-brand-deep [&_[data-variant=outline]]:hover:bg-white/90 [&_[data-variant=outline]]:hover:text-brand-deep">{action}</div> : null}
    </header>
  );
}
