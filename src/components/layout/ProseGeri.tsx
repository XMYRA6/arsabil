'use client'

import { useRouter } from 'next/navigation'

/** Telefonda metin sayfalarının yuvarlak geri düğmesi (masaüstünde gizli). */
export function ProseGeri({ className }: { className: string }) {
  const router = useRouter()
  return (
    <button type="button" className={className} aria-label="Geri" onClick={() => (window.history.length > 1 ? router.back() : router.push('/'))}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M15 5l-7 7 7 7" />
      </svg>
    </button>
  )
}
