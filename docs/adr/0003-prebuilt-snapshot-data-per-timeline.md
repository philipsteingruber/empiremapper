---
status: accepted
---

# Prebuilt Snapshot data per Timeline, filtered by date in the browser

Snapshots must work for any date on desktop (the time slider), not only at Breakpoints. For each Timeline, a build step extracts from OpenHistoricalMap every Country, Dependency, Region and place valid at any moment in the Timeline's date range, keeping each feature's start and end dates. The browser loads that one file and shows the Snapshot for a date by filtering on those dates (end date exclusive, a bare year meaning its first day).

## Considered Options

- **OHM vector tiles read directly in the browser**: any date anywhere with no build step, but server-side requests to the tile host were refused during prototyping, Dependency classification would have to happen in the browser, and local data fixes would be impossible.
- **One prebuilt file per Breakpoint**: slightly simpler, but rules out the any-date slider, and moving to per-Timeline files later would mean reworking the pipeline and the drawing code.

## Consequences

Dates outside every Timeline show no Snapshot. Each new Timeline needs a data build. The data file is larger than a single-date extract because it holds every border version in the range.
