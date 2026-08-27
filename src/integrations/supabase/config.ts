// These two values are public browser configuration, not secrets.
// Replace them with the values from YOUR Supabase project, then commit this file.
// Never put a service-role/secret key here.
const SUPABASE_URL = 'https://xzskwrmcbxzrxjvjqopy.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh6c2t3cm1jYnh6cnhqdmpxb3B5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc4Mzc5NDEsImV4cCI6MjEwMzQxMzk0MX0.peuk3k5A1Lyu2zqJJHF0XBTYSQlIZIdqYfBhxbmPRz0';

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
