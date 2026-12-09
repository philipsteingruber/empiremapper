import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { isRenamed } from "@/snapshot/placeLabel";
import type { PlaceProperties } from "@/snapshot/snapshotFeature";
import { formatValidity } from "./formatValidity";

interface PlaceCardProps {
  place: PlaceProperties;
  onClose: () => void;
}

/**
 * Every name a place has had: its Historical Name on the Snapshot's date,
 * its Modern Name, its Alternate Names then, and its names in other periods.
 */
export function PlaceCard({ place, onClose }: PlaceCardProps) {
  const renamed = isRenamed(place);

  return (
    <Card size="sm" className="max-h-[40dvh] gap-2 overflow-y-auto">
      <CardHeader>
        <CardTitle>{place.historicalName}</CardTitle>
        <CardDescription>
          {renamed && <>Today {place.modernName} · </>}
          {formatValidity(place)}
        </CardDescription>
        <CardAction>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Close card"
            onClick={onClose}
          >
            <X />
          </Button>
        </CardAction>
      </CardHeader>
      {(place.alternateNames.length > 0 ||
        place.otherPeriodNames.length > 0) && (
        <CardContent className="space-y-2 text-sm">
          <NameList title="Also known as" names={place.alternateNames} />
          <NameList title="In other periods" names={place.otherPeriodNames} />
        </CardContent>
      )}
    </Card>
  );
}

function NameList({ title, names }: { title: string; names: string[] }) {
  if (names.length === 0) {
    return null;
  }
  return (
    <div>
      <p className="text-muted-foreground">{title}</p>
      <p>{names.join(" · ")}</p>
    </div>
  );
}
