/**
 * Gemini text through @google/genai, with function calling. The conversation (including tool
 * calls, their thought signatures and results) is mapped to Gemini contents on every round.
 */
import { GoogleGenAI, ThinkingLevel, type Content, type GenerateContentResponse } from '@google/genai';
import type { ModelStep, ModelTurn, TextModel, TextRequest, ToolCall } from '../ports/index.js';
import { firstSuccess, type AttemptPlan, type ProviderCall } from './attempts.js';
import type { Clock, Logger } from '../ports/index.js';

/** Conversation turns as Gemini contents. O(n). */
export function toContents(turns: readonly ModelTurn[]): Content[] {
  return turns.map((turn) => {
    switch (turn.role) {
      case 'user':
      case 'model':
        return { role: turn.role, parts: [{ text: turn.text }] };
      case 'call':
        return {
          role: 'model',
          parts: turn.calls.map((call) => ({
            functionCall: { name: call.name, args: { ...call.args } },
            ...(call.signature === undefined ? {} : { thoughtSignature: call.signature }),
          })),
        };
      case 'result':
        return {
          role: 'user',
          parts: turn.results.map((result) => ({ functionResponse: { name: result.name, response: { output: result.output } } })),
        };
    }
  });
}

/** The model's tool calls (with signatures) or its text. */
export function readAnswer(response: GenerateContentResponse): ModelStep {
  const parts = response.candidates?.[0]?.content?.parts ?? [];
  const calls: ToolCall[] = parts.flatMap((part) =>
    part.functionCall?.name === undefined
      ? []
      : [
          {
            name: part.functionCall.name,
            args: part.functionCall.args ?? {},
            ...(part.thoughtSignature === undefined ? {} : { signature: part.thoughtSignature }),
          },
        ],
  );
  if (calls.length > 0) return { kind: 'calls', calls };
  return { kind: 'text', text: response.text ?? '' };
}

/** The real provider call for one key and model. */
export function geminiTextCall(request: TextRequest): ProviderCall<ModelStep> {
  return async (key, model, signal) => {
    const ai = new GoogleGenAI({ apiKey: key });
    const tools =
      request.tools.length === 0
        ? undefined
        : [
            {
              functionDeclarations: request.tools.map((tool) => ({
                name: tool.name,
                description: tool.description,
                parametersJsonSchema: tool.parameters,
              })),
            },
          ];
    const response = await ai.models.generateContent({
      model,
      contents: toContents(request.turns),
      config: {
        systemInstruction: request.system,
        maxOutputTokens: request.maxOutputTokens,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        abortSignal: signal,
        ...(tools === undefined ? {} : { tools }),
        ...(request.schema === undefined ? {} : { responseMimeType: 'application/json', responseJsonSchema: request.schema }),
      },
    });
    return readAnswer(response);
  };
}

export interface GeminiTextOptions {
  readonly plan: AttemptPlan;
  readonly clock: Clock;
  readonly log: Logger;
  /** Replaced in tests; the real SDK call by default. */
  readonly call?: (request: TextRequest) => ProviderCall<ModelStep>;
}

export function geminiText(options: GeminiTextOptions): TextModel {
  const makeCall = options.call ?? geminiTextCall;
  return {
    async generate(request) {
      const result = await firstSuccess(options.plan, makeCall(request), {
        now: () => options.clock.now(),
        log: options.log,
        task: 'text',
      });
      return result.ok ? { ok: true, value: { ...result.value.value, model: result.value.model } } : result;
    },
  };
}
