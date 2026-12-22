/** @jest-environment jsdom */
import React from 'react'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import HesaplaPage from './page'

// `page.tsx`i render eden ILK davranis testi. Onceki whole-branch review'in
// I5 bulgusu tam da buydu: iki gercek kusur (I1/I2) yalnizca bu seviyede
// gorulebilecekken, birim testler onlari gormeden yesil kaliyordu.
//
// Bu dosyanin ozel gorevi PLATFORM DALLARI: `page.tsx` mobilde erken donup
// masaustu agacini tamamen atliyor. Bir overlay yalnizca masaustu dalina
// konursa mobilde SESSIZCE olur — buton state'i set eder, hicbir sey render
// edilmez. `AuthModal` bu tuzagi bir kez yasadi ve kod icinde uyari yorumu
// birakildi; `ParcelModal` ayni tuzaga yeniden dustu.

jest.mock('next-auth/react', () => ({
    useSession: () => ({ data: null, status: 'unauthenticated' }),
}))

// `AuthModal` app router'i istiyor; jsdom'da mount edilmis bir router yok.
jest.mock('next/navigation', () => ({
    useRouter: () => ({ push: jest.fn(), replace: jest.fn(), refresh: jest.fn() }),
}))

// `ScenarioCompare` modul seviyesinde `jspdf` cekiyor, o da jsdom'da olmayan
// `TextEncoder`i istiyor. Bu testin konusu degil; masaustu dalinda yer tutuyor.
jest.mock('@/components/ScenarioCompare', () => ({
    ScenarioCompare: () => <div data-testid="scenario-compare" />,
}))

// chart.js jsdom'da canvas bulamayip `getContext` uzerinden cokuyor.
// Grafikler bu testin konusu degil. `PriceEvaluationChart` chart.js
// KULLANMIYOR (duz div/buton) — MOCK'LANMIYOR, ciddi C6/piyasa fiyati
// testleri gercek bilesenle etkilesiyor.
jest.mock('@/components/charts/CostBreakdownChart', () => ({ CostBreakdownChart: () => <div /> }))
jest.mock('@/components/charts/SensitivityChart', () => ({ SensitivityChart: () => <div /> }))
jest.mock('@/components/charts/BreakEvenChart', () => ({ BreakEvenChart: () => <div /> }))
jest.mock('@/components/FinancialDashboard', () => ({ FinancialDashboard: () => <div /> }))

// Mobil parsel ekraninin haritasi (Leaflet jsdom'da kurulamaz): hook yerine,
// testin disaridan sonuc bildirebildigi bir sahte.
let mobilHaritaBildir: (patch: object) => void = () => {}
jest.mock('@/components/listing-wizard/useParcelMap', () => ({
    useParcelMap: (_value: unknown, onChange: (patch: object) => void) => {
        mobilHaritaBildir = onChange
        return { containerRef: { current: null }, verifying: false, locating: false, geoError: null, locate: () => {}, verify: () => {}, placePin: () => {} }
    },
}))

jest.mock('@/components/listing-wizard/ParcelPicker', () => {
    // Test kancasi: "Test parseli" dugmesi ParcelVerificationSheet'e dogrulanmis bir
    // parsel bildirir (gercek harita yerine), boylece "Hesaplamaya Aktar" etkinlesir.
    const MockParcelPicker = React.forwardRef((props: { onChange?: (patch: object) => void }, _ref: unknown) => (
        <div data-testid="parcel-picker">
            <button
                type="button"
                onClick={() => props.onChange?.({
                    lat: 41, lng: 39.7, status: 'verified',
                    parcel: {
                        il: 'Trabzon', ilce: 'Ortahisar', mahalle: 'Boztepe', adaNo: '1', parselNo: '2',
                        areaSqm: 360, quality: 'Arsa', geometry: { type: 'Polygon', coordinates: [] },
                    },
                })}
            >
                Test parseli
            </button>
        </div>
    ))
    MockParcelPicker.displayName = 'MockParcelPicker'
    return {
        // Leaflet jsdom'da mount edilemez; burada haritanin kendisi degil
        // ParcelVerificationSheet'in VARLIGI test ediliyor. forwardRef ile
        // sarmalanmis: ParcelVerificationSheet artik ParcelPicker'a ref geciyor.
        ParcelPicker: MockParcelPicker,
    }
})

