// Centralized API base URL. Set VITE_API_BASE_URL in .env (or your hosting
// provider's env vars). Falls back to localhost for dev convenience.
export const API_BASE_URL: string =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") ||
  "http://localhost:8000";

export function apiUrl(path: string): string {
  if (!path.startsWith("/")) path = "/" + path;
  return `${API_BASE_URL}${path}`;
}
