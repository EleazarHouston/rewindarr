import { Settings } from '@/types/settings'
import {
  isGatewayError,
  isHostDown,
  markHostDown,
  markHostUp,
} from './hostBackoff'

const PLEX_TIMEOUT_MS = 10 * 1000

// A redirect isn't followed, as the token would go with it
export default async function fetchPlex(
  settings: Settings,
  path: string,
  headers: Record<string, string>,
  signal?: AbortSignal,
): Promise<Response | null> {
  const { plexUrl, plexToken } = settings.connection

  if (!plexToken || isHostDown(plexUrl)) {
    return null
  }

  const timeout = new AbortController()
  const timer = setTimeout(() => timeout.abort(), PLEX_TIMEOUT_MS)

  try {
    const response = await fetch(`${plexUrl}${path}`, {
      headers: { ...headers, 'X-Plex-Token': plexToken },
      redirect: 'manual',
      cache: 'no-store',
      signal: signal
        ? AbortSignal.any([signal, timeout.signal])
        : timeout.signal,
    })

    if (isGatewayError(response.status)) {
      markHostDown(plexUrl)
    } else {
      markHostUp(plexUrl)
    }

    return response
  } catch (error) {
    // A visitor moving on isn't Plex being down
    if (!signal?.aborted) {
      markHostDown(plexUrl)
      console.error(`[PLEX] - Couldn't get ${path}!`, error)
    }

    return null
  } finally {
    clearTimeout(timer)
  }
}