/** `matchMedia`yi verilen platforma gore sabitler. */
function viewportKur(masaustu: boolean) {
    Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: (query: string) => ({
            // Sayfa `not all and (max-width: 768px)` sorguluyor: masaustunde true.
            matches: query.includes('max-width: 768px') ? masaustu : false,
            media: query,
            onchange: null,
            addEventListener: jest.fn(),
            removeEventListener: jest.fn(),
            addListener: jest.fn(),
            removeListener: jest.fn(),
            dispatchEvent: jest.fn(),
        }),
    })
}

beforeEach(() => {
    window.scrollTo = jest.fn()
    global.fetch = jest.fn(() =>
        Promise.resolve({ ok: true, json: () => Promise.resolve({}) }),
    ) as unknown as typeof fetch
})

afterEach(() => {
    jest.clearAllMocks()
})

describe('/hesapla — parsel modali her iki platformda da mount edilir', () => {
    it('MOBILDE "Haritadan parsel sec" modali acar', async () => {
        viewportKur(false)
        const user = userEvent.setup()
        render(<HesaplaPage />)

        // Kapali halde modal DOM'da olmamali (regresyon testinin kirilabilir
        // olmasi icin sart: modal hep acik olsaydi test hicbir sey kanitlamaz).
        expect(screen.queryByRole('dialog', { name: 'Parsel seç' })).toBeNull()

        await user.click(await screen.findByRole('button', { name: /Risk, iksa, konum/ }))
        await user.click(screen.getByRole('button', { name: /Konum/ }))
        await user.click(screen.getByRole('button', { name: 'Haritadan parsel seç' }))

        expect(await screen.findByRole('dialog', { name: 'Parsel seç' })).toBeInTheDocument()
        expect(screen.getByText('Arsanıza dokunun')).toBeInTheDocument()
        expect(screen.queryByText('Haritadan Parsel Doğrula')).toBeNull()
    })

    it('MASAUSTUNDE "Haritadan parsel sec" modali acar', async () => {
        viewportKur(true)
        const user = userEvent.setup()
        render(<HesaplaPage />)

        expect(screen.queryByText('Haritadan Parsel Doğrula')).toBeNull()

        await user.click(await screen.findByRole('button', { name: /^Konum,/ }))
        await user.click(await screen.findByRole('button', { name: 'Parsel seç' }))

        expect(screen.getByText('Haritadan Parsel Doğrula')).toBeInTheDocument()
        expect(screen.getByTestId('parcel-picker')).toBeInTheDocument()
    })
})

const heroMetni = () => screen.getByRole('region', { name: 'Min. daire fiyatı sonucu' })
const cipi = (ad: string) => screen.getByRole('button', { name: new RegExp(`^${ad},`) })
const heroFiyati = () => heroMetni().querySelector('b')?.textContent

const appleFiyat = () => screen.getByTestId('apple-fiyat').textContent

async function mobilAc() {
    viewportKur(false)
    const user = userEvent.setup()
    const gorunum = render(<HesaplaPage />)
    await screen.findByTestId('apple-fiyat')
    await act(async () => {})
    return { user, ...gorunum }
}

/** Açılış: ayar istekleri ve başlangıç durağı efekti otursun. */
async function sayfayiAc(masaustu: boolean) {
    viewportKur(masaustu)
    const user = userEvent.setup()
    const gorunum = render(<HesaplaPage />)
    await screen.findByRole('heading', { level: 2, name: 'Daire ayarı' })
    await act(async () => {})
    return { user, ...gorunum }
}

