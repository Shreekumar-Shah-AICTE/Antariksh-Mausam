/** The real clock and the stdout logger (one JSON line per event, collected by Vercel). */
import type { Clock, Logger, LogFields } from '../ports/index.js';

export const systemClock: Clock = { now: () => Date.now() };

function write(level: 'info' | 'warn', event: string, fields: LogFields = {}): void {
  process.stdout.write(`${JSON.stringify({ level, event, at: new Date().toISOString(), ...fields })}\n`);
}

export const stdoutLogger: Logger = {
  info: (event, fields) => {
    write('info', event, fields);
  },
  warn: (event, fields) => {
    write('warn', event, fields);
  },
};

/** A logger that drops everything: for tests and for the build-time checks. */
export const silentLogger: Logger = { info: () => undefined, warn: () => undefined };
