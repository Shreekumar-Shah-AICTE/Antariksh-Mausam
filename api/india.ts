/** Vercel Function. GET /api/india: yesterday's Hyderabad magnetometer swing (INTERMAGNET, proxied: no CORS upstream). */
import { liveRoutes } from '../server/routes.js';

export default { fetch: (request: Request): Promise<Response> => liveRoutes().india(request) };
