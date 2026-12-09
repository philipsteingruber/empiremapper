import { useState } from "react";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import type { PlaceResult } from "./searchPlaces";

/** Enough to pick from; a single letter would otherwise list hundreds. */
const MAX_RESULTS = 20;

interface PlaceSearchProps {
  /** Searches the places on the Snapshot on show; null while they load. */
  search: ((query: string) => PlaceResult[]) | null;
  onChoose: (result: PlaceResult) => void;
}

/**
 * Place Search: finds a place on the current Snapshot by any name it has
 * ever had. A result shows the place's name on the Snapshot's date, with the
 * name that matched beneath it when that is a different one.
 */
export function PlaceSearch({ search, onChoose }: PlaceSearchProps) {
  const [query, setQuery] = useState("");
  const results = search ? search(query).slice(0, MAX_RESULTS) : [];

  return (
    <Combobox<PlaceResult>
      items={results}
      // searchPlaces has already filtered by every name, not just the label.
      filter={null}
      inputValue={query}
      onInputValueChange={setQuery}
      value={null}
      onValueChange={(result) => {
        if (result) {
          onChoose(result);
        }
      }}
      itemToStringLabel={(result) => result.place.historicalName}
      autoHighlight
    >
      <ComboboxInput
        aria-label="Search places"
        placeholder={search ? "Search places" : "Loading places…"}
        disabled={!search}
        showTrigger={false}
        className="pointer-events-auto w-56 bg-background shadow-sm"
      />
      {query.trim() !== "" && (
        <ComboboxContent>
          <ComboboxEmpty>No place by that name on this date.</ComboboxEmpty>
          <ComboboxList>
            {(result: PlaceResult) => (
              <ComboboxItem key={result.place.id} value={result}>
                <span className="flex flex-col">
                  <span>{result.place.historicalName}</span>
                  {result.matchedName !== result.place.historicalName && (
                    <span className="text-xs text-muted-foreground">
                      {result.matchedName}
                    </span>
                  )}
                </span>
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      )}
    </Combobox>
  );
}
