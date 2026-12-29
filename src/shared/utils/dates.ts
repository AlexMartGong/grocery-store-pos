// Shared LocalDate helpers (dashboard, finances). Every "YYYY-MM-DD" string is handled as UTC midnight
// (`new Date(iso)` parses a bare date that way), so arithmetic and formatting pin `timeZone: "UTC"`;
// otherwise America/Mexico_City renders the previous day. "Today" itself comes from the store zone,
// the same day boundary the backend uses.

const STORE_ZONE = "America/Mexico_City";

const TODAY_FMT = new Intl.DateTimeFormat("en-US", {
  timeZone: STORE_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Today in the store zone as "YYYY-MM-DD", joined from parts so no locale pattern is assumed. */
export const todayInStoreZone = (): string => {
  const parts = TODAY_FMT.formatToParts(new Date());
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
};

export const addDays = (iso: string, days: number): string => {
  const d = new Date(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

/** Monday of the week containing `iso` (weeks run Monday–Sunday, like the backend). */
export const mondayOf = (iso: string): string =>
  addDays(iso, -((new Date(iso).getUTCDay() + 6) % 7));

const DAY_NAMES = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

export const dayNameOf = (iso: string): string => DAY_NAMES[new Date(iso).getUTCDay()];

/** Year and month (1–12) of a "YYYY-MM-DD" string. */
export const yearMonthOf = (iso: string) => ({
  year: Number(iso.slice(0, 4)),
  month: Number(iso.slice(5, 7)),
});

/** Moves `delta` months from year/month (1–12), rolling the year over. */
export const shiftMonth = (year: number, month: number, delta: number) => {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
};

const DAY_SHORT_FMT = new Intl.DateTimeFormat("es-MX", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/** "30 nov" */
export const formatDayShort = (iso: string): string => DAY_SHORT_FMT.format(new Date(iso));

/** "30 nov – 6 dic"; years are added when the week crosses a year or is not in `currentYear`. */
export const formatWeekRange = (start: string, end: string, currentYear: number): string => {
  const startYear = Number(start.slice(0, 4));
  const endYear = Number(end.slice(0, 4));
  if (startYear !== endYear) {
    return `${formatDayShort(start)} ${startYear} – ${formatDayShort(end)} ${endYear}`;
  }
  const suffix = endYear === currentYear ? "" : ` ${endYear}`;
  return `${formatDayShort(start)} – ${formatDayShort(end)}${suffix}`;
};

const MONTH_FMT = new Intl.DateTimeFormat("es-MX", { month: "long", timeZone: "UTC" });

/** "Diciembre 2026" */
export const formatMonthYear = (year: number, month: number): string => {
  const name = MONTH_FMT.format(new Date(Date.UTC(year, month - 1, 1)));
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${year}`;
};
