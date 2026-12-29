import { CalendarRange, Loader2, Printer } from "lucide-react";
import type { WeeklySales } from "../hooks/useWeeklySales";
import { usePrintWeeklyReport } from "../hooks/usePrintWeeklyReport";
import { PeriodNav } from "../../../shared/components/ui/PeriodNav";
import { CardError } from "../../../shared/components/ui/CardError";
import { FiguresPanel } from "./SalesFigures";
import { WeekBreakdown } from "./WeekBreakdown";

export const SalesWeekCard = ({ weekly }: { weekly: WeeklySales }) => {
  const { week, loading, error, isCurrentWeek } = weekly;
  const { printing, print } = usePrintWeeklyReport();
  const canPrint = !loading && !error && week !== undefined && !printing;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:p-8">
      <header className="mb-6 flex flex-wrap items-center gap-3">
        <div className="mr-auto flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-100 text-violet-600">
            <CalendarRange size={16} aria-hidden />
          </span>
          <h2 className="text-base font-semibold text-slate-900">Ventas de la semana</h2>
        </div>
        <PeriodNav
          label={weekly.rangeLabel}
          prevLabel="Semana anterior"
          nextLabel="Semana siguiente"
          onPrev={weekly.goPrev}
          onNext={weekly.goNext}
          nextDisabled={isCurrentWeek}
        />
        {!isCurrentWeek && (
          <button
            type="button"
            onClick={weekly.goCurrent}
            className="rounded-md px-3 py-2.5 text-sm font-medium text-slate-700 underline-offset-4 hover:bg-slate-100 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
          >
            Esta semana
          </button>
        )}
        <button
          type="button"
          onClick={() => week && void print(week)}
          disabled={!canPrint}
          className="inline-flex w-48 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-slate-800 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {printing ? (
            <Loader2 size={16} className="animate-spin" aria-hidden />
          ) : (
            <Printer size={16} aria-hidden />
          )}
          {printing ? "Imprimiendo…" : "Imprimir resumen"}
        </button>
      </header>

      {error ? (
        <CardError message={error} />
      ) : (
        <>
          <WeekBreakdown
            days={week?.days}
            loading={loading}
            todayDate={isCurrentWeek ? weekly.today : null}
          />
          <footer className="mt-6 border-t border-slate-100 pt-6">
            <div className="md:ml-auto md:max-w-sm">
              <FiguresPanel
                figures={
                  week && {
                    collected: week.totalCollected,
                    onCredit: week.totalOnCredit,
                    tickets: week.totalTickets,
                  }
                }
                loading={loading}
                collectedLabel="Total cobrado"
                loadingLabel="Cargando totales de la semana"
              />
            </div>
          </footer>
        </>
      )}
    </section>
  );
};
