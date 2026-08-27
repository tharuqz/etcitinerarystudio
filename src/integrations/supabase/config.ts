// These two values are public browser configuration, not secrets.
// Replace them with the values from YOUR Supabase project, then commit this file.
// Never put a service-role/secret key here.
const SUPABASE_URL = 'https://YOUR-PROJECT.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'YOUR_PUBLISHABLE_OR_ANON_KEY';

export function getSupabasePublicConfig() {
  if (SUPABASE_URL.includes('YOUR-PROJECT') || SUPABASE_PUBLISHABLE_KEY.startsWith('YOUR_')) {
    throw new Error(
      'Supabase is not configured. Edit src/integrations/supabase/config.ts with your project URL and publishable key.',
    );
  }

  return {
    supabaseUrl: SUPABASE_URL,
    supabasePublishableKey: SUPABASE_PUBLISHABLE_KEY,
  };
}