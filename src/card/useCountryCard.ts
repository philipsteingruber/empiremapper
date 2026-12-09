import { useRef, useState } from "react";
import { useStateWithRef } from "@/hooks/useStateWithRef";
import type { SnapshotFeatureProperties } from "@/snapshot/snapshotFeature";
import { createRestingPointer } from "./restingPointer";
import { type WikipediaSummary, wikipediaSummaries } from "./wikipediaSummary";

/** How long the pointer must rest on a Country before its summary is fetched. */
const REST_DELAY_MS = 250;

type Country = SnapshotFeatureProperties;

/**
 * Which Country the card shows and its Wikipedia summary. `hover` and
 * `select` are handed to MapLibre once, at load, so they touch only refs,
 * state setters and the resting pointer, never values from a past render.
 */
export function useCountryCard(canHover: boolean) {
  const [hoverCards, hoverCardsRef, setHoverCardsValue] =
    useStateWithRef(canHover);
  const [country, setCountry] = useState<Country | null>(null);
  // A clicked card stays put while the pointer travels to its link, crossing
  // other Countries on the way; only rendering-free handlers read this.
  const pinnedRef = useRef(false);
  // The latest settled request. Failures are kept out of the session cache,
  // so the card needs this to show them.
  const [lastResult, setLastResult] = useState<{
    title: string;
    summary: WikipediaSummary;
  } | null>(null);

  function requestSummary(title: string) {
    // A retry of a failed title: drop the old failure so the skeleton shows
    // while the new request runs, instead of the stale error.
    setLastResult((previous) => (previous?.title === title ? null : previous));
    void wikipediaSummaries
      .fetch(title)
      .then((summary) => setLastResult({ title, summary }));
  }

  // Created once (lazy useState) so its timer survives re-renders.
  const [restingPointer] = useState(() =>
    createRestingPointer<string>(REST_DELAY_MS, requestSummary),
  );

  function hover(hovered: Country | null) {
    if (!hoverCardsRef.current || pinnedRef.current) {
      return;
    }
    setCountry((previous) =>
      previous?.id === hovered?.id ? previous : hovered,
    );
    // Keyed on the article, so moving within a Country, or between versions
    // of one, keeps the rest timer running.
    restingPointer.over(hovered ? hovered.wikipedia : null);
  }

  /** A click or tap: opens and pins the card, or closes it on null. */
  function select(selected: Country | null) {
    pinnedRef.current = selected !== null;
    setCountry(selected);
    restingPointer.over(null);
    if (selected) {
      requestSummary(selected.wikipedia);
    }
  }

  /**
   * Shows another version of the Country on the card, as after a border
   * change, keeping it pinned or not. Versions can link different articles
   * (the German Reich before 1938 links German Empire), so a new title
   * fetches its summary.
   */
  function replace(version: Country) {
    if (version.wikipedia !== country?.wikipedia) {
      requestSummary(version.wikipedia);
    }
    setCountry(version);
  }

  function setHoverCards(enabled: boolean) {
    setHoverCardsValue(enabled);
    if (!enabled) {
      // Stop a rest timer that is already counting, and close a card hover
      // opened: its summary would never load now.
      restingPointer.over(null);
      if (!pinnedRef.current) {
        setCountry(null);
      }
    }
  }

  // Derived: a summary from the session cache shows at once with no skeleton.
  const summary = country
    ? (wikipediaSummaries.cached(country.wikipedia) ??
      (lastResult?.title === country.wikipedia
        ? lastResult.summary
        : undefined))
    : undefined;

  return {
    country,
    summary,
    hoverCards,
    setHoverCards,
    hover,
    select,
    replace,
  };
}
