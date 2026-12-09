import { dateOfDay, dayNumber } from "@/date/dayNumber";
import { formatDate } from "@/date/formatDate";
import type { IsoDate } from "@/date/isoDate";
import { Slider } from "@/components/ui/slider";
import type { Timeline } from "./timeline";
import { sliderRange, sliderTicks } from "./sliderScale";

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
  const { min, max } = sliderRange(timeline);
  const ticks = sliderTicks(timeline);

  return (
    <div className="pointer-events-auto w-full max-w-3xl rounded-lg bg-background px-4 pt-3 pb-1 shadow-sm max-sm:hidden">
      <Slider
        aria-label="Snapshot date"
        min={min}
        max={max}
        step={1}
        largeStep={30}
        value={[dayNumber(date)]}
        onValueChange={(value) => {
          const day = typeof value === "number" ? value : value[0];
          // The slider reports every move, even back onto the date on show.
          if (day !== dayNumber(date)) {
            onDateChange(dateOfDay(day));
          }
        }}
        getAriaValueText={(_, value) => formatDate(dateOfDay(value))}
      />
      {/* Inset by the thumb's radius, where the slider's ends sit. */}
      <div aria-hidden className="relative mx-1.5 h-9">
        {ticks.map((tick) => (
          <div
            key={tick.date}
            title={tick.title}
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
          </div>
        ))}
      </div>
    </div>
  );
}
