# ADR 0002: Provenance as a type

**Status:** accepted

## Context

The brief's safety rule asks the app to show actual levels and timestamps, and to keep observations, forecasts and explanations apart. A label added by hand in the UI is easy to forget.

## Decision

Every value the dashboard shows is a `Fact`: the value plus its `source`, its time `at`, and its `kind`, one of `observed`, `official-forecast` or `our-explanation` (`shared/contracts/provenance.ts`). The snapshot schema is built from facts, so the server can't return an unlabelled number and the UI's `Provenance` badge always has something to show.

## Consequences

- The three badges appear everywhere with no extra work per feature.
- Computed values, such as the solar wind's arrival time, are forced to say they are our explanation.
- Contract changes are checked on both ends: the server validates its output and the browser validates its input with the same zod schema.
