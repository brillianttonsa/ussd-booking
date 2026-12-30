import { getSession, setSession } from './session'

const BASE_URL = import.meta.env.VITE_API_URL ?? '/api'

/** A refused or failed request. Show it with `errorText` from i18n. */
export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

/** The API sends `message` as one string, or a list for invalid fields. */
export function readMessage(body: unknown): string {
  const message = (body as { message?: unknown } | null)?.message
  return Array.isArray(message) ? message.join('. ') : String(message ?? '')
}

/** Sends one request to the backend with the seller's token. */
export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  const token = getSession()?.accessToken
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = `Bearer ${token}`
  if (options.body) headers['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(BASE_URL + path, {
      method: options.method ?? 'GET',
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'No connection')
  }

  const body: unknown = await response.json().catch(() => null)
  if (response.ok) return body as T

  // The token expired or the account was deactivated: back to the login page.
  // Skip this if the seller has already signed in again in the meantime.
  if (response.status === 401 && token && token === getSession()?.accessToken) {
    setSession(null)
  }
  throw new ApiError(response.status, readMessage(body))
}
