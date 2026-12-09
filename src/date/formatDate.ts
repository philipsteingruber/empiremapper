const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/**
 * A date for reading, only as precise as it was written: "1918", "Jun 1940"
 * or "2 Sep 1939". Takes OpenHistoricalMap dates as well as IsoDates.
 */
export function formatDate(date: string): string {
  const [year, month, day] = date.trim().split("-");
  const parts = [year];
  if (month) {
    parts.unshift(MONTHS[Number(month) - 1] ?? month);
  }
  if (month && day) {
    parts.unshift(String(Number(day)));
  }
  return parts.join(" ");
}
