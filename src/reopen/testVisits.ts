import { isoDate } from "@/date/isoDate";
import type { Timeline } from "@/timeline/timeline";
import type { LastVisit } from "./lastVisit";

/** Test fixtures for the last-visit tests. */
export const wwii: Timeline = {
  id: "wwii-europe",
  name: "WWII Europe",
  dataFile: "wwii-europe.geojson",
  homeView: { center: [13.4, 52.5], zoom: 4 },
  breakpoints: [
    { date: isoDate("1938-01-01") },
    { date: isoDate("1946-01-01") },
  ],
};

export const coldWar: Timeline = {
  id: "cold-war",
  name: "Cold War",
  dataFile: "cold-war.geojson",
  homeView: { center: [20, 50], zoom: 3 },
  breakpoints: [
    { date: isoDate("1947-03-12") },
    { date: isoDate("1991-12-26") },
  ],
};

/** The first Timeline as it first appears. */
export const firstVisit: LastVisit = {
  timeline: wwii,
  date: isoDate("1938-01-01"),
  view: wwii.homeView,
};

/** A visit to the second Timeline, away from its opening date and view. */
export const savedVisit: LastVisit = {
  timeline: coldWar,
  date: isoDate("1950-06-25"),
  view: { center: [18.65, 54.35], zoom: 8 },
};
