/**
 * The safety rule from the brief: no claims that infrastructure will fail and no health claims.
 * The model is told this; this check refuses any English answer that predicts such harm anyway.
 */

const HARM = String.raw`(power (outage|cut|failure|blackout)s?|outages?|grid (failure|collapse)|gps (failure|outage|errors?)|satellite (failure|loss)|sick|illness|health (risk|effect|problem)s?|cancer|headaches?)`;
const FUTURE = String.raw`\b(will|would|going to|is expected to|are expected to|is likely to|are likely to)\b`;

const PREDICTED_HARM = new RegExp(`${FUTURE}[^.!?\\n]{0,60}\\b${HARM}`, 'iu');
const HEALTH = /\b(affects?|harms?|hurts?|dangerous to) (your|people'?s?|human) (health|body|heart|brain|sleep)/iu;

/** True when the text predicts an outage, a GPS failure or a health effect. O(n). */
export function makesForbiddenClaim(text: string): boolean {
  return PREDICTED_HARM.test(text) || HEALTH.test(text);
}
