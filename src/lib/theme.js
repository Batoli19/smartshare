// Theme plumbing: light / dark / system, persisted per browser and applied
// as data-theme on <html> so the CSS variable sets switch instantly.

const KEY = 'smartshare_theme'
const media = window.matchMedia('(prefers-color-scheme: dark)')

export function getThemePreference() {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'dark' || v === 'light' || v === 'system' ? v : 'light'
  } catch {
    return 'light'
  }
}

function resolve(pref) {
  return pref === 'system' ? (media.matches ? 'dark' : 'light') : pref
}

function apply(pref) {
  document.documentElement.dataset.theme = resolve(pref)
}

export function setThemePreference(pref) {
  try {
    localStorage.setItem(KEY, pref)
  } catch {
    /* storage unavailable */
  }
  apply(pref)
}

export function initTheme() {
  apply(getThemePreference())
  media.addEventListener('change', () => {
    if (getThemePreference() === 'system') apply('system')
  })
}
