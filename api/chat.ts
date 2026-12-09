/** Vercel Function. POST /api/chat: the Gemini assistant with tools over checked data. Keys stay on the server. */
import { liveRoutes } from '../server/routes.js';

export default { fetch: (request: Request): Promise<Response> => liveRoutes().chat(request) };
