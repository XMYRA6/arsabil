'use client'

// iOS klavye açılınca yerleşim viewport'unu küçültmez, görsel viewport'u kaydırır: sohbet
// kabuğunu görünür alana (üst ofset + yükseklik) sabitlemek için gereken ölçüm.
// Klavye kapanınca sayfa en üste alınır (kalan yerleşim farkını ViewportGap telafi eder).
import { useEffect, useRef, useState } from 'react'
import { useKeyboardInset } from '@/components/mobile/useKeyboardInset'

export function useKlavyeKutusu() {
  const keyboardInset = useKeyboardInset()
  const acik = keyboardInset > 80

  const wasOpen = useRef(false)
  useEffect(() => {
    if (acik) {
      wasOpen.current = true
      return
    }
    if (!wasOpen.current) return
    wasOpen.current = false
    const reset = () => window.scrollTo(0, 0)
    reset()
    const timers = [60, 200, 500].map((ms) => window.setTimeout(reset, ms))
    return () => timers.forEach((t) => window.clearTimeout(t))
  }, [acik])

  const [kutu, setKutu] = useState<{ top: number; height: number } | null>(null)
  useEffect(() => {
    const vv = window.visualViewport
    if (!acik || !vv) {
      setKutu(null)
      return
    }
    const update = () => setKutu({ top: vv.offsetTop, height: vv.height })
    update()
    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    return () => {
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
    }
  }, [acik])

  const stil = kutu
    ? ({ '--vv-top': `${kutu.top}px`, '--vv-h': `${kutu.height}px` } as React.CSSProperties)
    : undefined
  return { acik, stil }
}
