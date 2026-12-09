/**
 * The chat assistant. Gemini answers with tool calls over checked data (up to three rounds); the
 * final text must pass the number check and the safety check, or the built-in answer is used.
 */
import { LIMITS } from '../../shared/config/limits.js';
import type { ChatReply, ChatRequest } from '../../shared/contracts/assistant.js';
import { ok, type Result } from '../../shared/contracts/result.js';
import { ruleReply } from '../../shared/domain/answers.js';
import { allowedNumbers } from '../../shared/domain/bulletin.js';
import { makesForbiddenClaim } from '../../shared/domain/claims.js';
import { asciiDigits, numbersIn, unknownNumbers } from '../../shared/domain/numbers.js';
import type { Logger, ModelTurn, TextModel } from '../ports/index.js';
import { assistantSystem, questionBlock } from './prompts.js';
import { QUOTABLE_NUMBERS } from '../../shared/config/physics.js';
import { ASSISTANT_TOOLS, runTools, type ToolContext, type ToolOutcome } from './tools.js';

const MAX_ROUNDS = 3;
const MAX_OUTPUT_TOKENS = 1_024;

function opening(request: ChatRequest): ModelTurn[] {
  return request.messages.map((message, index) =>
    index === request.messages.length - 1
      ? { role: 'user', text: questionBlock(message.text) }
      : { role: message.role, text: message.text },
  );
}

/** Numbers from tool results join the allowed set, so a storm's facts can be quoted. */
const resultNumbers = (outcome: ToolOutcome): number[] => numbersIn(JSON.stringify(outcome.results));

export interface AssistantDeps {
  readonly model: TextModel;
  readonly log: Logger;
}

/** Answers one chat request. Always returns a reply (the built-in one when the model can't). */
export async function answer(request: ChatRequest, context: ToolContext, deps: AssistantDeps): Promise<Result<ChatReply>> {
  const turns = opening(request);
  const gathered: ToolOutcome = { results: [], cards: [], actions: [] };
  for (let round = 0; round < MAX_ROUNDS; round += 1) {
    const step = await deps.model.generate({
      system: assistantSystem(request.lang, request.level),
      turns,
      tools: ASSISTANT_TOOLS,
      maxOutputTokens: MAX_OUTPUT_TOKENS,
    });
    if (!step.ok) break;
    if (step.value.kind === 'calls') {
      const outcome = await runTools(step.value.calls, context);
      gathered.results.push(...outcome.results);
      gathered.cards.push(...outcome.cards);
      gathered.actions.push(...outcome.actions);
      turns.push({ role: 'call', calls: step.value.calls }, { role: 'result', results: outcome.results });
      continue;
    }
    const text = asciiDigits(step.value.text.trim());
    const allowed = [...allowedNumbers(context.snapshot), ...resultNumbers(gathered), ...QUOTABLE_NUMBERS];
    const unknown = unknownNumbers(text, allowed);
    if (text === '' || unknown.length > 0 || makesForbiddenClaim(text)) {
      deps.log.warn('assistant-check-failed', { empty: text === '', unknownNumbers: unknown.length });
      break;
    }
    return ok({
      text,
      cards: gathered.cards.slice(0, LIMITS.maxCards),
      actions: gathered.actions.slice(0, LIMITS.maxActions),
      kind: 'our-explanation',
      sources: ['noaa-swpc', 'antariksh'],
      basedOn: context.snapshot.generatedAt,
      by: 'gemini',
    });
  }
  return ok(ruleReply(context.snapshot, request.lang));
}
