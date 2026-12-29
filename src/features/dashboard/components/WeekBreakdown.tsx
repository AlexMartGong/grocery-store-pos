import { formatMoney } from "../../sales/utils/format";
import type { SalesWeeklyDay } from "../types";
import { dayNameOf, formatDayShort } from "../../../shared/utils/dates";

interface WeekBreakdownProps {
  days: SalesWeeklyDay[] | undefined;
  loading: boolean;
  /** Date to flag as "Hoy", or null when the week on screen is not the current one. */
  todayDate: string | null;
}

const TodayBadge = () => (
  <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
    Hoy
  </span>
);

// Display-only check: a zero credit stays muted so amber only marks money actually owed.
const creditClass = (onCredit: string) =>
  Number(onCredit) > 0 ? "text-amber-700" : "text-slate-400";

const SKELETON_ROWS = Array.from({ length: 7 }, (_, i) => i);

const Bar = ({ className = "" }: { className?: string }) => (
  <span className="block h-5 py-1">
    <span className={`block h-3 animate-pulse rounded bg-slate-200/70 ${className}`} />
  </span>
);

export const WeekBreakdown = ({ days, loading, todayDate }: WeekBreakdownProps) => {
  const busy = `transition-opacity ${loading && days ? "opacity-60" : ""}`;

  return (
    <div aria-busy={loading} className={busy}>
      {!days && <span className="sr-only" role="status">Cargando ventas de la semana</span>}

      {/* lg, not md: the store sidebar takes 256px from md up, so five columns only fit from lg. */}
      <div className="hidden overflow-hidden rounded-lg border border-slate-200 lg:block">
        <table className="w-full table-fixed text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="w-40 px-4 py-3 font-medium">Día</th>
              <th className="px-4 py-3 font-medium">Fecha</th>
              <th className="w-20 px-4 py-3 text-right font-medium">Tickets</th>
              <th className="w-32 px-4 py-3 text-right font-medium">Fiados</th>
              <th className="w-36 px-4 py-3 text-right font-medium">Cobrado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {days
              ? days.map((day) => {
                  const isToday = day.date === todayDate;
                  return (
                    <tr
                      key={day.date}
                      aria-current={isToday ? "date" : undefined}
                      className={isToday ? "bg-emerald-50/60" : undefined}
                    >
                      <td className="px-4 py-3 font-medium text-slate-900">
                        <span className="inline-flex items-center gap-2">
                          {dayNameOf(day.date)}
                          {isToday && <TodayBadge />}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500">{formatDayShort(day.date)}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-500">
                        {day.tickets}
                      </td>
                      <td className={`px-4 py-3 text-right tabular-nums ${creditClass(day.onCredit)}`}>
                        {formatMoney(day.onCredit)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900">
                        {formatMoney(day.collected)}
                      </td>
                    </tr>
                  );
                })
              : SKELETON_ROWS.map((i) => (
                  <tr key={i} aria-hidden>
                    <td className="px-4 py-3"><Bar className="w-20" /></td>
                    <td className="px-4 py-3"><Bar className="w-14" /></td>
                    <td className="px-4 py-3"><Bar className="ml-auto w-8" /></td>
                    <td className="px-4 py-3"><Bar className="ml-auto w-16" /></td>
                    <td className="px-4 py-3"><Bar className="ml-auto w-20" /></td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>

      <ul className="space-y-2 lg:hidden">
        {days
          ? days.map((day) => {
              const isToday = day.date === todayDate;
              return (
                <li
                  key={day.date}
                  aria-current={isToday ? "date" : undefined}
                  className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 ${
                    isToday ? "border-emerald-200 bg-emerald-50/60" : "border-slate-200"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-sm font-medium text-slate-900">
                      {dayNameOf(day.date)}
                      {isToday && <TodayBadge />}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDayShort(day.date)} · {day.tickets}{" "}
                      {day.tickets === 1 ? "ticket" : "tickets"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold tabular-nums text-slate-900">
                      {formatMoney(day.collected)}
                    </p>
                    <p className={`text-xs tabular-nums ${creditClass(day.onCredit)}`}>
                      Fiados {formatMoney(day.onCredit)}
                    </p>
                  </div>
                </li>
              );
            })
          : SKELETON_ROWS.map((i) => (
              <li key={i} aria-hidden className="rounded-lg border border-slate-200 px-3 py-2.5">
                <Bar className="w-24" />
                <Bar className="w-32" />
              </li>
            ))}
      </ul>
    </div>
  );
};
