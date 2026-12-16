'use client'

import { useEffect } from 'react'

export default function Error({
  error,
  retry,
}: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4">
      <p>Something went wrong.</p>
      <button className="underline underline-offset-4" onClick={retry}>
        Try again
      </button>
    </div>
  )
}
