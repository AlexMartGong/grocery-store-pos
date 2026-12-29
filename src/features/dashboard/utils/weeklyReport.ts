import type { AgentWeeklyReportDTO } from "../../../shared/api/agentApi";
import type { SalesWeeklyResponse } from "../types";
import { dayNameOf } from "../../../shared/utils/dates";

// BigDecimal arrives as a JSON number despite the `string` type; Number() accepts both.
const money = (value: string): string => Number(value).toFixed(2);

export const toWeeklyReportDTO = (week: SalesWeeklyResponse): AgentWeeklyReportDTO => ({
  startDate: week.startDate,
  endDate: week.endDate,
  days: week.days.map((day) => ({
    dayName: dayNameOf(day.date),
    date: day.date,
    collected: money(day.collected),
  })),
  totalCollected: money(week.totalCollected),
  totalOnCredit: money(week.totalOnCredit),
  totalTickets: week.totalTickets,
});
