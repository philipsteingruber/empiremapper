import type { ReactNode } from "react";
import { formatDate } from "@/date/formatDate";
import type { IsoDate } from "@/date/isoDate";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { Timeline } from "./timeline";
import { TimeSlider } from "./TimeSlider";

interface TimelineBarProps {
  timelines: Timeline[];
  timeline: Timeline;
  onTimelineChange: (timeline: Timeline) => void;
  /** The date of the Snapshot on show. */
  date: IsoDate;
  onDateChange: (date: IsoDate) => void;
  /** Shown beside the Timeline picker, such as Place Search. */
  children?: ReactNode;
}

/**
 * The top bar: which Timeline is open, a time slider for any date in it
 * (desktop only), and its Breakpoints as a scrollable row of chips. The chip
 * for the Snapshot on show is pressed; between Breakpoints none is. Anything
 * passed as children sits beside the Timeline picker.
 */
export function TimelineBar({
  timelines,
  timeline,
  onTimelineChange,
  date,
  onDateChange,
  children,
}: TimelineBarProps) {
  return (
    // The bar spans the map's width, so only its controls take the pointer;
    // the gaps around them still drag the map. Right margin clears the
    // collapsed credits button. On phones the open credits span the width,
    // so the bar sits below them until they collapse (see ModernMap).
    <div className="pointer-events-none absolute inset-x-3 top-3 mr-9 flex flex-col items-start gap-2 transition-[top] max-sm:top-[calc(var(--expanded-credits-bottom,0px)+0.75rem)]">
      <div className="flex flex-wrap items-start gap-2">
        <Select
          value={timeline.id}
          items={timelines.map(({ id, name }) => ({ value: id, label: name }))}
          onValueChange={(id) => {
            const chosen = timelines.find((entry) => entry.id === id);
            if (chosen) {
              onTimelineChange(chosen);
            }
          }}
        >
          <SelectTrigger
            aria-label="Timeline"
            className="pointer-events-auto bg-background font-medium shadow-sm"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false} align="start">
            {timelines.map(({ id, name }) => (
              <SelectItem key={id} value={id}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {children}
      </div>
      <TimeSlider timeline={timeline} date={date} onDateChange={onDateChange} />
      <ScrollArea className="pointer-events-auto max-w-full rounded-lg bg-background shadow-sm">
        <ToggleGroup
          aria-label="Breakpoints"
          variant="outline"
          spacing={1}
          className="p-1"
          value={[date]}
          onValueChange={(value: string[]) => {
            // Tapping the chip on show would empty the group; keep it on.
            const chosen = timeline.breakpoints.find(
              (breakpoint) => breakpoint.date === value[0],
            );
            if (chosen) {
              onDateChange(chosen.date);
            }
          }}
        >
          {timeline.breakpoints.map((breakpoint) => (
            <ToggleGroupItem
              key={breakpoint.date}
              value={breakpoint.date}
              className="h-auto flex-col items-start gap-0 py-1 text-left data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground data-pressed:hover:bg-primary/90"
            >
              <span>{formatDate(breakpoint.date)}</span>
              <span className="text-xs font-normal opacity-75">
                {/* A non-breaking space keeps unlabelled chips the same height. */}
                {breakpoint.label ?? " "}
              </span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    </div>
  );
}
