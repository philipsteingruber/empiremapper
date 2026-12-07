import { describe, expect, it, vi } from "vitest";
import { createWikipediaSummaries } from "./wikipediaSummary.ts";

function summaryResponse(title: string): Response {
  return Response.json({
    title,
    extract: `${title} was a state.`,
    content_urls: {
      desktop: { page: `https://en.wikipedia.org/wiki/${title}` },
    },
  });
}

describe("createWikipediaSummaries", () => {
  it("returns the article's first paragraph and link", async () => {
    const fetchSummary = vi.fn(async () => summaryResponse("Poland"));
    const summaries = createWikipediaSummaries(fetchSummary);

    await expect(summaries.fetch("Poland")).resolves.toEqual({
      status: "found",
      extract: "Poland was a state.",
      url: "https://en.wikipedia.org/wiki/Poland",
    });
  });

  it("answers a repeat request from the session cache without fetching again", async () => {
    const fetchSummary = vi.fn(async () => summaryResponse("Poland"));
    const summaries = createWikipediaSummaries(fetchSummary);

    await summaries.fetch("Poland");
    await summaries.fetch("Poland");

    expect(fetchSummary).toHaveBeenCalledTimes(1);
  });

  it("offers a fetched summary synchronously so a re-opened card needs no skeleton", async () => {
    const summaries = createWikipediaSummaries(async () =>
      summaryResponse("Poland"),
    );

    await summaries.fetch("Poland");

    expect(summaries.cached("Poland")?.status).toBe("found");
  });

  it("reports a request that fails offline as failed", async () => {
    const summaries = createWikipediaSummaries(async () => {
      throw new TypeError("Failed to fetch");
    });

    await expect(summaries.fetch("Poland")).resolves.toEqual({
      status: "failed",
    });
  });

  it("retries a failed article on the next request instead of caching the failure", async () => {
    const fetchSummary = vi
      .fn<(url: string) => Promise<Response>>()
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(summaryResponse("Poland"));
    const summaries = createWikipediaSummaries(fetchSummary);

    await summaries.fetch("Poland");

    await expect(summaries.fetch("Poland")).resolves.toMatchObject({
      status: "found",
    });
  });

  it("reports a Country with no English article title as missing", async () => {
    const summaries = createWikipediaSummaries(async () => summaryResponse(""));

    await expect(summaries.fetch("")).resolves.toEqual({ status: "missing" });
  });

  it("makes no request for a Country with no English article title", async () => {
    const fetchSummary = vi.fn(async () => summaryResponse(""));
    const summaries = createWikipediaSummaries(fetchSummary);

    await summaries.fetch("");

    expect(fetchSummary).not.toHaveBeenCalled();
  });

  it("reports an article Wikipedia does not have as missing", async () => {
    const summaries = createWikipediaSummaries(
      async () => new Response("Not Found", { status: 404 }),
    );

    await expect(summaries.fetch("Memel Territory")).resolves.toEqual({
      status: "missing",
    });
  });

  it("reports an error response from Wikipedia as failed", async () => {
    const summaries = createWikipediaSummaries(
      async () => new Response("Service Unavailable", { status: 503 }),
    );

    await expect(summaries.fetch("Poland")).resolves.toEqual({
      status: "failed",
    });
  });
});
