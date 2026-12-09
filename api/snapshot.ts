/** Vercel Function. GET /api/snapshot: the live dashboard snapshot (NOAA feeds, recorded sample as fallback). */
import { liveRoutes } from '../server/routes.js';

export default { fetch: (request: Request): Promise<Response> => liveRoutes().snapshot(request) };
