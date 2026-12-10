import { useId } from "react";
import { formatCOP, type spendSummary } from "@/lib/pricing";

function SummaryFigure({
  label,
  value,
  className,
  children,
}: {
  label: string;
  value: string;
  className: string;
  children?: React.ReactNode;
}) {
  const id = useId();
  return (
    <div className={`flex flex-col gap-1 rounded-xl border px-3 py-2.5 sm:px-4 sm:py-3.5 ${className}`}>
      <dt id={id} className="text-xs text-fg-dark sm:text-sm">
        {label}
      </dt>
      <dd aria-labelledby={id} className="text-base font-bold tabular-nums sm:text-2xl">
        {value}
      </dd>
      {children}
    </div>
  );
}

export default function SpendSummary({ summary }: { summary: ReturnType<typeof spendSummary> }) {
  return (
    <section aria-label="Resumen de gasto" className="hidden sm:block">
      <dl className="grid grid-cols-3 gap-2 sm:gap-3">
        <SummaryFigure
          label="Gastado"
          value={formatCOP(summary.spent)}
          className="border-green/40 bg-green/10 text-green"
        />
        <SummaryFigure
          label="Por comprar"
          value={formatCOP(summary.pending)}
          className="border-bg-highlight bg-bg-dark text-yellow"
        />
        <SummaryFigure
          label="Total lista"
          value={formatCOP(summary.total)}
          className="border-bg-highlight bg-bg-dark text-fg"
        >
          {summary.missingPrice > 0 && (
            <dd className="text-xs text-yellow">{summary.missingPrice} sin precio</dd>
          )}
        </SummaryFigure>
      </dl>
    </section>
  );
}
