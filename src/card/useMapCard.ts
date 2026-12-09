import { useRef, useState } from "react";
import { useStateWithRef } from "@/hooks/useStateWithRef";
import type { MapSubject } from "@/snapshot/snapshotFeature";
import { createRestingPointer } from "./restingPointer";
import { type WikipediaSummary, wikipediaSummaries } from "./wikipediaSummary";

/** How long the pointer must rest on a Country before its summary is fetched. */
const REST_DELAY_MS = 250;

/** Country relation ids and place node ids can coincide; kind tells them apart. */
function sameSubject(a: MapSubject | null, b: MapSubject | null): boolean {
  return a?.kind === b?.kind && a?.id === b?.id;
}

/** The Wikipedia article a card summarises: Countries only, for now. */
function articleOf(subject: MapSubject | null): string | null {
  return subject?.kind === "country" ? subject.wikipedia : null;
}

/**
 * Which Country or place the card shows, and a Country's Wikipedia summary.
 * `hover` and `select` are handed to MapLibre once, at load, so they touch
 * only refs, state setters and the resting pointer, never values from a past
 * render.
 */
export function useMapCard(canHover: boolean) {
  const [hoverCards, hoverCardsRef, setHoverCardsValue] =
    useStateWithRef(canHover);
  const [subject, setSubject] = useState<MapSubject | null>(null);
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

  function hover(hovered: MapSubject | null) {
    if (!hoverCardsRef.current || pinnedRef.current) {
      return;
    }
    setSubject((previous) =>
      sameSubject(previous, hovered) ? previous : hovered,
    );
    // Keyed on the article, so moving within a Country, or between versions
    // of one, keeps the rest timer running.
    restingPointer.over(articleOf(hovered));
  }

  /** A click or tap: opens and pins the card, or closes it on null. */
  function select(selected: MapSubject | null) {
    pinnedRef.current = selected !== null;
    setSubject(selected);
    restingPointer.over(null);
    const article = articleOf(selected);
    if (article !== null) {
      requestSummary(article);
    }
  }

  /**
   * Shows another version of the Country or place on the card, as after a
   * border change or a renaming, keeping it pinned or not. Country versions
   * can link different articles (the German Reich before 1938 links German
   * Empire), so a new title fetches its summary.
   */
  function replace(version: MapSubject) {
    const article = articleOf(version);
    if (article !== null && article !== articleOf(subject)) {
      requestSummary(article);
    }
    setSubject(version);
  }

  function setHoverCards(enabled: boolean) {
    setHoverCardsValue(enabled);
    if (!enabled) {
      // Stop a rest timer that is already counting, and close a card hover
      // opened: its summary would never load now.
      restingPointer.over(null);
      if (!pinnedRef.current) {
        setSubject(null);
      }
    }
  }

  // Derived: a summary from the session cache shows at once with no skeleton.
  const article = articleOf(subject);
  const summary =
    article !== null
      ? (wikipediaSummaries.cached(article) ??
        (lastResult?.title === article ? lastResult.summary : undefined))
      : undefined;

  return {
    subject,
    summary,
    hoverCards,
    setHoverCards,
    hover,
    select,
    replace,
  };
}
