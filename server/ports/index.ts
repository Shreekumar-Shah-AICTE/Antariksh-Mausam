/**
 * The server's ports: the narrow interfaces services depend on. Adapters (NOAA, INTERMAGNET,
 * Gemini, Upstash, recorded fixtures) implement them, and compose.ts picks which ones run.
 */
import type { Readings } from '../../shared/domain/snapshot.js';
import type { MagnetometerDay } from '../../shared/contracts/magnetometer.js';
import type { Result } from '../../shared/contracts/result.js';
import type { Language } from '../../shared/config/languages.js';
import type { VoicePreset } from '../../shared/config/voices.js';
import type { Turn } from '../../shared/contracts/speech.js';

/** NOAA readings for the snapshot. `recorded` lists feeds that came from the recorded sample. */
export interface SpaceWeatherFeed {
  read(): Promise<Result<{ readings: Readings; recorded: readonly string[] }>>;
}

/** One observatory's minute data for one UTC day (YYYY-MM-DD). */
export interface MagnetometerFeed {
  day(station: 'HYB' | 'ABG', date: string): Promise<Result<MagnetometerDay>>;
}

/** A function the model may call: its name, what it is for and its JSON Schema parameters. */
export interface ToolSpec {
  readonly name: string;
  readonly description: string;
  readonly parameters: Readonly<Record<string, unknown>>;
}

export interface ToolCall {
  readonly name: string;
  readonly args: Readonly<Record<string, unknown>>;
  /** Gemini 3 thought signature: sent back unchanged with the call on the next round. */
  readonly signature?: string;
}

/** One message in the model conversation, including tool calls and their results. */
export type ModelTurn =
  | { readonly role: 'user' | 'model'; readonly text: string }
  | { readonly role: 'call'; readonly calls: readonly ToolCall[] }
  | { readonly role: 'result'; readonly results: readonly { name: string; output: unknown }[] };

export interface TextRequest {
  readonly system: string;
  readonly turns: readonly ModelTurn[];
  readonly tools: readonly ToolSpec[];
  /** JSON Schema for a structured answer (no tools then). */
  readonly schema?: unknown;
  readonly maxOutputTokens: number;
}

/** The model's next step: words, or calls to make before it answers. */
export type ModelStep = { readonly kind: 'text'; readonly text: string } | { readonly kind: 'calls'; readonly calls: readonly ToolCall[] };

/** A step plus the model that produced it. */
export type TextAnswer = ModelStep & { readonly model: string };

export interface TextModel {
  generate(request: TextRequest): Promise<Result<TextAnswer>>;
}

export interface SpeechRequest {
  readonly turns: readonly Turn[];
  readonly lang: Language;
  readonly preset: VoicePreset;
}

/** Speech synthesis: WAV bytes for a script. */
export interface SpeechModel {
  speak(request: SpeechRequest): Promise<Result<{ wav: Uint8Array; model: string }>>;
}

/** A text cache with expiry. A miss or a store error returns null; it never throws. */
export interface Cache {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSeconds: number): Promise<void>;
}

/** A named limit: a burst window per client, a daily allowance per client and a daily ceiling for the whole app. */
export interface LimitPolicy {
  readonly name: string;
  readonly perClient: number;
  readonly windowSeconds: number;
  readonly perClientDaily: number;
  readonly dailyTotal: number;
}

export interface LimitDecision {
  readonly allowed: boolean;
  readonly reason: 'ok' | 'client' | 'client-daily' | 'daily' | 'unavailable';
  readonly retryAfterSeconds: number;
}

export interface RateLimiter {
  check(clientKey: string, policy: LimitPolicy): Promise<LimitDecision>;
}

export interface Clock {
  now(): number;
}

export type LogFields = Readonly<Record<string, string | number | boolean>>;

/** Structured log lines: outcomes, counts and timings only, never user text or secrets. */
export interface Logger {
  info(event: string, fields?: LogFields): void;
  warn(event: string, fields?: LogFields): void;
}
