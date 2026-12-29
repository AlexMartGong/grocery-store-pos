import {
  addDays,
  formatMonthYear,
  formatWeekRange,
  mondayOf,
  shiftMonth,
  yearMonthOf,
} from "../../../shared/utils/dates";

export type PeriodMode = "month" | "week";

const firstOfMonth = (year: number, month: number) =>
  `${year}-${String(month).padStart(2, "0")}-01`;

/** Inclusive `startDate`/`endDate` of the month or Monday–Sunday week containing `anchor`. */
export const periodRange = (mode: PeriodMode, anchor: string) => {
  if (mode === "week") {
    const startDate = mondayOf(anchor);
    return { startDate, endDate: addDays(startDate, 6) };
  }
  const { year, month } = yearMonthOf(anchor);
  const next = shiftMonth(year, month, 1);
  return {
    startDate: firstOfMonth(year, month),
    endDate: addDays(firstOfMonth(next.year, next.month), -1),
  };
};

/** An anchor date inside the period `delta` steps away. */
export const shiftAnchor = (mode: PeriodMode, anchor: string, delta: number): string => {
  if (mode === "week") return addDays(anchor, delta * 7);
  const { year, month } = yearMonthOf(anchor);
  const next = shiftMonth(year, month, delta);
  return firstOfMonth(next.year, next.month);
};

export const periodLabel = (mode: PeriodMode, anchor: string, currentYear: number): string => {
  if (mode === "week") {
    const { startDate, endDate } = periodRange(mode, anchor);
    return formatWeekRange(startDate, endDate, currentYear);
  }
  const { year, month } = yearMonthOf(anchor);
  return formatMonthYear(year, month);
};
