/**
 * Provenance as a type. Every fact the app shows carries its source, its time and what kind of
 * statement it is, so observed data, official forecasts and our explanations can never be mixed up.
 */
import { z } from 'zod';
import { SOURCE_IDS } from '../config/sources.js';

/** The three kinds of statement the problem brief asks us to keep apart. */
export const FACT_KINDS = ['observed', 'official-forecast', 'our-explanation'] as const;
export const FactKind = z.enum(FACT_KINDS);
export type FactKind = z.infer<typeof FactKind>;

export const SourceId = z.enum(SOURCE_IDS);

/** An ISO 8601 UTC timestamp. */
export const IsoTime = z.iso.datetime({ offset: true });

/** Wraps a value schema into a fact schema with its provenance. */
export function fact<T extends z.ZodType>(value: T) {
  return z.object({
    value,
    source: SourceId,
    at: IsoTime,
    kind: FactKind,
  });
}

/** A fact as the UI receives it. */
export interface Fact<T> {
  readonly value: T;
  readonly source: z.infer<typeof SourceId>;
  readonly at: string;
  readonly kind: FactKind;
}
