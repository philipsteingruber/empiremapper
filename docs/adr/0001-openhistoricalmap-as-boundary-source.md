---
status: accepted
---

# OpenHistoricalMap as the boundary source

Snapshots need borders as they actually stood on a given day, including occupied territory, puppet states and named Regions such as Danzig and the Sudetenland. We use [OpenHistoricalMap](https://www.openhistoricalmap.org/) (OHM), because it is the only open dataset with day-precise dates that records wartime control and not just legal borders. Its CC0 license also leaves publishing open. We take OHM data as it is and only curate (check against a reference, fix gaps) if accuracy proves insufficient in practice.

## Considered Options

- **CShapes 2.0 (ETH Zurich)**: cleaner and consistent, but records only de jure borders, so Poland and France stay whole through WWII. It has no Regions and is licensed non-commercial only.
- **Stanford "Building a New Order"**: monthly wartime maps that match the design closely, but licensed for non-profit educational use only. Kept as a reference for checking boundaries, not shipped.
- **aourednik/historical-basemaps**: only 1938 and 1945 in the WWII range, coarse outlines, no Regions.

## Consequences

Known gaps at the time of the decision: no Vichy France entity was found, and the Memel Territory ends in 1923. Snapshot accuracy depends on OHM's crowd-mapped coverage. Spot checks (Dec 2026) found good coverage from about 1800 onward (1812, 1863, 1914, 1980), while ancient coverage is largely limited to the Roman Empire.

OHM's `end_date` is exclusive: it is the first date a feature no longer holds. Consecutive versions of a feature share that boundary date, so date filtering must treat `end_date` as exclusive and must not stretch a bare year to 31 December. Doing so draws overlapping duplicates at every handover.
