---
status: accepted
---

# Static, client-only app with no backend

Everything the MVP needs is either a public service the browser can call directly (OpenHistoricalMap tiles, Wikipedia summaries, the Modern Map basemap) or a small data file bundled with the app (Timelines). So empiremapper is a static site with no server, no database and no accounts. This deliberately departs from the usual tRPC default, because tRPC connects a frontend to its own server and there is none. A backend becomes worth adding when Timelines can be edited in the app and need to sync between devices. That change stays contained, because a Timeline is a name plus a list of labelled dates.
