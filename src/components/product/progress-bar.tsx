type ProgressBarProps = {
  value: number;
  label: string;
  valueLabel?: string;
  className?: string;
};

export function ProgressBar({ value, label, valueLabel, className = "" }: ProgressBarProps) {
  const visualValue = Math.max(0, Math.min(value, 100));

  return (
    <div className={className}>
      <div className="mb-2 flex items-center justify-between gap-4 text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono font-medium text-foreground">{valueLabel ?? `${value}%`}</span>
      </div>
      <div
        aria-label={label}
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={visualValue}
        className="h-2.5 overflow-hidden rounded-full bg-muted"
        role="progressbar"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width]"
          style={{ width: `${visualValue}%` }}
        />
      </div>
      {value > 100 ? (
        <p className="mt-2 text-xs font-medium text-success-foreground">Excedente de {value - 100}% mostrado separadamente.</p>
      ) : null}
    </div>
  );
}
