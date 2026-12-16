'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import type { DegerCardDTO } from '@/lib/deger/card'

const ERR: Record<number, string> = {
  404: 'Parsel bulunamadı. Farklı bir nokta veya ada/parsel dene.',
  503: 'TKGM servisi şu an yanıt vermiyor. Biraz sonra tekrar dene.',
  429: 'Çok fazla sorgu yaptın. Lütfen biraz bekle.',
}

/**
 * Arsa değeri kartının istek mantığı (masaüstü ve telefon ortak): kartı getirir,
 * adresi `/deger?…` ile günceller ve paylaşılan bağlantıyı ilk açılışta bir kez çözer.
 */
export function useDegerKarti() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [card, setCard] = useState<DegerCardDTO | null>(null)
  const [parcelQuery, setParcelQuery] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const didInitFetch = useRef(false)

  const fetchCardQs = useCallback(
    async (qs: string) => {
      setError(null)
      setPending(true)
      try {
        const res = await fetch(`/api/deger/kart?${qs}`)
        if (!res.ok) {
          setCard(null)
          setError(ERR[res.status] ?? 'Beklenmeyen bir hata oluştu.')
          return
        }
        const json = (await res.json()) as DegerCardDTO
        setCard(json)
        setParcelQuery(qs)
        router.replace(`/deger?${qs}`)
      } catch {
        setCard(null)
        setError('Bağlantı hatası, tekrar dene.')
      } finally {
        setPending(false)
      }
    },
    [router],
  )

  const fetchCard = useCallback(
    (lat: number, lng: number) => fetchCardQs(`lat=${lat}&lng=${lng}`),
    [fetchCardQs],
  )

  const temizle = useCallback(() => {
    setCard(null)
    setError(null)
    setParcelQuery('')
    router.replace('/deger')
  }, [router])

  // Paylaşılan URL ile ilk yükleme
  useEffect(() => {
    if (didInitFetch.current) return
    didInitFetch.current = true
    const mahalleId = searchParams.get('mahalleId')
    const ada = searchParams.get('ada')
    const parsel = searchParams.get('parsel')
    if (mahalleId && ada && parsel && /^\d+$/.test(mahalleId)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- paylaşılan/deep-link URL'den ilk kart getirme (bir kez); setState promise içinde
      void fetchCardQs(
        `mahalleId=${mahalleId}&ada=${encodeURIComponent(ada)}&parsel=${encodeURIComponent(parsel)}`,
      )
      return
    }
    const lat = Number(searchParams.get('lat'))
    const lng = Number(searchParams.get('lng'))
    if (Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- paylaşılan URL'den ilk kart getirme (bir kez); setState promise içinde
      void fetchCard(lat, lng)
    }
  }, [searchParams, fetchCard, fetchCardQs])

  return { card, parcelQuery, error, pending, fetchCard, fetchCardQs, temizle, hataVer: setError }
}
