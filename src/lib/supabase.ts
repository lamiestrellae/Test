import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta as any).env.VITE_SUPABASE_URL;
const supabaseAnonKey = (import.meta as any).env.VITE_SUPABASE_ANON_KEY;

export const HAS_SUPABASE = Boolean(supabaseUrl && supabaseAnonKey);

// Create the Supabase client only if keys are available
export const supabase = HAS_SUPABASE 
  ? createClient(supabaseUrl, supabaseAnonKey) 
  : null;
