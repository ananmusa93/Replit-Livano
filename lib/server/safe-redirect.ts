/**
 * Resolve a caller-supplied redirect to a SAME-ORIGIN path only — blocks open redirects,
 * including protocol-relative (`//host`) and backslash (`/\\host`) tricks that the
 * WHATWG URL parser normalizes to an off-origin host. Returns '/' for anything unsafe.
 */
export function safeRedirectPath(requested: string | null | undefined, base: string): string {
  if (!requested) return '/';
  try {
    const url = new URL(requested, base);
    if (url.origin !== new URL(base).origin) return '/';
    return url.pathname + url.search;
  } catch {
    return '/';
  }
}
