# ADR 0003: The AI explains, the code decides

**Status:** accepted

## Context

Language models are good at plain explanations in Hindi and Gujarati, and bad at being reliably exact. A wrong Kp value or a "GPS will fail tonight" would break the brief's safety rule.

## Decision

Code fetches, validates and interprets the data; Gemini only phrases it. The assistant gets facts through tools whose results come from the snapshot. Before any AI text is shown:

1. the reply must match its zod schema;
2. every number in it must appear in the snapshot, a tool result or a short list of well-known constants (`shared/domain/numbers.ts`);
3. it must not predict outages, GPS failures, satellite failures or health effects (`shared/domain/claims.ts`).

If any check fails, or the model times out, the app shows a built-in answer written by code from the same data, labelled as such.

## Consequences

- The assistant can't invent a number, and the tests prove it (`server/services/assistant.test.ts`).
- Answers stay useful when Gemini is down or the quota runs out.
- Some correct but unusual numbers are rejected; the fallback answer covers them.
