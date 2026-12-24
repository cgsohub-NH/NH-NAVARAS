import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

function isValidSupabaseUrl(value: string): boolean {
  if (!value || value.includes('YOUR_SUPABASE_URL')) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const isSupabaseConfigured =
  isValidSupabaseUrl(rawUrl) &&
  Boolean(rawAnonKey) &&
  !rawAnonKey.includes('YOUR_SUPABASE_ANON_KEY');

if (!isSupabaseConfigured && typeof console !== 'undefined') {
  console.warn(
    '[NAVARAS] Supabase credentials (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY) are missing or unconfigured. ' +
      'Falling back safely to the existing configured backend without crashing. ' +
      'Add your project keys to .env (see .env.example) to enable Supabase persistence and Auth.'
  );
}

/**
 * Shared Supabase client instance.
 * Returns `null` when VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are not configured.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