describe('/hesapla — masaüstü, mobil ile aynı mantık (2026-12-12)', () => {
    it('140 m² ve Standart sınıfla hesaplı açılır; hesap dökümü açık gelir', async () => {
        await sayfayiAc(true)
        expect(cipi('Daire')).toHaveAccessibleName('Daire, 140 m²')
        expect(cipi('Sınıf')).toHaveAccessibleName('Sınıf, Standart')
        expect(within(heroMetni()).queryByText('— ₺')).toBeNull()
        expect(screen.getByRole('button', { name: 'Hesap dökümü' })).toHaveAttribute('aria-expanded', 'true')
        expect(screen.getByRole('button', { name: /Müteahhit kârı/ })).toBeInTheDocument()
    })

    it('aynı girdiler masaüstünde ve mobilde aynı fiyatı verir (ayar katsayıları sonucu değiştirmez)', async () => {
        global.fetch = jest.fn((url: string) => Promise.resolve({
            ok: true,
            json: () => Promise.resolve(url === '/api/settings'
                ? { qualityStandard: 1.1, qualityMedium: 1.25, qualityLux: 1.6, defaultUnitPrice: 12000 }
                : {}),
        })) as unknown as typeof fetch

        const mobil = await mobilAc()
        const mobilFiyat = appleFiyat()
        mobil.unmount()

        await sayfayiAc(true)
        expect(mobilFiyat).toMatch(/\d{1,3}(\.\d{3})+ ₺/)
        expect(heroFiyati()).toBe(mobilFiyat)
    })

    it('arsa payı sürgüsü %1–%99', async () => {
        await sayfayiAc(true)
        const surgu = screen.getByRole('slider', { name: /Arsa payı/ })
        expect(surgu).toHaveAttribute('aria-valuemin', '1')
        expect(surgu).toHaveAttribute('aria-valuemax', '99')
    })

    it('senaryo, stüdyo, emsal, daire sayısı ve eski masaüstü düğmeleri ekranda yok', async () => {
        await sayfayiAc(true)
        for (const ad of [/Kütüphane/, /Gelişmiş ayarlar/, /Daha fazla/, /Özet rapor oluştur/, /Hızlı karşılaştırma/]) {
            expect(screen.queryByRole('button', { name: ad })).toBeNull()
        }
        expect(screen.queryByText('Senaryolar, kütle ve program')).toBeNull()
        expect(screen.queryByRole('group', { name: 'Arsa maliyeti modeli' })).toBeNull()
        expect(screen.queryByRole('switch', { name: /Toplam daire sayısı/ })).toBeNull()
        expect(screen.queryByRole('region', { name: 'Proje girdileri' })).toBeNull()
    })

    it('açık gelen dökümde Kaydet girişsiz kullanıcıya giriş penceresi açar', async () => {
        const { user } = await sayfayiAc(true)
        await user.click(screen.getByRole('button', { name: 'Kaydet' }))
        expect(await screen.findByText(/lütfen giriş yap/i)).toBeInTheDocument()
    })

    it('"Kâr ve getiri analizi" grafik ve finans bölümünü açıp kapatır', async () => {
        const { user } = await sayfayiAc(true)
        expect(screen.queryByRole('region', { name: 'Hesap özeti' })).toBeNull()
        const dugme = screen.getByRole('button', { name: /Kâr ve getiri analizi/ })
        await user.click(dugme)
        expect(screen.getByRole('region', { name: 'Hesap özeti' })).toBeInTheDocument()
        expect(screen.getByRole('region', { name: 'Hassasiyet ve kırılma noktası' })).toBeInTheDocument()
        await user.click(dugme)
        expect(screen.queryByRole('region', { name: 'Hesap özeti' })).toBeNull()
    })

    async function piyasaFiyatiGir(user: ReturnType<typeof userEvent.setup>, deger: string) {
        await user.click(cipi('Konum'))
        await user.click(await screen.findByRole('button', { name: 'Piyasa fiyatı ekle' }))
        await user.type(screen.getByLabelText('Piyasa fiyatı'), deger)
        await user.click(screen.getByRole('button', { name: 'Uygula' }))
    }

    it.each([
        ['yüksek fiyatta yüzde', '900000000', /^%\d/],
        ['çok düşük fiyatta uyarı', '1000', /^Mümkün değil$/],
    ])('analizde maks. sürdürülebilir arsa payı: %s', async (_ad, piyasa, beklenen) => {
        const { user } = await sayfayiAc(true)
        await piyasaFiyatiGir(user, piyasa)
        await user.click(screen.getByRole('button', { name: /Kâr ve getiri analizi/ }))
        await user.click(screen.getByRole('tab', { name: 'Analiz' }))
        const satir = screen.getByText('Maks. sürdürülebilir arsa payı').parentElement as HTMLElement
        expect(within(satir).getByText(beklenen)).toBeInTheDocument()
    })

    it('"Ön fizibilite raporu (PDF)" sunucu doğrulamasından geçen bir istek POST eder', async () => {
        const yakalanan: { govde?: string } = {}
        global.fetch = jest.fn((url: string, init?: RequestInit) => {
            if (url === '/api/onfizibilite-raporu') {
                yakalanan.govde = init?.body as string
                return Promise.resolve({ ok: false, status: 429, json: () => Promise.resolve({ error: 'x' }) })
            }
            return Promise.resolve({ ok: true, json: () => Promise.resolve({}) })
        }) as unknown as typeof fetch
        const { istekDogrula } = await import('@/app/api/onfizibilite-raporu/istekDogrula')

        const { user } = await sayfayiAc(true)
        await piyasaFiyatiGir(user, '10000000')
        await user.click(screen.getByRole('button', { name: 'Ön fizibilite raporu (PDF)' }))

        const govde = JSON.parse(yakalanan.govde as string)
        expect(istekDogrula(govde)).toEqual(expect.objectContaining({ ok: true }))
        expect(govde.girdi.L).toBe(1)
        expect(govde.girdi.Pmarket).toBe(10000000)
        expect(govde.kalite).toEqual({ tier: 'orta', fiyatlar: { standart: 30000, orta: 45000, luks: 65000 } })
        // İstek bitince düğme yeniden etkin.
        expect(screen.getByRole('button', { name: 'Ön fizibilite raporu (PDF)' })).toBeEnabled()
    })

    it('mobilde PDF düğmesi yok', async () => {
        const { user } = await mobilAc()
        await user.click(screen.getByRole('button', { name: /^Fiyat dökümü/  }))
        expect(screen.queryByRole('button', { name: /fizibilite/i })).toBeNull()
    })
})

