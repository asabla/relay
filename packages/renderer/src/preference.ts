import type { Theme } from "./themes.js"

const storageKey = "relay.theme"

function isTheme(value: unknown): value is Theme {
  return value === "manual" || value === "mission-control"
}

/** Read a remembered theme. Storage can be blocked for file URLs or private windows. */
export function storedTheme(win: Window | null): Theme | undefined {
  try {
    const value = win?.localStorage.getItem(storageKey)
    return isTheme(value) ? value : undefined
  } catch {
    return undefined
  }
}

export function storeTheme(win: Window | null, theme: Theme) {
  try {
    win?.localStorage.setItem(storageKey, theme)
  } catch {
    // The choice still applies to the open page when storage is unavailable.
  }
}

/** Mission Control is the dark theme. Manual is the light theme. */
export function systemTheme(win: Window | null): Theme {
  const light = win?.matchMedia?.("(prefers-color-scheme: light)")?.matches
  return light ? "manual" : "mission-control"
}
