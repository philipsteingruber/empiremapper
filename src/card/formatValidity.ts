import { formatDate } from "@/date/formatDate";
import type { Dated } from "@/snapshot/isValidOn";

/** A feature's dates as a card shows them, such as "15 Nov 1920 – 2 Sep 1939". */
export function formatValidity(feature: Dated): string {
  if (feature.end.trim() === "") {
    return `Since ${formatDate(feature.start)}`;
  }
  return `${formatDate(feature.start)} – ${formatDate(feature.end)}`;
}
