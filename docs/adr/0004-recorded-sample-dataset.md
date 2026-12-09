# ADR 0004: A recorded sample for every feed

**Status:** accepted

## Context

The brief allows a public or recorded feed. Live demos happen on bad Wi-Fi, NOAA occasionally returns errors, and INTERMAGNET publishes Indian data about a day late. Tests also need stable data.

## Decision

Ship a recorded sample for each NOAA feed, one Hyderabad day and two storms (May 2024 and January 2026) in `shared/fixtures/`, validated by the same schemas as live data (`shared/data/recorded.ts`). If a live feed fails, only that feed falls back to its sample, and the snapshot lists it in `recorded` so the screen says so.

## Consequences

- The dashboard always renders, even offline (the service worker serves the shell).
- The storm replay works on a quiet day.
- Tests run on real-shaped data with no network.
- The sample ages; it is clearly labelled with its date, so it is never mistaken for live data.
