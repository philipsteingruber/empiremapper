import { ExternalLink, X } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { CountryProperties } from "@/snapshot/snapshotFeature";
import { formatValidity } from "./formatValidity";
import type { WikipediaSummary } from "./wikipediaSummary";

interface CountryCardProps {
  country: CountryProperties;
  /** Undefined while the summary is still on its way. */
  summary: WikipediaSummary | undefined;
  onClose: () => void;
}

/**
 * Details for the Country under the pointer or finger, and for a Dependency
 * the Country controlling it. The header comes from
 * the data file and shows at once; the Wikipedia summary fills in below.
 */
export function CountryCard({ country, summary, onClose }: CountryCardProps) {
  const showNative = country.nameNative !== country.nameEn;

  return (
    <Card size="sm" className="max-h-[40dvh] gap-2 overflow-y-auto">
      <CardHeader>
        <CardTitle>{country.nameEn}</CardTitle>
        <CardDescription>
          {showNative && <span className="italic">{country.nameNative}</span>}
          {showNative && " · "}
          {country.dependency && country.controlledBy && (
            <>Controlled by {country.controlledBy} · </>
          )}
          {formatValidity(country)}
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
      <CardContent className="text-sm">
        <SummaryBody summary={summary} />
      </CardContent>
    </Card>
  );
}

function SummaryBody({ summary }: { summary: WikipediaSummary | undefined }) {
  if (summary === undefined) {
    return (
      <div aria-label="Loading Wikipedia summary" className="space-y-2">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-2/3" />
      </div>
    );
  }
  if (summary.status === "missing") {
    return (
      <p className="text-muted-foreground">No English Wikipedia article.</p>
    );
  }
  if (summary.status === "failed") {
    return (
      <Alert variant="destructive">
        <AlertDescription>
          The Wikipedia summary could not be loaded. Check your connection.
        </AlertDescription>
      </Alert>
    );
  }
  return (
    <>
      <p>{summary.extract}</p>
      {summary.url && (
        <Button
          variant="link"
          size="sm"
          className="mt-1 px-0"
          nativeButton={false}
          render={<a href={summary.url} target="_blank" rel="noreferrer" />}
        >
          Read on Wikipedia
          <ExternalLink data-icon="inline-end" />
        </Button>
      )}
    </>
  );
}
