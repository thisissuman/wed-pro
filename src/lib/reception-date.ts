const text = (value: unknown) => typeof value === "string" ? value.trim() : "";
export function isCalendarDate(value: unknown): boolean {
  const raw = text(value);
  if (!/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2}))?$/.test(raw)) return false;
  const date = new Date(`${raw.slice(0, 10)}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === raw.slice(0, 10) && Number.isFinite(new Date(raw).getTime());
}

/** Civil dates compare in calendar order without a guest timezone conversion. */
export function validReceptionDate(wedding?: string, reception?: string): string | undefined {
  if (!wedding || !isCalendarDate(wedding) || typeof reception !== "string") return;
  if (reception.length !== 10 || !isCalendarDate(reception)) return;
  return reception >= wedding.trim().slice(0, 10) ? reception : undefined;
}
