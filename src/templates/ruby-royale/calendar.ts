import { formatWeddingDate } from "@/lib/format-wedding-date";
import { isCalendarDate } from "@/lib/publish-readiness";
import { validReceptionDate } from "@/lib/reception-date";

export interface CalendarEntry {
  date: string;
  label?: "Marriage" | "Reception";
}

/** Each page represents one month. A shared day has two entries and one marker. */
export function calendarPages(wedding?: string, reception?: string): CalendarEntry[][] {
  if (!wedding || !isCalendarDate(wedding)) return [];
  const date = wedding.trim().slice(0, 10);
  const second = validReceptionDate(date, reception);
  if (!second) return [[{ date }]];

  const marriage: CalendarEntry = { date, label: "Marriage" };
  const party: CalendarEntry = { date: second, label: "Reception" };
  return date.slice(0, 7) === second.slice(0, 7) ? [[marriage, party]] : [[marriage], [party]];
}

export function calendarLabel({ date, label }: CalendarEntry) {
  if (!label) return formatWeddingDate(date, "UTC", { dateStyle: "full" });
  const day = Number(date.slice(-2));
  const suffix = day >= 11 && day <= 13 ? "th" : (["th", "st", "nd", "rd"][day % 10] ?? "th");
  return `${day}${suffix} ${formatWeddingDate(date, "UTC", { month: "long", year: "numeric" })}`;
}

// Google Calendar all-day events use an exclusive end date.
export function calendarRange(date: string) {
  const tomorrow = new Date(date + "T00:00:00Z");
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  return `${date}/${tomorrow.toISOString().slice(0, 10)}`.replaceAll("-", "");
}
