import { useState } from "react";
import { formatMoney } from "../../sales/utils/format";
import type { ConceptTotal, FinancialMovementType } from "../types";
import { TypeBadge } from "./TypeBadge";
import { TypeFilter } from "./TypeFilter";

export const ConceptBreakdown = ({ rows, loading }: { rows: ConceptTotal[]; loading: boolean }) => {
  const [type, setType] = useState<FinancialMovementType | "">("");
  const filtered = type ? rows.filter((r) => r.type === type) : rows;

  return (
    <section
      aria-busy={loading}
      className={`space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-opacity md:p-8 ${loading ? "opacity-60" : ""}`}
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-slate-900">Desglose por concepto</h2>
        <TypeFilter value={type} onChange={setType} label="Filtrar desglose por tipo" />
      </header>
      {filtered.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-400">Sin movimientos en este periodo.</p>
      ) : (
        <>
          <table className="hidden w-full text-sm md:table">
            <thead className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="py-2 font-medium">Concepto</th>
                <th className="py-2 font-medium">Tipo</th>
                <th className="py-2 text-right font-medium">Movimientos</th>
                <th className="py-2 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filtered.map((r) => (
                <tr key={`${r.type}|${r.concept}`}>
                  <td className="py-2.5 pr-3 break-words">{r.concept}</td>
                  <td className="py-2.5">
                    <TypeBadge type={r.type} />
                  </td>
                  <td className="py-2.5 text-right tabular-nums">{r.count}</td>
                  <td className="py-2.5 text-right font-semibold tabular-nums text-slate-900">
                    {formatMoney(r.totalAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="space-y-3 md:hidden">
            {filtered.map((r) => (
              <li key={`${r.type}|${r.concept}`} className="space-y-2 rounded-lg border border-slate-200 p-3">
                <div className="flex items-start justify-between gap-2 text-sm">
                  <span className="min-w-0 break-words font-medium text-slate-900">{r.concept}</span>
                  <span className="shrink-0 font-semibold tabular-nums text-slate-900">
                    {formatMoney(r.totalAmount)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <TypeBadge type={r.type} />
                  <span className="text-xs text-slate-500">
                    {r.count} {r.count === 1 ? "movimiento" : "movimientos"}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
};
