'use client'

import { useEffect, useRef, useState } from 'react'
import type { Marker, Polygon } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useLeafletMap } from '@/lib/hooks/useLeafletMap'
import type { ParcelPickerValue } from './ParcelPicker'

/** Leaflet `divIcon` seçenekleri. */
export type PinSimgesi = { className: string; html: string; iconSize: [number, number]; iconAnchor: [number, number] }

const EMOJI_PIN: PinSimgesi = {
    className: '',
    html: '<div style="font-size:1.9rem;line-height:1;filter:drop-shadow(0 3px 6px rgba(0,0,0,.4));">📍</div>',
    iconSize: [30, 40],
    iconAnchor: [15, 40],
}

const TURKEY_CENTER: [number, number] = [39.0, 35.0]

/**
 * Parsel seçme haritasının davranışı: harita kurulumu, dokununca TKGM sorgusu,
 * pin, parsel sınırı ve konum bulma. Görünümü tüketici çizer.
 */
export function useParcelMap(
    value: ParcelPickerValue,
    onChange: (patch: Partial<ParcelPickerValue>) => void,
    secenek: { pin?: PinSimgesi; haritaSecenekleri?: Record<string, unknown> } = {},
) {
    const pinRef = useRef(secenek.pin ?? EMOJI_PIN)
    const containerRef = useRef<HTMLDivElement | null>(null)
    const markerRef = useRef<Marker | null>(null)
    const polygonRef = useRef<Polygon | null>(null)
    // Haritaya tiklandiginda dogrulama otomatik tetiklenir (asagida). Ust
    // uste hizli tiklamalarda ONCEKI istek iptal edilir — aksi halde gec
    // gelen bir yanit, daha sonraki bir tiklamanin sonucunu SESSIZCE
    // ezebilirdi (yaris kosulu). Yalnizca EN SON controller'a ait istegin
    // sonucu uygulanir.
    const verifyAbortRef = useRef<AbortController | null>(null)
    // Harita kurulum effect'i icinde tanimlanan, disaridan (geolocation
    // butonu, elle giris modali) cagirilabilen pin-koyma fonksiyonu. Effect
    // sadece bir kez calistigi icin `map` closure'ini burada disari tasiyoruz.
    const placePinRef = useRef<((lat: number, lng: number) => void) | null>(null)
    const [verifying, setVerifying] = useState(false)
    const [locating, setLocating] = useState(false)
    const [geoError, setGeoError] = useState<string | null>(null)

    // onChange'i ref'te tut: harita effect'i bir kez çalışsın, her render'da yeniden kurulmasın
    const onChangeRef = useRef(onChange)
    useEffect(() => { onChangeRef.current = onChange }, [onChange])

    // Koordinat alip TKGM sorgusu yapan cekirdek — hem haritaya tiklama hem
    // "Parseli Dogrula" butonu bunu cagirir (tek kaynak). `onChangeRef`/
    // `setVerifying` disinda hicbir render-degerine kapanmadigi icin, harita
    // kurulum effect'inin (bir kez calisan) click handler'i icinden dogrudan
    // cagrilabilir — placePinRef gibi ayri bir ref'e ihtiyac yok.
    const verifyAt = async (lat: number, lng: number) => {
        verifyAbortRef.current?.abort()
        const controller = new AbortController()
        verifyAbortRef.current = controller
        setVerifying(true)
        try {
            const res = await fetch(`/api/parcel/lookup?lat=${lat}&lng=${lng}`, { signal: controller.signal })
            // /hesapla auth-gated degil ama /api/parcel/lookup anonim kullaniciya
            // 401 doner. Bunu 'unavailable' (TKGM cevap vermiyor) ile karistirmak
            // kullaniciya yanlis teshis verir — asil sebep oturum acmamis olmasi.
            if (res.status === 401) {
                onChangeRef.current({ parcel: null, status: 'unauthorized' })
                return
            }
            const data = await res.json()
            if (data.status === 'verified' && data.parcel) {
                onChangeRef.current({ parcel: data.parcel, status: 'verified' })
            } else {
                onChangeRef.current({ parcel: null, status: data.status === 'not_found' ? 'not_found' : 'unavailable' })
            }
        } catch (err) {
            // Daha yeni bir tiklama bu istegi iptal ettiyse sonucu sessizce
            // yoksay — daha yeni istegin kendi sonucu zaten uygulanacak.
            if ((err as { name?: string })?.name === 'AbortError') return
            onChangeRef.current({ parcel: null, status: 'unavailable' })
        } finally {
            // Bu callback baska bir tiklama tarafindan iptal edildiyse
            // "Sorgulanıyor…" durumunu KAPATMA — o iş hâlâ yeni istekte sürüyor.
            if (verifyAbortRef.current === controller) setVerifying(false)
        }
    }

    /* Haritayı bir kez kur — ortak iskelet useLeafletMap'te (bkz. Task 1) */
    const { mapRef, mapReady } = useLeafletMap(containerRef, {
        center: value.lat != null && value.lng != null ? [value.lat, value.lng] : TURKEY_CENTER,
        zoom: value.lat != null ? 17 : 6,
        leafletMapOptions: secenek.haritaSecenekleri,
        onReady: (map, L) => {
            // TKGM'nin kendi Atlas haritasi Arazi (uydu/topografya) gorunumu
            // sunuyor; arsa sinirlarini degerlendirirken bu, sokak haritasindan
            // (OSM Mapnik) daha isliyor (kullanici bulgusu). Esri World Imagery,
            // Leaflet ile atif sarti disinda ucretsiz kullanilabilen uydu katmani.
            L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
                attribution: 'Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics',
                // Esri uydu görüntüsü çoğu kırsal alanda 18. seviyenin ötesinde karo üretmez ve
                // "Map data not yet available" yer tutucusu döner. 18'e kadar gerçek karo,
                // ötesinde (yakınlaştırdıkça 21'e kadar) son gerçek karo büyütülür.
                maxNativeZoom: 18,
                maxZoom: 21,
            }).addTo(map)

            // Leaflet'in varsayılan ikonu görsel yollarını sayfa URL'ine göre
            // çözüyor; /listings/new altında /listings/marker-icon.png isteyip
            // 404 alıyordu. MapView'daki desen izlenerek divIcon kullanılıyor.
            const placePin = (lat: number, lng: number, recenter: boolean) => {
                if (markerRef.current) map.removeLayer(markerRef.current)
                if (polygonRef.current) { map.removeLayer(polygonRef.current); polygonRef.current = null }
                const pinIcon = L.divIcon(pinRef.current)
                markerRef.current = L.marker([lat, lng], { icon: pinIcon }).addTo(map)
                if (recenter) map.setView([lat, lng], 17)
                onChangeRef.current({ lat, lng, parcel: null, status: 'idle' })
            }
            // Geolocation/elle-giris gibi haritanin disindan gelen konumlar
            // uzakta olabilir — bunlar icin recenter=true.
            placePinRef.current = (lat, lng) => placePin(lat, lng, true)

            map.on('click', (e: { latlng: { lat: number; lng: number } }) => {
                const { lat, lng } = e.latlng
                placePin(lat, lng, false)
                void verifyAt(lat, lng)
            })

            return () => {
                markerRef.current = null
                polygonRef.current = null
                placePinRef.current = null
                verifyAbortRef.current?.abort()
            }
        },
    })

    /* Disaridan gelen konum icin marker (duzenleme sayfasi, adima geri donus) */
    // Marker YALNIZCA map.on('click') icinde olusturuluyordu; kayitli bir
    // konumla mount edilen bilesen (edit sayfasi) dogru noktaya odaklaniyor
    // ama PIN GOSTERMIYORDU.
    useEffect(() => {
        const map = mapRef.current
        if (!mapReady || !map || value.lat == null || value.lng == null) return
        let cancelled = false
        void (async () => {
            const L = await import('leaflet')
            if (cancelled || !mapRef.current) return
            const pinIcon = L.divIcon(pinRef.current)
            if (markerRef.current) map.removeLayer(markerRef.current)
            markerRef.current = L.marker([value.lat!, value.lng!], { icon: pinIcon }).addTo(map)
        })()
        return () => { cancelled = true }
    }, [mapReady, value.lat, value.lng])

    /* Doğrulanan parselin sınırını çiz */
    useEffect(() => {
        const map = mapRef.current
        if (!mapReady || !map || !value.parcel) return
        let cancelled = false
        let resizeObserver: ResizeObserver | undefined
        void (async () => {
            const L = await import('leaflet')
            if (cancelled || !mapRef.current) return
            if (polygonRef.current) map.removeLayer(polygonRef.current)
            // GeoJSON [lng, lat] → Leaflet [lat, lng]
            // Bos/bozuk halka: coordinates[0] yoksa .map() burada patlar ve
            // hata void'lenmis async IIFE icinde sessizce yutulurdu.
            const rawRing = value.parcel!.geometry.coordinates?.[0]
            if (!Array.isArray(rawRing) || rawRing.length < 3) return
            const ring = rawRing.map(([lng, lat]) => [lat, lng] as [number, number])
            // TKGM dogrulanan parsel sinirini kirmizi ile gosteriyor — gorsel
            // dilimizi TKGM'ninkiyle tutarli tutmak icin ayni renk (kullanici
            // bulgusu: onceki yesil #10b981 TKGM'nin gosterdigiyle tutarsizdi).
            polygonRef.current = L.polygon(ring, { color: '#ef4444', weight: 2, fillOpacity: 0.12 }).addTo(map)
            // Sheet/modal yerleşimi doğrulamayla birlikte değişir (sonuç ve risk kartları eklenir,
            // harita kutusu yeniden boyutlanır). Boyut güncellenmeden sınıra sığdırmak sınırın
            // kırpılmış görünmesine yol açıyordu; önce ölçüyü yenile, sonra sığdır.
            const poly = polygonRef.current
            const sigdir = () => {
                if (cancelled || !mapRef.current) return
                map.invalidateSize()
                map.fitBounds(poly.getBounds(), { padding: [24, 24] })
            }
            requestAnimationFrame(sigdir)
            // Doğrulamadan sonra altta sonuç/risk kartları belirdikçe harita kutusu küçülür;
            // her boyut değişiminde sınırı yeniden sığdır ki kırmızı çizgi kırpılmasın.
            if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
                resizeObserver = new ResizeObserver(sigdir)
                resizeObserver.observe(containerRef.current)
            }
        })()
        return () => { cancelled = true; resizeObserver?.disconnect() }
    }, [mapReady, value.parcel])

    const handleUseMyLocation = () => {
        if (typeof navigator === 'undefined' || !navigator.geolocation) {
            setGeoError('Tarayıcın konum tespitini desteklemiyor. Haritadan elle işaretleyebilirsin.')
            return
        }
        setGeoError(null)
        setLocating(true)
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setLocating(false)
                placePinRef.current?.(pos.coords.latitude, pos.coords.longitude)
            },
            () => {
                setLocating(false)
                setGeoError('Konum izni alınamadı. Haritadan elle işaretleyebilirsin.')
            },
            { enableHighAccuracy: true, timeout: 10000 },
        )
    }

    // Artik haritaya tiklamak zaten otomatik dogrular (bkz. `verifyAt` +
    // map.on('click', ...)) — bu buton, dogrulanmis bir noktayi (ornegin
    // TKGM verisi o an degismisse) elle YENIDEN sorgulamak icin kalir.
    const handleVerify = () => {
        if (value.lat == null || value.lng == null) return
        void verifyAt(value.lat, value.lng)
    }

    return {
        containerRef,
        verifying,
        locating,
        geoError,
        locate: handleUseMyLocation,
        verify: handleVerify,
        placePin: (lat: number, lng: number) => placePinRef.current?.(lat, lng),
    }
}
