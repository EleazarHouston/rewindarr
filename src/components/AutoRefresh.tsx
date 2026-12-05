'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

const REFRESH_INTERVAL = 10 * 1000

let timer: number | undefined
let subscribers = 0

// Fetches the page's server data again every few seconds while it's open,
// skipping while the tab is hidden
export default function AutoRefresh() {
  const router = useRouter()

  useEffect(() => {
    // Several tiles can be waiting for history on the same page.
    subscribers++
    timer ??= window.setInterval(() => {
      if (!document.hidden) {
        router.refresh()
      }
    }, REFRESH_INTERVAL)

    return () => {
      subscribers--

      if (subscribers === 0) {
        window.clearInterval(timer)
        timer = undefined
      }
    }
  }, [router])

  return null
}
