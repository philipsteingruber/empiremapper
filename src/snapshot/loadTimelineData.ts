import type { TimelineData } from "./snapshotFeature.ts";

/** Fetches a Timeline's prebuilt data file (ADR 0003) from the app's public folder. */
export async function loadTimelineData(
  file: string,
  signal: AbortSignal,
): Promise<TimelineData> {
  const response = await fetch(`${import.meta.env.BASE_URL}data/${file}`, {
    signal,
  });
  if (!response.ok) {
    throw new Error(`Loading ${file} failed with status ${response.status}`);
  }
  return (await response.json()) as TimelineData;
}
