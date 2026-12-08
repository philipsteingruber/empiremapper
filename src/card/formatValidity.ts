import type { Dated } from "@/snapshot/isValidOn";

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

/** Only as precise as OHM tagged it: "1918", "Jun 1940" or "2 Sep 1939". */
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

/** A feature's dates as a card shows them, such as "15 Nov 1920 – 2 Sep 1939". */
export function formatValidity(feature: Dated): string {
  if (feature.end.trim() === "") {
    return `Since ${formatDate(feature.start)}`;
  }
  return `${formatDate(feature.start)} – ${formatDate(feature.end)}`;
}
