/** The dates a feature exists between, as OpenHistoricalMap tags them. */
export interface Dated {
  start: string;
  end: string;
}

/** A Timeline's date range: ISO dates, both ends inclusive. */
export interface DateRange {
  from: string;
  to: string;
}

const OHM_DATE = /^(-?)(\d{1,4})(?:-(\d{2}))?(?:-(\d{2}))?$/;

/**
 * Turns an OHM date into a number that sorts chronologically. A bare year or
 * year-month means its first day. Returns null for anything unreadable.
 */
function dayNumber(date: string): number | null {
  const match = OHM_DATE.exec(date.trim());
  if (!match) {
    return null;
  }
  const [, sign, year, month = "01", day = "01"] = match;
  const signedYear = Number(year) * (sign === "-" ? -1 : 1);
  return signedYear * 10_000 + Number(month) * 100 + Number(day);
}

/**
 * Whether a feature exists on a date (an ISO `YYYY-MM-DD` string). The start
 * date is inclusive and the end date exclusive, so consecutive versions that
 * share a date never overlap. A feature with no readable start date, or an
 * unreadable end date, is never valid.
 */
export function isValidOn(feature: Dated, date: string): boolean {
  const day = dayNumber(date);
  const start = dayNumber(feature.start);
  if (day === null || start === null) {
    return false;
  }
  if (feature.end.trim() === "") {
    return start <= day;
  }
  const end = dayNumber(feature.end);
  return end !== null && start <= day && day < end;
}

/**
 * Whether a feature is valid on at least one day of a range: it is valid on
 * the first day, or it starts later in the range.
 */
export function isValidDuring(feature: Dated, range: DateRange): boolean {
  if (isValidOn(feature, range.from)) {
    return true;
  }
  const start = dayNumber(feature.start);
  const first = dayNumber(range.from);
  const last = dayNumber(range.to);
  if (start === null || first === null || last === null) {
    return false;
  }
  return first < start && start <= last && isValidOn(feature, feature.start);
}

/** Whether `a` starts after `b`; an unreadable start counts as earliest. */
export function startsLater(a: Dated, b: Dated): boolean {
  return (dayNumber(a.start) ?? -Infinity) > (dayNumber(b.start) ?? -Infinity);
}

/** Whether two dated features exist on at least one common day. */
export function coexist(a: Dated, b: Dated): boolean {
  return isValidOn(a, b.start) || isValidOn(b, a.start);
}
