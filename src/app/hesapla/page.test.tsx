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
        expect(screen.queryByText('Haritadan Parsel Doğrula')).toBeNull()

        // Varsayilan 140 m2 ile geldigi icin hero'da bos-durum butonu yok; Daire paneli acik gelir, Konum cipine gecilir
        // ve parsel secimi oradaki 'Parsel seç' butonundan acilir.
        await user.click(await screen.findByRole('button', { name: /^Konum,/ }))
        await user.click(await screen.findByRole('button', { name: 'Parsel seç' }))

        expect(screen.getByText('Haritadan Parsel Doğrula')).toBeInTheDocument()
        expect(screen.getByTestId('parcel-picker')).toBeInTheDocument()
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

        const mobil = await sayfayiAc(false)
        const mobilFiyat = heroFiyati()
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
        const { user } = await sayfayiAc(false)
        await user.click(screen.getByRole('button', { name: 'Hesap dökümü' }))
        expect(screen.queryByRole('button', { name: /fizibilite/i })).toBeNull()
    })
})

describe('/hesapla — mobil yeni girdi yığını (spec 2026-12-06)', () => {
    const heroBolgesi = () => screen.getByRole('region', { name: 'Min. daire fiyatı sonucu' })
    const cip = (ad: string) => screen.getByRole('button', { name: new RegExp(`^${ad},`) })

    it('parselsiz açılış: Daire paneli; Daire + Sınıf durağı değişince hero sonucu günceller', async () => {
        viewportKur(false)
        const user = userEvent.setup()
        render(<HesaplaPage />)

        expect(await screen.findByRole('heading', { level: 2, name: 'Daire ayarı' })).toBeInTheDocument()
        expect(screen.queryByText(/Örnek proje/i)).toBeNull()

        await user.click(cip('Daire'))
        const m2 = screen.getByLabelText('Daire brüt alanı, metrekare')
        await user.clear(m2)
        await user.type(m2, '120{Enter}')
        expect(cip('Daire')).toHaveAccessibleName('Daire, 120 m²')

        await user.click(cip('Sınıf'))
        await user.click(screen.getByRole('button', { name: /Lüks/ }))
        expect(cip('Sınıf')).toHaveAccessibleName('Sınıf, Lüks')
        expect(within(heroBolgesi()).queryByText('— ₺')).toBeNull()
        expect(within(heroBolgesi()).getByText(/Arsa payı/)).toBeInTheDocument()

        // Elle fiyat durak dışındaysa çip "Özel" olur (kaynak "elle").
        await user.click(screen.getByRole('button', { name: 'Kendi fiyatımı gir' }))
        const elle = screen.getByLabelText('Kendi birim fiyatın, lira metrekare başına')
        await user.clear(elle)
        await user.type(elle, '52000{Enter}')
        expect(cip('Sınıf')).toHaveAccessibleName('Sınıf, Özel')
    })

    it('mobil: gösterilen ₺/m² = hesaplanan (L=1); aynı fiyat luxTier dan bağımsız aynı hero sonucu verir', async () => {
        viewportKur(false)
        const user = userEvent.setup()
        render(<HesaplaPage />)
        await user.click(await screen.findByRole('button', { name: /^Daire,/ }))
        const m2 = screen.getByLabelText('Daire brüt alanı, metrekare')
        await user.clear(m2)
        await user.type(m2, '100{Enter}')
        await user.click(cip('Sınıf'))

        const elleFiyat = async (v: string) => {
            if (!screen.queryByLabelText('Kendi birim fiyatın, lira metrekare başına')) {
                await user.click(screen.getByRole('button', { name: 'Kendi fiyatımı gir' }))
            }
            const g = screen.getByLabelText('Kendi birim fiyatın, lira metrekare başına')
            await user.clear(g)
            await user.type(g, `${v}{Enter}`)
        }
        const durak = async (ad: RegExp) => {
            if (!screen.queryByRole('slider', { name: 'Brüt metrekare maliyeti' })) await user.click(screen.getByRole('button', { name: 'Sınıf fiyatlarına dön' }))
            await user.click(screen.getByRole('button', { name: ad }))
        }

        await durak(/Lüks/)            // luxTier = luks (varsayılan L=1.4)
        await elleFiyat('65000')
        const luksIken = heroBolgesi().textContent
        await durak(/Ekonomik/)        // luxTier = standart (L=1.0)
        await elleFiyat('65000')
        const ekonomikIken = heroBolgesi().textContent
        await durak(/Standart/)        // luxTier = orta (L=1.2)
        await elleFiyat('65000')
        const ortaIken = heroBolgesi().textContent

        expect(luksIken).not.toContain('— ₺')
        expect(ekonomikIken).toBe(luksIken)
        expect(ortaIken).toBe(luksIken)
    })

    it('mobil: ayar servisi boş dönse de 140 m² ve Standart fiyatla hesaplı açılır', async () => {
        viewportKur(false)
        render(<HesaplaPage />)
        await screen.findByRole('heading', { level: 2, name: 'Daire ayarı' })
        await act(async () => {})
        expect(cip('Daire')).toHaveAccessibleName('Daire, 140 m²')
        expect(cip('Sınıf')).toHaveAccessibleName('Sınıf, Standart')
        expect(within(heroBolgesi()).queryByText('— ₺')).toBeNull()
        expect(within(heroBolgesi()).queryByRole('button', { name: 'Sınıf seç' })).toBeNull()
    })

    it('mobil: açılan dökümde Kaydet girişsiz kullanıcıya giriş penceresi açar', async () => {
        viewportKur(false)
        const user = userEvent.setup()
        render(<HesaplaPage />)
        await user.click(await screen.findByRole('button', { name: 'Hesap dökümü' }))
        await user.click(screen.getByRole('button', { name: 'Kaydet' }))
        expect(await screen.findByText(/lütfen giriş yap/i)).toBeInTheDocument()
    })

    it('mobil: ayar varsayılanı (taban maliyet) yerine orta sınıf durağıyla başlar; hero elle Standart seçimiyle aynı (final review bulgu 1)', async () => {
        viewportKur(false)
        global.fetch = jest.fn((url: string) => Promise.resolve({
            ok: true,
            json: () => Promise.resolve(url === '/api/settings' ? { defaultUnitPrice: 12000 } : {}),
        })) as unknown as typeof fetch
        const user = userEvent.setup()
        render(<HesaplaPage />)

        await screen.findByRole('heading', { level: 2, name: 'Daire ayarı' })
        await act(async () => {})
        expect(cip('Sınıf')).toHaveAccessibleName('Sınıf, Standart')
        await user.click(cip('Sınıf'))
        expect(screen.getByTestId('sinif-deger')).toHaveTextContent('45.000 ₺/m²')
        expect(screen.getByRole('button', { name: /^Standart/ })).toHaveAttribute('aria-pressed', 'true')

        await user.click(cip('Daire'))
        const m2 = screen.getByLabelText('Daire brüt alanı, metrekare')
        await user.clear(m2)
        await user.type(m2, '100{Enter}')
        const otomatik = heroBolgesi().textContent
        expect(otomatik).not.toContain('— ₺')

        // Elle önce başka durak, sonra Standart: aynı sonuç (P=45.000, L=1).
        await user.click(cip('Sınıf'))
        await user.click(screen.getByRole('button', { name: /^Lüks/ }))
        expect(heroBolgesi().textContent).not.toBe(otomatik)
        await user.click(screen.getByRole('button', { name: /^Standart/ }))
        expect(heroBolgesi().textContent).toBe(otomatik)
    }, 20_000)

    it("parsel seçildikten sonra varsayılan 140 m² ile fiyat görünür; m² değişince güncellenir", async () => {
        viewportKur(false)
        global.fetch = jest.fn((url: string) => Promise.resolve({
            ok: true,
            json: () => Promise.resolve(url === '/api/settings' ? { defaultUnitPrice: 12000 } : {}),
        })) as unknown as typeof fetch
        const user = userEvent.setup()
        render(<HesaplaPage />)

        await user.click(await screen.findByRole('button', { name: /^Konum,/ }))
        await user.click(await screen.findByRole('button', { name: 'Parsel seç' }))
        await user.click(screen.getByRole('button', { name: 'Test parseli' }))
        await user.click(screen.getByRole('button', { name: 'Hesaplamaya Aktar' }))
        expect(cip('Konum')).toHaveAccessibleName('Konum, Boztepe')

        // Daire varsayilan 140 m2 oldugu icin parsel secilince hero hemen fiyat gosterir.
        expect(within(heroBolgesi()).queryByText('— ₺')).toBeNull()
        expect(heroBolgesi()).toHaveTextContent(/\d{1,3}(\.\d{3})+ ₺/)
        await user.click(cip('Daire'))

        const m2 = screen.getByLabelText('Daire brüt alanı, metrekare')
        await user.clear(m2)
        await user.type(m2, '120{Enter}')
        expect(within(heroBolgesi()).queryByText('— ₺')).toBeNull()
        expect(heroBolgesi()).toHaveTextContent(/\d{1,3}(\.\d{3})+ ₺/)
        expect(heroBolgesi()).toHaveTextContent('Arsa payı')
    })

    it('Konum panelinde piyasa fiyatı elle girilince "Elle girildi" görünür; "Fiyatı kaldır" kaldırır', async () => {
        viewportKur(false)
        const user = userEvent.setup()
        render(<HesaplaPage />)

        await user.click(await screen.findByRole('button', { name: /^Konum,/ }))
        await user.click(await screen.findByRole('button', { name: 'Piyasa fiyatı ekle' }))
        await user.type(screen.getByLabelText('Piyasa fiyatı'), '9000000')
        await user.click(screen.getByRole('button', { name: 'Uygula' }))
        expect(screen.getByText('Elle girildi')).toBeInTheDocument()
        // Panelde ve hero karsilastirma seridinde olmak uzere iki yerde.
        expect(screen.getAllByText('9.000.000 ₺')).toHaveLength(2)

        await user.click(screen.getByRole('button', { name: 'Fiyatı kaldır' }))
        expect(screen.queryByText('Elle girildi')).toBeNull()
        expect(screen.getByRole('button', { name: 'Piyasa fiyatı ekle' })).toBeInTheDocument()
    })
})
