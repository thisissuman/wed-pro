import { isCalendarDate } from "./publish-readiness";

/** Civil dates compare in calendar order without a guest timezone conversion. */
export function validReceptionDate(wedding?: string, reception?: string): string | undefined {
  if (!wedding || !isCalendarDate(wedding) || typeof reception !== "string") return;
  if (reception.length !== 10 || !isCalendarDate(reception)) return;
  return reception >= wedding.trim().slice(0, 10) ? reception : undefined;
}
