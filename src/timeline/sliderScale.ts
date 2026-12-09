import { dayNumber } from "@/date/dayNumber";
import { formatDate } from "@/date/formatDate";
import type { IsoDate } from "@/date/isoDate";
import type { Timeline } from "./timeline.ts";

/** How far the slider runs past the first and last Breakpoints, as a share of their span. */
const MARGIN_SHARE = 0.02;
/** The margin when the Breakpoints span too little for a share of it to show. */
const MIN_MARGIN_DAYS = 30;

/** The days the time slider spans, as day numbers. */
export interface SliderRange {
  min: number;
  max: number;
}

/** A Breakpoint marked on the time slider. */
export interface SliderTick {
  date: IsoDate;
  /** From 0 at the slider's start to 1 at its end. */
  position: number;
  /** Short enough to sit under the tick, such as "Aug 1939". */
  dateLabel: string;
  /** The whole Breakpoint, such as "31 Aug 1939 — Eve of war". */
  title: string;
  /** Neighbouring labels alternate between rows 0 and 1 so they don't overlap. */
  row: 0 | 1;
}

/** The Timeline's Breakpoints span plus a small margin on each side. */
export function sliderRange(timeline: Timeline): SliderRange {
  const { breakpoints } = timeline;
  const first = dayNumber(breakpoints[0].date);
  const last = dayNumber(breakpoints[breakpoints.length - 1].date);
  const margin = Math.max(
    MIN_MARGIN_DAYS,
    Math.round((last - first) * MARGIN_SHARE),
  );
  return { min: first - margin, max: last + margin };
}

/** The Timeline's Breakpoints as labelled ticks along the time slider. */
export function sliderTicks(timeline: Timeline): SliderTick[] {
  const { min, max } = sliderRange(timeline);
  return timeline.breakpoints.map((breakpoint, index) => {
    const fullDate = formatDate(breakpoint.date);
    return {
      date: breakpoint.date,
      position: (dayNumber(breakpoint.date) - min) / (max - min),
      // Dropping the day keeps neighbouring labels short.
      dateLabel: formatDate(breakpoint.date.slice(0, 7)),
      title: breakpoint.label ? `${fullDate} — ${breakpoint.label}` : fullDate,
      row: index % 2 === 0 ? 0 : 1,
    };
  });
}
