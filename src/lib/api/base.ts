/**
 * Where the API is: on the app's own origin. nginx (or the Vite dev server) proxies it to the backend, so the session
 * cookie is first-party, no CORS is involved, and one build serves every environment.
 */
export const API_BASE_URL = '/api/v1';
