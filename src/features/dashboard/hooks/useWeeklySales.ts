import { useCallback, useState } from "react";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { getSalesWeekly } from "../api/dashboardApi";
import { addDays, formatWeekRange, mondayOf, todayInStoreZone, yearMonthOf } from "../../../shared/utils/dates";
import { mapDashboardError } from "../utils/errorMessages";

export const useWeeklySales = () => {
  // Monday of the week on screen. `today` is re-read every render so "Hoy" and the disabled
  // "Siguiente" stay right if the screen stays open past midnight.
  const [monday, setMonday] = useState(() => mondayOf(todayInStoreZone()));
  const today = todayInStoreZone();
  const currentMonday = mondayOf(today);
  const isCurrentWeek = monday === currentMonday;

  const fetchWeek = useCallback(() => getSalesWeekly(monday), [monday]);
  const { data, loading, error, reload } = useAsyncData(fetchWeek, mapDashboardError);

  return {
    week: data,
    loading,
    error,
    reload,
    today,
    isCurrentWeek,
    rangeLabel: formatWeekRange(monday, addDays(monday, 6), yearMonthOf(today).year),
    goPrev: () => setMonday((m) => addDays(m, -7)),
    goNext: () => setMonday((m) => (m < currentMonday ? addDays(m, 7) : m)),
    goCurrent: () => setMonday(currentMonday),
  };
};

export type WeeklySales = ReturnType<typeof useWeeklySales>;
