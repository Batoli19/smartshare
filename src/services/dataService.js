// Single entry point for all data access. Picks the real Supabase backend
// when configured, otherwise the localStorage demo backend.
//
// The demo sandbox is never one click away: entering it requires the demo
// access code (VITE_DEMO_ACCESS_CODE). On a configured (live) build the
// sandbox stays completely hidden until unlocked with the code.

import { isSupabaseConfigured } from '../lib/supabaseClient'
import { demoAdapter } from './demoAdapter'
import { supabaseAdapter } from './supabaseAdapter'

const DEMO_FLAG = 'smartshare_demo_unlocked'

export const demoAccessCode = import.meta.env.VITE_DEMO_ACCESS_CODE || 'PITCH-2026'

const demoUnlocked = (() => {
  try {
    return localStorage.getItem(DEMO_FLAG) === '1'
  } catch {
    return false
  }
})()

export const isDemoMode = !isSupabaseConfigured || demoUnlocked

// True when a live build is running the demo sandbox by explicit unlock.
export const demoForced = isSupabaseConfigured && demoUnlocked

export const dataService = isDemoMode ? demoAdapter : supabaseAdapter

/** Unlock the demo sandbox with the access code. Caller reloads on success. */
export function unlockDemo(code) {
  if ((code || '').trim().toUpperCase() !== demoAccessCode.toUpperCase()) return false
  try {
    localStorage.setItem(DEMO_FLAG, '1')
  } catch {
    /* storage unavailable */
  }
  return true
}

/** Leave the demo sandbox and return to the live backend. */
export function exitDemo() {
  try {
    localStorage.removeItem(DEMO_FLAG)
  } catch {
    /* storage unavailable */
  }
}
