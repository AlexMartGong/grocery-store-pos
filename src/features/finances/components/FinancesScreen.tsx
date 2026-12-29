import { useCallback, useState } from "react";
import { Banknote, Plus } from "lucide-react";
import { CardError } from "../../../shared/components/ui/CardError";
import { PeriodNav } from "../../../shared/components/ui/PeriodNav";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { useCashShiftStore } from "../../cash/store/cashShiftStore";
import { getFinanceSummary } from "../api/financesApi";
import { useFinancePeriod } from "../hooks/useFinancePeriod";
import { useMovements } from "../hooks/useMovements";
import { mapFinancesError } from "../utils/errorMessages";
import type { FinancialMovementResponse } from "../types";
import { ConceptBreakdown } from "./ConceptBreakdown";
import { MovementModal } from "./MovementModal";
import { MovementsHistory } from "./MovementsHistory";
import { SummaryCards } from "./SummaryCards";

const MODES = [
  { value: "month", text: "Mes" },
  { value: "week", text: "Semana" },
] as const;

export const FinancesScreen = () => {
  const period = useFinancePeriod();
  const { startDate, endDate, mode } = period;
  const shiftId = useCashShiftStore((s) => s.currentShift?.id);

  const fetchSummary = useCallback(
    () => getFinanceSummary(startDate, endDate),
    [startDate, endDate],
  );
  const summary = useAsyncData(fetchSummary, mapFinancesError);
  const history = useMovements(startDate, endDate, shiftId);

  const [modal, setModal] = useState<{ open: boolean; movement: FinancialMovementResponse | null }>(
    { open: false, movement: null },
  );

  const reloadAll = () => {
    summary.reload();
    history.reload();
  };
  const periodName = mode === "month" ? "Mes" : "Semana";

  return (
    <div className="px-4 py-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-center gap-3">
          <div className="mr-auto flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
              <Banknote size={20} aria-hidden />
            </span>
            <h1 className="text-2xl font-semibold text-slate-900">Finanzas</h1>
          </div>
          <div role="group" aria-label="Tipo de periodo" className="flex rounded-md border border-slate-300 bg-white p-0.5">
            {MODES.map((m) => (
              <button
                key={m.value}
                type="button"
                aria-pressed={mode === m.value}
                onClick={() => period.setMode(m.value)}
                className={`rounded px-3 py-2.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 ${
                  mode === m.value ? "bg-slate-800 text-white" : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                {m.text}
              </button>
            ))}
          </div>
          <PeriodNav
            label={period.label}
            prevLabel={`${periodName} anterior`}
            nextLabel={`${periodName} siguiente`}
            onPrev={period.goPrev}
            onNext={period.goNext}
            nextDisabled={period.isCurrent}
          />
          <button
            type="button"
            onClick={() => setModal({ open: true, movement: null })}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
          >
            <Plus size={16} aria-hidden />
            Registrar movimiento
          </button>
        </header>

        {summary.error ? (
          <CardError message={summary.error} />
        ) : (
          <>
            <SummaryCards summary={summary.data} loading={summary.loading} />
            {summary.data && (
              <ConceptBreakdown rows={summary.data.byConcept} loading={summary.loading} />
            )}
          </>
        )}

        <MovementsHistory
          history={history}
          onEdit={(movement) => setModal({ open: true, movement })}
          onChanged={reloadAll}
        />
      </div>

      <MovementModal
        open={modal.open}
        movement={modal.movement}
        onClose={() => setModal((m) => ({ ...m, open: false }))}
        onChanged={reloadAll}
      />
    </div>
  );
};
