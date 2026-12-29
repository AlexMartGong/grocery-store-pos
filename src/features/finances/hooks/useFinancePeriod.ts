import { useState } from "react";
import { todayInStoreZone, yearMonthOf } from "../../../shared/utils/dates";
import { periodLabel, periodRange, shiftAnchor, type PeriodMode } from "../utils/period";

export const useFinancePeriod = () => {
  const [state, setState] = useState<{ mode: PeriodMode; anchor: string }>(() => ({
    mode: "month",
    anchor: todayInStoreZone(),
  }));
  // Re-read every render so "Siguiente" stays right past midnight.
  const today = todayInStoreZone();
  const { mode, anchor } = state;
  const { startDate, endDate } = periodRange(mode, anchor);
  const isCurrent = startDate <= today && today <= endDate;

  return {
    mode,
    startDate,
    endDate,
    isCurrent,
    label: periodLabel(mode, anchor, yearMonthOf(today).year),
    // Keeps what is on screen: the current period stays current, otherwise the anchor date decides.
    setMode: (next: PeriodMode) =>
      setState({ mode: next, anchor: isCurrent ? today : anchor }),
    goPrev: () => setState((s) => ({ ...s, anchor: shiftAnchor(s.mode, s.anchor, -1) })),
    goNext: () => {
      if (!isCurrent) setState((s) => ({ ...s, anchor: shiftAnchor(s.mode, s.anchor, 1) }));
    },
  };
};

export type FinancePeriod = ReturnType<typeof useFinancePeriod>;
