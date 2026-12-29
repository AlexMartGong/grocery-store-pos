import { ArrowDownCircle, ArrowUpCircle, MinusCircle, Wallet } from "lucide-react";
import { formatMoney } from "../../sales/utils/format";
import { MOVEMENT_TYPES } from "../utils/movementTypes";
import type { FinanceSummaryResponse, FinancialMovementType } from "../types";

const cardClass = "rounded-xl border border-slate-200 bg-white p-4 shadow-sm";
const titleClass = "flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-500";
const figureClass = "mt-1 text-2xl font-bold tabular-nums";

const TYPE_TOTALS: [FinancialMovementType, keyof Omit<FinanceSummaryResponse, "byConcept">][] = [
  ["RESTOCK", "totalRestocks"],
  ["EXPENSE", "totalExpenses"],
  ["CAPITAL_INJECTION", "totalCapitalInjections"],
];

const BalanceCard = ({ title, value }: { title: string; value: string }) => {
  const n = Number(value);
  const [Icon, color, word] =
    n > 0.0049
      ? [ArrowUpCircle, "text-emerald-700", "Positivo"]
      : n < -0.0049
        ? [ArrowDownCircle, "text-rose-600", "Negativo"]
        : [MinusCircle, "text-slate-700", "En cero"];
  return (
    <div className={cardClass}>
      <p className={titleClass}>{title}</p>
      <p className={`${figureClass} ${color}`}>{formatMoney(value)}</p>
      <p className={`mt-1 flex items-center gap-1.5 text-xs font-medium ${color}`}>
        <Icon size={14} aria-hidden />
        {word}
      </p>
    </div>
  );
};

export const SummaryCards = ({
  summary,
  loading,
}: {
  summary: FinanceSummaryResponse | undefined;
  loading: boolean;
}) => {
  if (!summary) {
    return (
      <div
        role="status"
        aria-label="Cargando resumen"
        className="h-72 animate-pulse rounded-xl bg-slate-200/70"
      />
    );
  }
  return (
    <div
      aria-busy={loading}
      className={`grid grid-cols-1 gap-4 transition-opacity sm:grid-cols-6 ${loading ? "opacity-60" : ""}`}
    >
      <div className={`${cardClass} sm:col-span-6`}>
        <p className={titleClass}>
          <Wallet size={14} aria-hidden />
          Entradas de operación
        </p>
        <p className={`${figureClass} text-slate-900`}>
          {formatMoney(summary.totalOperatingIncome)}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Ventas cobradas {formatMoney(summary.salesCollected)} + Abonos{" "}
          {formatMoney(summary.creditPaymentsCollected)}
        </p>
      </div>
      {TYPE_TOTALS.map(([type, key]) => {
        const { plural, Icon } = MOVEMENT_TYPES[type];
        return (
          <div key={type} className={`${cardClass} sm:col-span-2`}>
            <p className={titleClass}>
              <Icon size={14} aria-hidden />
              {plural}
            </p>
            <p className={`${figureClass} text-slate-900`}>{formatMoney(summary[key])}</p>
          </div>
        );
      })}
      <div className="sm:col-span-3">
        <BalanceCard title="Balance operativo" value={summary.operatingBalance} />
      </div>
      <div className="sm:col-span-3">
        <BalanceCard title="Balance neto (con inyecciones)" value={summary.netBalance} />
      </div>
    </div>
  );
};
