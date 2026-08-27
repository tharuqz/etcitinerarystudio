// Client-side error reporting hook. Logs to the console; swap in Sentry or your
// own endpoint here if you want remote reporting.
export function reportClientError(error: unknown, context: Record<string, unknown> = {}) {
  if (typeof window === 'undefined') return;
  console.error('[app error]', error, context);
}
