import { CalendarDays } from "lucide-react";
import type { MonthlySales } from "../hooks/useMonthlySales";
import { PeriodNav } from "../../../shared/components/ui/PeriodNav";
import { CardError } from "../../../shared/components/ui/CardError";
import { FiguresPanel } from "./SalesFigures";

export const SalesMonthCard = ({ monthly }: { monthly: MonthlySales }) => (
  <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:p-8">
    <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sky-100 text-sky-600">
          <CalendarDays size={16} aria-hidden />
        </span>
        <h2 className="text-base font-semibold text-slate-900">Ventas del mes</h2>
      </div>
      <PeriodNav
        label={monthly.label}
        prevLabel="Mes anterior"
        nextLabel="Mes siguiente"
        onPrev={monthly.goPrev}
        onNext={monthly.goNext}
        nextDisabled={monthly.isCurrentMonth}
        compact
      />
    </header>
    {monthly.error ? (
      <CardError message={monthly.error} />
    ) : (
      <FiguresPanel
        figures={
          monthly.month && {
            collected: monthly.month.totalCollected,
            onCredit: monthly.month.totalOnCredit,
            tickets: monthly.month.totalTickets,
          }
        }
        loading={monthly.loading}
        loadingLabel="Cargando ventas del mes"
      />
    )}
  </article>
);
