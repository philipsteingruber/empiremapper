/** What a card shows below its header once the Wikipedia request settles. */
export type WikipediaSummary =
  | { status: "found"; extract: string; url: string }
  | { status: "missing" }
  | { status: "failed" };

interface SummaryResponse {
  extract?: string;
  content_urls?: { desktop?: { page?: string } };
}

type Fetch = (url: string) => Promise<Response>;

const SUMMARY_API_URL = "https://en.wikipedia.org/api/rest_v1/page/summary/";

/**
 * English Wikipedia summaries by article title. `fetchSummary` is injected so
 * tests can count and fail requests.
 */
export function createWikipediaSummaries(fetchSummary: Fetch) {
  async function load(title: string): Promise<WikipediaSummary> {
    if (title === "") {
      return { status: "missing" };
    }
    try {
      const response = await fetchSummary(
        SUMMARY_API_URL + encodeURIComponent(title.replaceAll(" ", "_")),
      );
      // The title came from Wikidata at build time; the article may since have
      // been deleted or moved without a redirect. That is an answer, not a
      // connection problem, so it is cached like any other.
      if (response.status === 404) {
        return { status: "missing" };
      }
      if (!response.ok) {
        throw new Error(`Wikipedia answered ${response.status}`);
      }
      const body = (await response.json()) as SummaryResponse;
      return {
        status: "found",
        extract: body.extract ?? "",
        url: body.content_urls?.desktop?.page ?? "",
      };
    } catch (error) {
      console.error(`Wikipedia summary for "${title}" failed`, error);
      return { status: "failed" };
    }
  }

  // Requests in flight, shared so two cards for one title make one request.
  const pending = new Map<string, Promise<WikipediaSummary>>();
  // Settled summaries, readable without waiting, for the rest of the session.
  const settled = new Map<string, WikipediaSummary>();

  return {
    fetch(title: string): Promise<WikipediaSummary> {
      const known = settled.get(title);
      if (known) {
        return Promise.resolve(known);
      }
      const inFlight = pending.get(title);
      if (inFlight) {
        return inFlight;
      }
      const request = load(title).then((summary) => {
        // A failure is usually a dropped connection; keep it out of the cache
        // so the next card for this title tries again.
        if (summary.status !== "failed") {
          settled.set(title, summary);
        }
        pending.delete(title);
        return summary;
      });
      pending.set(title, request);
      return request;
    },
    cached(title: string): WikipediaSummary | undefined {
      return settled.get(title);
    },
  };
}

/** The app's one summary cache, kept for the whole session. */
export const wikipediaSummaries = createWikipediaSummaries((url) => fetch(url));
