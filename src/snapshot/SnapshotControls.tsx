import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { COUNTRY_BORDER_COLOR } from "@/map/muteModernMap";
import {
  REGION_COLOR,
  REGION_FILL_OPACITY,
  SNAPSHOT_BORDER_COLOR,
  SNAPSHOT_LABEL_COLOR,
} from "@/map/snapshotLayers";
import { SNAPSHOT_FILL_PALETTE } from "@/snapshot/fillPalette";

interface SnapshotControlsProps {
  /** The Snapshot's date, already formatted for reading. */
  dateLabel: string;
  opacity: number;
  onOpacityChange: (opacity: number) => void;
  /** Whether this device has a hovering pointer at all. */
  canHover: boolean;
  /** Cards follow hover when true; otherwise only clicks open them. */
  hoverCards: boolean;
  onHoverCardsChange: (enabled: boolean) => void;
  error: string | null;
}

/** Phones start with the legend folded so it doesn't cover the map. */
function legendStartsOpen(): boolean {
  return window.matchMedia("(min-width: 640px)").matches;
}

/**
 * The panel over the map: the Snapshot's date, how strongly it covers the
 * Modern Map, and a symbol legend telling the Snapshot apart from today.
 */
export function SnapshotControls({
  dateLabel,
  opacity,
  onOpacityChange,
  canHover,
  hoverCards,
  onHoverCardsChange,
  error,
}: SnapshotControlsProps) {
  const [legendOpen, setLegendOpen] = useState(legendStartsOpen);

  return (
    <Card size="sm" className="gap-3">
      <CardHeader>
        <CardTitle>{dateLabel}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <Label className="gap-3 font-normal">
          <span className="shrink-0">Snapshot</span>
          <Slider
            aria-label="Snapshot opacity"
            min={0}
            max={1}
            step={0.05}
            // An array value: the shadcn wrapper draws one thumb per entry.
            value={[opacity]}
            onValueChange={(value) =>
              onOpacityChange(typeof value === "number" ? value : value[0])
            }
          />
        </Label>
        {canHover && (
          <Label className="justify-between font-normal">
            Show cards on hover
            <Switch checked={hoverCards} onCheckedChange={onHoverCardsChange} />
          </Label>
        )}
        <Collapsible open={legendOpen} onOpenChange={setLegendOpen}>
          <CollapsibleTrigger className="flex w-full items-center justify-between font-medium">
            Legend
            <ChevronDown
              aria-hidden
              className="size-4 transition-transform data-panel-open:rotate-180"
              data-panel-open={legendOpen ? "" : undefined}
            />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <Legend dateLabel={dateLabel} />
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  );
}

/** An opacity as the two hex digits that end an #rrggbbaa colour. */
function alphaHex(opacity: number): string {
  return Math.round(opacity * 255)
    .toString(16)
    .padStart(2, "0");
}

function Legend({ dateLabel }: { dateLabel: string }) {
  return (
    <dl className="mt-2 grid grid-cols-[2.5rem_1fr] items-center gap-x-3 gap-y-2 text-xs">
      <dt className="col-span-2 text-[0.65rem] tracking-wider text-muted-foreground uppercase">
        {dateLabel}
      </dt>
      <dd
        aria-hidden
        className="h-3.5"
        style={{
          background: `${SNAPSHOT_FILL_PALETTE[0]}99`,
          border: `2px solid ${SNAPSHOT_BORDER_COLOR}`,
        }}
      />
      <dd>
        Country, including protectorates and colonies (colours only tell
        neighbours apart)
      </dd>
      <dd
        aria-hidden
        className="text-center italic"
        style={{ color: SNAPSHOT_LABEL_COLOR }}
      >
        Abc
      </dd>
      <dd>Country name then</dd>
      <dd
        aria-hidden
        className="flex h-3.5 items-center justify-center text-[0.65rem] italic"
        style={{
          background: `${REGION_COLOR}${alphaHex(REGION_FILL_OPACITY)}`,
          border: `2px dashed ${REGION_COLOR}`,
          color: REGION_COLOR,
        }}
      >
        Ab
      </dd>
      <dd>Region, such as the Polish Corridor</dd>
      <dd
        aria-hidden
        className="flex items-center justify-center gap-1 text-[0.65rem] whitespace-nowrap italic"
        style={{ color: SNAPSHOT_LABEL_COLOR }}
      >
        <span
          className="size-1.5 shrink-0 rounded-full"
          style={{ background: SNAPSHOT_LABEL_COLOR }}
        />
        Ab
      </dd>
      <dd>Place name then (name today, if it changed)</dd>
      <dt className="col-span-2 mt-1 text-[0.65rem] tracking-wider text-muted-foreground uppercase">
        Today
      </dt>
      <dd
        aria-hidden
        className="h-0"
        style={{ borderTop: `2px solid ${COUNTRY_BORDER_COLOR}` }}
      />
      <dd>Today&apos;s border</dd>
      <dd aria-hidden className="text-center">
        Abc
      </dd>
      <dd>Place today</dd>
    </dl>
  );
}
