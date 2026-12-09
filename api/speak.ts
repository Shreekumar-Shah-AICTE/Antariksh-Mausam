/** Vercel Function. POST /api/speak: Gemini speech for a script; returns WAV audio. */
import { liveRoutes } from '../server/routes.js';

export default { fetch: (request: Request): Promise<Response> => liveRoutes().speak(request) };
