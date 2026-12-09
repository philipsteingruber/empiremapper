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
import type { PlaceProperties } from "@/snapshot/snapshotFeature";
import { formatValidity } from "./formatValidity";

interface PlaceCardProps {
  place: PlaceProperties;
  onClose: () => void;
}

/**
 * Every name a place has had: its Historical Name on the Snapshot's date,
 * its Modern Name, and the Alternate Names from any period.
 */
export function PlaceCard({ place, onClose }: PlaceCardProps) {
  const renamed =
    place.modernName !== "" && place.modernName !== place.historicalName;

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
      {place.alternateNames.length > 0 && (
        <CardContent className="text-sm">
          <p className="text-muted-foreground">Also known as</p>
          <p>{place.alternateNames.join(" · ")}</p>
        </CardContent>
      )}
    </Card>
  );
}
