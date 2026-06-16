import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://pyrkaqoljlmagvpxwfkk.supabase.co';
const supabaseAnonKey = 'sb_publishable_Q7rxgHQZU8_ZvDHACTT-9A_XEUDU-iy';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