describe('/hesapla — mobil Apple ekranı (spec 2026-12-13)', () => {
    const ac = async (user: ReturnType<typeof userEvent.setup>, ad: RegExp) => user.click(screen.getByRole('button', { name: ad }))
    const insaat = (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getByRole('button', { name: /^İnşaat \d/ }))
    const bas = (user: ReturnType<typeof userEvent.setup>, ad: string) => user.click(screen.getByRole('button', { name: ad }))

    it('ayar servisi boş dönse de 140 m², Standart, %33, %30 ile 12.223.881 ₺ açılır', async () => {
        const { user } = await mobilAc()
        expect(appleFiyat()).toBe('12.223.881 ₺')
        await insaat(user)
        expect(screen.getByRole('button', { name: /İnşaat sınıfı.*Standart/ })).toBeInTheDocument()
    })

    it('taban maliyet ayarı yerine orta sınıf durağıyla başlar', async () => {
        global.fetch = jest.fn((url: string) => Promise.resolve({
            ok: true,
            json: () => Promise.resolve(url === '/api/settings' ? { defaultUnitPrice: 12000 } : {}),
        })) as unknown as typeof fetch
        await mobilAc()
        expect(appleFiyat()).toBe('12.223.881 ₺')
    })

    it('✕ arsa payını ve fiyatı eski haline döndürür; ✓ tutar', async () => {
        const { user } = await mobilAc()
        await ac(user, /Arsa payı.*%33/)
        await bas(user, '4')
        await bas(user, '0')
        expect(appleFiyat()).toBe('13.650.000 ₺')
        expect(screen.getByText(/\+1\.426\.119 ₺ · 97\.500 ₺\/m²/)).toBeInTheDocument()
        await bas(user, 'Vazgeç')
        expect(appleFiyat()).toBe('12.223.881 ₺')
        expect(screen.queryByText(/\+1\.426\.119/)).toBeNull()

        await ac(user, /Arsa payı.*%33/)
        await bas(user, '4')
        await bas(user, '0')
        await bas(user, 'Uygula')
        expect(appleFiyat()).toBe('13.650.000 ₺')
        expect(screen.queryByText(/\+1\.426\.119/)).toBeNull()
    })

    it('✕ sonrası sınıf kaynağı sınıf olarak kalır', async () => {
        const { user } = await mobilAc()
        await insaat(user)
        await ac(user, /İnşaat sınıfı/)
        await ac(user, /elle yaz/)
        const g = screen.getByRole('textbox', { name: 'Birim fiyat' })
        await user.clear(g)
        await user.type(g, '52000{Enter}')
        expect(screen.getByRole('button', { name: /İnşaat sınıfı.*Özel/ })).toBeInTheDocument()
        await bas(user, 'Vazgeç')
        await insaat(user)
        expect(screen.getByRole('button', { name: /İnşaat sınıfı.*Standart/ })).toBeInTheDocument()
        expect(appleFiyat()).toBe('12.223.881 ₺')
    })

    it('sayfa açılınca en üste kaydırır', async () => {
        const kaydir = jest.fn()
        window.scrollTo = kaydir as unknown as typeof window.scrollTo
        const { user } = await mobilAc()
        await insaat(user)
        await ac(user, /^Daire alanı \d+ metrekare/)
        expect(kaydir).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }))
    })

    it('risk kapanınca Diğer ayarlar açık kalır; ✕ yalnız riski geri alır', async () => {
        const { user } = await mobilAc()
        await ac(user, /Risk, iksa, konum/)
        await ac(user, /^Risk payı/)
        await ac(user, /%5(?!\d)/)
        expect(appleFiyat()).toBe('12.835.075 ₺')
        await bas(user, 'Geri')
        expect(screen.getByRole('dialog', { name: 'Diğer ayarlar' })).toBeInTheDocument()
        expect(appleFiyat()).toBe('12.223.881 ₺')
    })

    it('dökümde Kaydet girişsiz kullanıcıya giriş penceresi açar', async () => {
        const { user } = await mobilAc()
        await ac(user, /^Fiyat dökümü/)
        await bas(user, 'Raporu kaydet')
        expect(await screen.findByText(/lütfen giriş yap/i)).toBeInTheDocument()
    })

    it('parsel seçilince fiyat görünmeye devam eder, konum adı yazar', async () => {
        const { user } = await mobilAc()
        await ac(user, /Risk, iksa, konum/)
        await ac(user, /^Konum/)
        await bas(user, 'Haritadan parsel seç')
        await act(async () => mobilHaritaBildir({
            lat: 41, lng: 39.7, status: 'verified',
            parcel: {
                il: 'Trabzon', ilce: 'Ortahisar', mahalle: 'Boztepe', adaNo: '1', parselNo: '2',
                areaSqm: 360, quality: 'Arsa', geometry: { type: 'Polygon', coordinates: [] },
            },
        }))
        await bas(user, 'Hesaplamaya aktar')
        expect(appleFiyat()).toMatch(/\d{1,3}(\.\d{3})+ ₺/)
        await ac(user, /Risk, iksa, konum/)
        expect(screen.getByRole('button', { name: /Konum.*Boztepe/ })).toBeInTheDocument()
    })

    it('karşılaştırma satırı çubuğu aşağı itince alt sayfa da aşağıdan başlar', async () => {
        // jsdom yerleşim yapmaz: karşılaştırma satırı varken kartın altı 17px aşağıda.
        const olc = jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
            () => ({ bottom: document.body.textContent?.includes('Piyasadan') ? 276 : 259 }) as DOMRect,
        )
        const { user } = await mobilAc()
        await ac(user, /Risk, iksa, konum/)
        await ac(user, /^Konum/)
        const yaprak = () => screen.getByRole('dialog').getAttribute('style')
        expect(yaprak()).toContain('100dvh - 267px')
        await user.type(screen.getByRole('textbox', { name: 'Piyasa fiyatı (isteğe bağlı)' }), '9000000{Enter}')
        expect(yaprak()).toContain('100dvh - 284px')
        olc.mockRestore()
    })

    it('piyasa fiyatı girilir ve kaldırılır', async () => {
        const { user } = await mobilAc()
        await ac(user, /Risk, iksa, konum/)
        await ac(user, /^Konum/)
        await user.type(screen.getByRole('textbox', { name: 'Piyasa fiyatı (isteğe bağlı)' }), '9000000{Enter}')
        expect(screen.getByText(/Piyasadan %36 yüksek/)).toBeInTheDocument()
        await bas(user, 'Fiyatı kaldır')
        expect(screen.queryByText(/Piyasadan/)).toBeNull()
    })
})
