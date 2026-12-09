/**
 * The assistant's tools. Data tools run here on checked data; app tools only record what the
 * browser should do (open a replay, switch language) and the browser decides whether to do it.
 */
import { z } from 'zod';
import { Action, Card } from '../../shared/contracts/assistant.js';
import type { StormRecord } from '../../shared/contracts/magnetometer.js';
import type { IndiaReport, Snapshot } from '../../shared/contracts/snapshot.js';
import type { ToolCall, ToolSpec } from '../ports/index.js';
import { conditionsView, indiaView, scaleView, stormView } from './facts.js';
import { TOOL_SPECS } from './tool-specs.js';

export interface ToolContext {
  readonly snapshot: Snapshot;
  readonly india: () => Promise<IndiaReport | null>;
  readonly storms: Readonly<Record<StormRecord['id'], StormRecord>>;
}

/** What one round of tool calls produced. */
export interface ToolOutcome {
  readonly results: { name: string; output: unknown }[];
  readonly cards: z.infer<typeof Card>[];
  readonly actions: z.infer<typeof Action>[];
}

const StormArgs = z.object({ storm: z.enum(['may-2024', 'jan-2026']) });
const ScaleArgs = z.object({ scale: z.enum(['R', 'S', 'G']) });
const CardArgs = z.object({
  card: z.enum([
    'kp',
    'india',
    'scale-R',
    'scale-S',
    'scale-G',
    'wave-light',
    'wave-particles',
    'wave-cloud',
    'storm-may-2024',
    'storm-jan-2026',
  ]),
});

/** A card name as the model writes it ("scale-G") to the card contract. */
export function cardFrom(name: z.infer<typeof CardArgs>['card']): z.infer<typeof Card> {
  if (name === 'kp' || name === 'india') return { type: name };
  const [type, rest = ''] = name.split(/-(.*)/su);
  return Card.parse(type === 'scale' ? { type, scale: rest } : type === 'wave' ? { type, wave: rest } : { type: 'storm', storm: rest });
}

/** Browser actions, checked against the action contract; null when the call is malformed. */
export function actionFrom(call: ToolCall): z.infer<typeof Action> | null {
  const map: Readonly<Record<string, unknown>> = {
    open_storm_replay: { type: 'open-replay', storm: call.args['storm'] },
    show_section: { type: 'show-section', section: call.args['section'] },
    set_language: { type: 'set-language', lang: call.args['lang'] },
    set_explain_level: { type: 'set-level', level: call.args['level'] },
    play_antariksh_radio: { type: 'play-radio' },
    start_quiz: { type: 'start-quiz' },
  };
  const parsed = Action.safeParse(map[call.name]);
  return parsed.success ? parsed.data : null;
}

async function dataTool(call: ToolCall, context: ToolContext): Promise<unknown> {
  switch (call.name) {
    case 'get_current_conditions':
      return conditionsView(context.snapshot);
    case 'get_india_magnetometer': {
      const report = await context.india();
      return report === null ? { error: 'India data unavailable right now' } : indiaView(report);
    }
    case 'get_storm_replay': {
      const args = StormArgs.safeParse(call.args);
      return args.success ? stormView(context.storms[args.data.storm]) : { error: 'storm must be may-2024 or jan-2026' };
    }
    case 'explain_scale': {
      const args = ScaleArgs.safeParse(call.args);
      return args.success ? scaleView(args.data.scale) : { error: 'scale must be R, S or G' };
    }
    default:
      return undefined;
  }
}

/** Runs one round of calls. Unknown tools get an error result, never an exception. */
export async function runTools(calls: readonly ToolCall[], context: ToolContext): Promise<ToolOutcome> {
  const outcome: ToolOutcome = { results: [], cards: [], actions: [] };
  for (const call of calls) {
    const data = await dataTool(call, context);
    if (data === undefined) uiTool(call, outcome);
    else outcome.results.push({ name: call.name, output: data });
  }
  return outcome;
}

/** A card or action call: recorded in the outcome, answered with done or an error. */
function uiTool(call: ToolCall, outcome: ToolOutcome): void {
  const card = call.name === 'show_card' ? CardArgs.safeParse(call.args) : null;
  if (card?.success === true) outcome.cards.push(cardFrom(card.data.card));
  const action = actionFrom(call);
  if (action !== null) outcome.actions.push(action);
  const done = card?.success === true || action !== null;
  outcome.results.push({ name: call.name, output: done ? { done: true } : { error: 'unknown tool or bad arguments' } });
}

export const ASSISTANT_TOOLS: readonly ToolSpec[] = TOOL_SPECS;
