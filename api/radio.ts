/** Vercel Function. POST /api/radio: an Antariksh Radio script in English, Hindi or Gujarati. */
import { liveRoutes } from '../server/routes.js';

export default { fetch: (request: Request): Promise<Response> => liveRoutes().radio(request) };
