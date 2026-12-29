import type { StoreSummary } from './api'

export type SignInMethod = 'google' | 'email'

export interface LastStore {
  name: string
  url: string
  logo_url: string | null
}

interface LastSignIn {
  method: SignInMethod | null
  /** Added on logging out. */
  store?: LastStore
}

const KEY = 'shefly.lastSignIn'

function read(): LastSignIn | null {
  try {
    return JSON.parse(window.localStorage.getItem(KEY) || 'null') as LastSignIn | null
  } catch {
    return null
  }
}

function write(value: LastSignIn) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(value))
  } catch {
    // Only a reminder: signing in and out must work without it.
  }
}

export const rememberSignIn = (method: SignInMethod) => write({ method })

/** `fallback` is for sellers who signed in before the method was saved. */
export function rememberLogout({ name, url, logo_url }: StoreSummary, fallback: SignInMethod | null) {
  write({ method: read()?.method ?? fallback, store: { name, url, logo_url } })
}

/** Null unless the last thing done in this browser was logging out. */
export function getLastSignIn() {
  const last = read()
  return last?.store ? { method: last.method, store: last.store } : null
}
