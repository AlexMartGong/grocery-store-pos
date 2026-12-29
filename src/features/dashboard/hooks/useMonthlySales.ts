import { useCallback, useState } from "react";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { getSalesMonthly } from "../api/dashboardApi";
import { formatMonthYear, shiftMonth, todayInStoreZone, yearMonthOf } from "../../../shared/utils/dates";
import { mapDashboardError } from "../utils/errorMessages";

export const useMonthlySales = () => {
  const [period, setPeriod] = useState(() => yearMonthOf(todayInStoreZone()));
  const current = yearMonthOf(todayInStoreZone());
  const isCurrentMonth = period.year === current.year && period.month === current.month;
  const isFuture = (p: { year: number; month: number }) =>
    p.year * 12 + p.month > current.year * 12 + current.month;

  const { year, month } = period;
  const fetchMonth = useCallback(() => getSalesMonthly(year, month), [year, month]);
  const { data, loading, error, reload } = useAsyncData(fetchMonth, mapDashboardError);

  return {
    month: data,
    loading,
    error,
    reload,
    isCurrentMonth,
    label: formatMonthYear(year, month),
    goPrev: () => setPeriod((p) => shiftMonth(p.year, p.month, -1)),
    goNext: () =>
      setPeriod((p) => {
        const next = shiftMonth(p.year, p.month, 1);
        return isFuture(next) ? p : next;
      }),
  };
};

export type MonthlySales = ReturnType<typeof useMonthlySales>;
