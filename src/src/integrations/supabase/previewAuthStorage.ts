// Session storage for the Supabase auth client.
// Browser: localStorage. Server (SSR): undefined so supabase-js uses its in-memory store.
export function brokeredPreviewStorage() {
  if (typeof window === 'undefined') return undefined;
  return window.localStorage;
}
