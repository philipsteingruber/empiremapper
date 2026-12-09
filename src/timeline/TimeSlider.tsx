import {
  dayNumber,
  isoDateFromDayNumber,
  wholeDayNumber,
} from "@/date/dayNumber";
import { formatDate } from "@/date/formatDate";
import type { IsoDate } from "@/date/isoDate";
import { Slider } from "@/components/ui/slider";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { chosenDay, sliderScale } from "./sliderScale";
import type { Timeline } from "./timeline";

/** Page Up and Page Down move about a month. */
const DAYS_PER_LARGE_STEP = 30;

interface TimeSliderProps {
  timeline: Timeline;
  /** The date of the Snapshot on show. */
  date: IsoDate;
  onDateChange: (date: IsoDate) => void;
}

/**
 * Any date in the open Timeline, one day at a time, with its Breakpoints
 * marked as ticks. Desktop only: phones choose dates by chip.
 */
export function TimeSlider({ timeline, date, onDateChange }: TimeSliderProps) {
  const scale = sliderScale(timeline);
  const day = dayNumber(date);

  return (
    <div className="pointer-events-auto w-full max-w-3xl rounded-lg bg-background px-4 pt-3 pb-1 shadow-sm max-sm:hidden">
      <Slider
        aria-label="Snapshot date"
        min={scale.trackMin}
        max={scale.trackMax}
        step={1}
        largeStep={DAYS_PER_LARGE_STEP}
        // The thumb's centre sits on its day even at the track's ends, so the
        // ticks below line up with it whatever the thumb's size.
        thumbAlignment="center"
        value={[day]}
        onValueChange={(value) => {
          const next = chosenDay(
            scale,
            typeof value === "number" ? value : value[0],
          );
          // The slider reports every move, even back onto the date on show.
          if (next !== day) {
            onDateChange(isoDateFromDayNumber(next));
          }
        }}
        getAriaValueText={(_, value) =>
          formatDate(isoDateFromDayNumber(wholeDayNumber(value)))
        }
      />
      {/* Screen readers get the Breakpoints from the chips, so the ticks are
          for the eye only. They span the track's full width, as the thumb's
          centre does. */}
      <div aria-hidden className="relative h-9">
        {scale.ticks.map((tick) => (
          <Tooltip key={tick.date}>
            <TooltipTrigger
              render={<div />}
              className="absolute top-0 flex -translate-x-1/2 flex-col items-center"
              style={{ left: `${tick.position * 100}%` }}
            >
              <span
                className={
                  tick.row === 0
                    ? "h-1.5 w-px bg-foreground/50"
                    : "h-5 w-px bg-foreground/30"
                }
              />
              <span className="text-[0.6875rem] leading-none whitespace-nowrap text-muted-foreground">
                {tick.dateLabel}
              </span>
            </TooltipTrigger>
            <TooltipContent side="bottom">{tick.fullLabel}</TooltipContent>
          </Tooltip>
        ))}
      </div>
    </div>
  );
}
