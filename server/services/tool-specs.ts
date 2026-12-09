/** JSON Schema declarations of the assistant's tools, as Gemini function calling expects them. */
import type { ToolSpec } from '../ports/index.js';

const none = { type: 'object', properties: {} } as const;
const one = (name: string, values: readonly string[], description: string) => ({
  type: 'object',
  properties: { [name]: { type: 'string', enum: values, description } },
  required: [name],
});

export const TOOL_SPECS: readonly ToolSpec[] = [
  {
    name: 'get_current_conditions',
    description:
      'Live space weather now: Kp, NOAA R/S/G scales, solar wind, X-ray class, alerts, and NOAA official 3-day forecast. Call before answering anything about current conditions.',
    parameters: none,
  },
  {
    name: 'get_india_magnetometer',
    description: "Yesterday's needle swing (nT) at the Hyderabad magnetic observatory, India.",
    parameters: none,
  },
  {
    name: 'get_storm_replay',
    description: 'Recorded facts of a past storm: peak Kp, G level, deepest dip at Alibag, key moments.',
    parameters: one('storm', ['may-2024', 'jan-2026'], 'May 2024 (G5) or January 2026 (G4) storm'),
  },
  {
    name: 'explain_scale',
    description: 'Official NOAA thresholds of the R, S or G scale.',
    parameters: one('scale', ['R', 'S', 'G'], 'Which NOAA scale'),
  },
  {
    name: 'show_card',
    description: 'Attach a visual card under your answer (the app fills in live numbers).',
    parameters: one(
      'card',
      ['kp', 'india', 'scale-R', 'scale-S', 'scale-G', 'wave-light', 'wave-particles', 'wave-cloud', 'storm-may-2024', 'storm-jan-2026'],
      'Card to show',
    ),
  },
  {
    name: 'open_storm_replay',
    description: 'Open and play the storm replay in the app.',
    parameters: one('storm', ['may-2024', 'jan-2026'], 'Which storm'),
  },
  {
    name: 'show_section',
    description: 'Scroll the app to a section.',
    parameters: one('section', ['now', 'waves', 'india', 'replay', 'radio', 'learn'], 'Section'),
  },
  {
    name: 'set_language',
    description: 'Switch the app language when the user asks.',
    parameters: one('lang', ['en', 'hi', 'gu'], 'en English, hi Hindi, gu Gujarati'),
  },
  {
    name: 'set_explain_level',
    description: 'Change how simply the app explains things.',
    parameters: one('level', ['kid', 'student', 'scientist'], 'Explain level'),
  },
  { name: 'play_antariksh_radio', description: 'Start the Antariksh Radio spoken bulletin.', parameters: none },
  { name: 'start_quiz', description: 'Start the space weather quiz.', parameters: none },
];
