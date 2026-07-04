// Single entry point for all data access. Picks the real Supabase backend
// when configured, otherwise the localStorage demo backend.

import { isSupabaseConfigured } from '../lib/supabaseClient'
import { demoAdapter } from './demoAdapter'
import { supabaseAdapter } from './supabaseAdapter'

export const dataService = isSupabaseConfigured ? supabaseAdapter : demoAdapter
export const isDemoMode = !isSupabaseConfigured
