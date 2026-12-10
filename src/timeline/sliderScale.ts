import { type DayNumber, dayNumber, wholeDayNumber } from "@/date/dayNumber";
import { formatDate } from "@/date/formatDate";
import type { IsoDate } from "@/date/isoDate";
import { closingDate, openingDate, type Timeline } from "./timeline.ts";

/** How far the track runs past the first and last Breakpoints, as a share of their span. */
const MARGIN_SHARE = 0.02;
/** The margin when the Breakpoints span too little for a share of it to show. */
const MIN_MARGIN_DAYS = 30;

/** A Breakpoint marked on the time slider. */
export interface SliderTick {
  date: IsoDate;
  /** From 0 at the track's start to 1 at its end. */
  position: number;
  /** Short enough to sit under the tick, such as "Aug 1939". */
  dateLabel: string;
  /** The whole Breakpoint, such as "31 Aug 1939 — Eve of war". */
  fullLabel: string;
  /** Neighbouring labels alternate between rows 0 and 1 so they don't overlap. */
  row: 0 | 1;
}

/**
 * How a Timeline's dates lie along the time slider. The track runs a small
 * margin past the Breakpoints so the end ticks don't sit on its edges, but
 * only days from the first to the last Breakpoint can be chosen.
 */
export interface SliderScale {
  trackMin: DayNumber;
  trackMax: DayNumber;
  first: DayNumber;
  last: DayNumber;
  ticks: SliderTick[];
}

export function sliderScale(timeline: Timeline): SliderScale {
  const { breakpoints } = timeline;
  const first = dayNumber(openingDate(timeline));
  const last = dayNumber(closingDate(timeline));
  const margin = Math.max(
    MIN_MARGIN_DAYS,
    Math.round((last - first) * MARGIN_SHARE),
  );
  const trackMin = wholeDayNumber(first - margin);
  const trackMax = wholeDayNumber(last + margin);
  const ticks = breakpoints.map((breakpoint, index): SliderTick => {
    const fullDate = formatDate(breakpoint.date);
    return {
      date: breakpoint.date,
      position: (dayNumber(breakpoint.date) - trackMin) / (trackMax - trackMin),
      // Dropping the day keeps neighbouring labels short.
      dateLabel: formatDate(breakpoint.date.slice(0, 7)),
      fullLabel: breakpoint.label
        ? `${fullDate} — ${breakpoint.label}`
        : fullDate,
      row: index % 2 === 0 ? 0 : 1,
    };
  });
  return { trackMin, trackMax, first, last, ticks };
}

/** The day a slider value chooses, held between the first and last Breakpoints. */
export function chosenDay(scale: SliderScale, value: number): DayNumber {
  return wholeDayNumber(Math.min(scale.last, Math.max(scale.first, value)));
}
