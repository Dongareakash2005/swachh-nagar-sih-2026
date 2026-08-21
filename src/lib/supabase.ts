/**
 * Supabase Client — Swachh Nagar SIH 2026
 *
 * This module initializes and exports the typed Supabase client.
 * All database, auth, storage, and realtime interactions go through
 * the `supabase` export from this file.
 *
 * Usage:
 *   import { supabase, isSupabaseConfigured } from '@/lib/supabase';
 *
 * Phase 1: Client setup only (no auth/DB calls yet)
 * Phase 2+: Auth, reports, comments, upvotes, realtime
 */

import { createClient } from '@supabase/supabase-js';
import type { Database } from '../types/database';

// ────────────────────────────────────────────────────────────
// Environment Variables
// Set these in your .env file (copy from .env.example)
// ────────────────────────────────────────────────────────────
const rawSupabaseUrl =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL) ||
  (typeof process !== 'undefined' && process.env?.VITE_SUPABASE_URL) ||
  '';

const rawSupabaseAnonKey =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_ANON_KEY) ||
  (typeof process !== 'undefined' && process.env?.VITE_SUPABASE_ANON_KEY) ||
  '';

const cleanUrl = (rawSupabaseUrl || '')
  .trim()
  .replace(/^["']|["']$/g, '')
  .trim()
  .replace(/\/+$/, '');

const cleanAnonKey = (rawSupabaseAnonKey || '')
  .trim()
  .replace(/^["']|["']$/g, '')
  .trim();

export const supabaseUrl = cleanUrl
  ? cleanUrl.startsWith('http://') || cleanUrl.startsWith('https://')
    ? cleanUrl
    : `https://${cleanUrl}`
  : '';

export const supabaseAnonKey = cleanAnonKey;

// ────────────────────────────────────────────────────────────
// Configuration Check
// The app continues to work as a prototype if env vars are missing.
// No crash — just a console warning during development.
// ────────────────────────────────────────────────────────────
export const isSupabaseConfigured: boolean = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  !supabaseUrl.includes('your-project-ref') &&
  !supabaseUrl.includes('placeholder') &&
  !supabaseAnonKey.includes('your-anon-key') &&
  !supabaseAnonKey.includes('placeholder')
);

if (!isSupabaseConfigured) {
  console.warn(
    '\n🟡 [Swachh Nagar] Supabase project credentials are not configured or still using placeholder values.\n' +
    `   Current URL: "${supabaseUrl || 'EMPTY'}"\n` +
    '   To connect real Supabase storage & database, configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Settings/env.\n'
  );
}

// ────────────────────────────────────────────────────────────
// Supabase Client
//
// Uses placeholder values when not configured so the module
// exports are always defined (prevents import errors in prototype
// mode while the rest of the app continues to work normally).
//
// `isSupabaseConfigured` is exported so calling code can check
// before making real API calls (used in later phases).
// ────────────────────────────────────────────────────────────
export const supabase = createClient<Database>(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key',
  {
    auth: {
      // Automatically refreshes the JWT before it expires
      autoRefreshToken: true,
      // Persists the session in localStorage between page loads
      persistSession: true,
      // Picks up the session from the URL after OAuth / magic-link flows
      detectSessionInUrl: true,
      // Storage key prefix to avoid collisions if multiple apps share origin
      storageKey: 'swachh-nagar-auth',
    },
    realtime: {
      params: {
        // Limit realtime events to avoid rate limiting on free tier
        eventsPerSecond: 10,
      },
    },
  }
);

// ────────────────────────────────────────────────────────────
// Typed helpers — convenience re-exports
// ────────────────────────────────────────────────────────────

/** Type-safe reference to the 'reports' table */
export const reportsTable = () => supabase.from('reports');

/** Type-safe reference to the 'comments' table */
export const commentsTable = () => supabase.from('comments');

/** Type-safe reference to the 'upvotes' table */
export const upvotesTable = () => supabase.from('upvotes');

/** Type-safe reference to the 'profiles' table */
export const profilesTable = () => supabase.from('profiles');

/** Reference to the report-images storage bucket */
export const reportImagesBucket = () => supabase.storage.from('report-images');

/** Reference to the voice-notes storage bucket */
export const voiceNotesBucket = () => supabase.storage.from('voice-notes');

export default supabase;
