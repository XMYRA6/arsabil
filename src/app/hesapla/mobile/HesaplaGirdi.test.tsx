/** @jest-environment jsdom */
import { render, screen, within, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HesaplaGirdi, type HesaplaGirdiProps } from './HesaplaGirdi'
import { VARSAYILAN_LIMITLER } from './hesaplaLimitleri'
import { CalculatorEngineV2 } from '@/lib/calculator/engine_v2'
import type { ParcelPickerValue } from '@/components/listing-wizard/ParcelPicker'

const parselli: ParcelPickerValue = {
    lat: 41,
    lng: 39.7,
    status: 'verified',
    parcel: {
        il: 'Trabzon',
        ilce: 'Ortahisar',
        mahalle: 'Boztepe',
        adaNo: '1',
        parselNo: '2',
        areaSqm: 360,
        quality: 'Arsa',
        geometry: { type: 'Polygon', coordinates: [] },
    },
}

function props(patch: Partial<HesaplaGirdiProps> = {}): HesaplaGirdiProps {
    return {
        parcelContext: parselli,
        builderProfit: 1.25,
        arsaAlani: 360, onArsaAlani: jest.fn(),
        apartmentSize: 140, onApartmentSize: jest.fn(),
        globalUnitPrice: 45000,
        birimMaliyetKaynagi: { tur: 'varsayilan' },
        onBirimMaliyet: jest.fn(),
        onSinifFiyati: jest.fn(),
        luxTier: 'orta', onLuxTier: jest.fn(),
        riskLevel: 10,
        riskLevels: [
            { id: 'r0', label: 'Risksiz', value: 0, sortOrder: 0, isDefault: true },
            { id: 'r1', label: 'Düşük', value: 5, sortOrder: 1, isDefault: false },
            { id: 'r2', label: 'Orta', value: 10, sortOrder: 2, isDefault: false },
            { id: 'r3', label: 'Yüksek', value: 15, sortOrder: 3, isDefault: false },
        ],
        onRiskLevel: jest.fn(),
        riskKaynagi: { tur: 'varsayilan' },
        iksaMode: 'off', onIksaMode: jest.fn(),
        iksaPercentage: 5, onIksaPercentage: jest.fn(),
        iksaManualTL: 0, onIksaManualTL: jest.fn(),
        landShareRatio: 40, onLandShareRatio: jest.fn(),
        minDaireFiyati: 9_000_000,
        arsaPayiYuzde: 40,
        heroDurum: 'normal',
        piyasaFiyati: null,
        piyasaElleGirildi: false,
        onPiyasaFiyati: jest.fn(),
        onParselDogrulaAc: jest.fn(),
        ...patch,
    }
}

const cip = (ad: string) => screen.getByRole('button', { name: new RegExp(`^${ad},`) })
const cipDegeri = (ad: string) => cip(ad).getAttribute('aria-label')!.slice(ad.length + 2)
const panelBasliklari = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)

describe('HesaplaGirdi — açılış çipi', () => {
    it('parsel yoksa Konum paneli açık, Konum çipi seçili ve "Seç" hata tonunda', () => {
        render(<HesaplaGirdi {...props({ parcelContext: null })} />)
        expect(screen.getByRole('heading', { level: 2, name: 'Konum ayarı' })).toBeInTheDocument()
        expect(cip('Konum')).toHaveAttribute('aria-pressed', 'true')
        expect(cip('Daire')).toHaveAttribute('aria-pressed', 'false')
        expect(cipDegeri('Konum')).toBe('Seç')
        expect(within(cip('Konum')).getByText('Seç')).toHaveAttribute('data-ton', 'bos')
    })

    it('parsel varsa Daire paneli açık', () => {
        render(<HesaplaGirdi {...props()} />)
        expect(screen.getByRole('heading', { level: 2, name: 'Daire ayarı' })).toBeInTheDocument()
        expect(cip('Daire')).toHaveAttribute('aria-pressed', 'true')
    })

    it('sonradan parsel gelince aktif çip kendiliğinden değişmez', () => {
        const { rerender } = render(<HesaplaGirdi {...props({ parcelContext: null })} />)
        rerender(<HesaplaGirdi {...props()} />)
        expect(screen.getByRole('heading', { level: 2, name: 'Konum ayarı' })).toBeInTheDocument()
    })
})

describe('HesaplaGirdi — çip akışı', () => {
    it('çip sırası Daire, Sınıf, Risk, İksa, Konum', () => {
        render(<HesaplaGirdi {...props()} />)
        const grup = screen.getByRole('group', { name: 'Hesap ayarları' })
        const adlar = within(grup).getAllByRole('button').map((b) => b.getAttribute('aria-label')!.split(',')[0])
        expect(adlar).toEqual(['Daire', 'Sınıf', 'Risk', 'İksa', 'Konum'])
    })

    it.each([
        ['Sınıf', 'Sınıf ayarı'],
        ['Risk', 'Risk ayarı'],
        ['İksa', 'İksa ayarı'],
        ['Konum', 'Konum ayarı'],
        ['Daire', 'Daire ayarı'],
    ])('%s çipi tıklanınca yalnız "%s" paneli + Arsa Payı kartı görünür', async (ad, baslik) => {
        render(<HesaplaGirdi {...props()} />)
        await userEvent.click(cip(ad))
        expect(cip(ad)).toHaveAttribute('aria-pressed', 'true')
        expect(panelBasliklari()).toEqual([baslik, 'Arsa payı oranı'])
        expect(screen.getByTestId('arsa-payi-karti')).toBeInTheDocument()
    })

    it('hero, çipler, panel ve Arsa Payı kartı sırayla çizilir', async () => {
        const { container } = render(<HesaplaGirdi {...props()} />)
        const hero = screen.getByRole('region', { name: 'Min. daire fiyatı sonucu' })
        const grup = screen.getByRole('group', { name: 'Hesap ayarları' })
        const panel = screen.getByRole('heading', { level: 2, name: 'Daire ayarı' })
        const pay = screen.getByTestId('arsa-payi-karti')
        const sira = [hero, grup, panel, pay]
        for (let i = 1; i < sira.length; i++) {
            expect(sira[i - 1].compareDocumentPosition(sira[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
        }
        expect(container.firstChild).toContainElement(pay)
    })
})

describe('HesaplaGirdi — çip değerleri', () => {
    it('Daire "140 m²", Sınıf durak adı, Risk etiketi, İksa "Yok", Konum mahalle', () => {
        render(<HesaplaGirdi {...props()} />)
        expect(cipDegeri('Daire')).toBe('140 m²')
        expect(cipDegeri('Sınıf')).toBe('Standart')
        expect(cipDegeri('Risk')).toBe('Orta')
        expect(cipDegeri('İksa')).toBe('Yok')
        expect(cipDegeri('Konum')).toBe('Boztepe')
        expect(within(cip('Konum')).getByText('Boztepe')).toHaveAttribute('data-ton', 'normal')
    })

    it('daire m² yoksa "—"; iksa yüzdesel "%7", sabit "Sabit"', () => {
        const { rerender } = render(<HesaplaGirdi {...props({ apartmentSize: null, iksaMode: 'percentage', iksaPercentage: 7 })} />)
        expect(cipDegeri('Daire')).toBe('—')
        expect(cipDegeri('İksa')).toBe('%7')
        rerender(<HesaplaGirdi {...props({ iksaMode: 'manual', iksaManualTL: 500000 })} />)
        expect(cipDegeri('İksa')).toBe('Sabit')
    })

    it('elle ve durak dışı birim fiyatta Sınıf "Özel"', () => {
        render(<HesaplaGirdi {...props({ globalUnitPrice: 51000, birimMaliyetKaynagi: { tur: 'elle' } })} />)
        expect(cipDegeri('Sınıf')).toBe('Özel')
    })

    it('risk değeri durak arasıysa en yakın seviye; uzun etiket 8 karakterde kesilir', () => {
        const { rerender } = render(<HesaplaGirdi {...props({ riskLevel: 6 })} />)
        expect(cipDegeri('Risk')).toBe('Düşük')
        rerender(<HesaplaGirdi {...props({
            riskLevel: 20,
            riskLevels: [{ id: 'x', label: 'Çok yüksek risk', value: 20, sortOrder: 0, isDefault: true }],
        })} />)
        const deger = cipDegeri('Risk')
        expect(deger.length).toBeLessThanOrEqual(8)
        expect(deger).toBe('Çok yük…')
    })

    it('risk seviyesi listesi boşsa "—"', () => {
        render(<HesaplaGirdi {...props({ riskLevels: [] })} />)
        expect(cipDegeri('Risk')).toBe('—')
    })

    it('uzun mahalle adı 8 karakteri aşmaz; mahalle yoksa ilçe, o da yoksa il', () => {
        const uzun = { ...parselli, parcel: { ...parselli.parcel!, mahalle: 'Kemerkaya Merkez' } }
        const { rerender } = render(<HesaplaGirdi {...props({ parcelContext: uzun })} />)
        expect(cipDegeri('Konum').length).toBeLessThanOrEqual(8)
        expect(cipDegeri('Konum')).toBe('Kemerka…')

        rerender(<HesaplaGirdi {...props({ parcelContext: { ...parselli, parcel: { ...parselli.parcel!, mahalle: '' } } })} />)
        expect(cipDegeri('Konum')).toBe('Ortahis…')

        rerender(<HesaplaGirdi {...props({ parcelContext: { ...parselli, parcel: { ...parselli.parcel!, mahalle: '', ilce: '' } } })} />)
        expect(cipDegeri('Konum')).toBe('Trabzon')
    })

    it('parselsiz yalnız nokta seçiliyse Konum "Nokta" (hata tonu değil)', () => {
        render(<HesaplaGirdi {...props({ parcelContext: { lat: 41, lng: 39.7, status: 'idle', parcel: null } })} />)
        expect(cipDegeri('Konum')).toBe('Nokta')
        expect(within(cip('Konum')).getByText('Nokta')).toHaveAttribute('data-ton', 'normal')
    })
})

describe('HesaplaGirdi — Sınıf veri modeli', () => {
    it('durak seçmek onLuxTier + onSinifFiyati BİRLİKTE çağırır, onBirimMaliyet (elle) çağrılmaz', async () => {
        const p = props()
        render(<HesaplaGirdi {...p} />)
        await userEvent.click(cip('Sınıf'))
        await userEvent.click(screen.getByRole('button', { name: /Lüks/ }))
        expect(p.onLuxTier).toHaveBeenCalledWith('luks')
        expect(p.onSinifFiyati).toHaveBeenCalledWith(65000)
        expect(p.onBirimMaliyet).not.toHaveBeenCalled()
    })

    it('elle fiyat yalnız onBirimMaliyet çağırır; luxTier ve sınıf fiyatı dokunulmaz', async () => {
        const p = props()
        render(<HesaplaGirdi {...p} />)
        await userEvent.click(cip('Sınıf'))
        await userEvent.click(screen.getByRole('button', { name: 'Kendi fiyatımı gir' }))
        const girdi = screen.getByLabelText('Kendi birim fiyatın, lira metrekare başına')
        await userEvent.clear(girdi)
        await userEvent.type(girdi, '52000{Enter}')
        expect(p.onBirimMaliyet).toHaveBeenCalledWith(52000)
        expect(p.onLuxTier).not.toHaveBeenCalled()
        expect(p.onSinifFiyati).not.toHaveBeenCalled()
    })
})

describe('HesaplaGirdi — hero', () => {
    it('piyasa fiyatı varsa hero karşılaştırma satırı "Piyasa fiyatı" ile görünür', () => {
        render(<HesaplaGirdi {...props({ piyasaFiyati: 10_000_000 })} />)
        const hero = screen.getByRole('region', { name: 'Min. daire fiyatı sonucu' })
        expect(within(hero).getByText('Piyasa fiyatı')).toBeInTheDocument()
        expect(within(hero).getByText('10.000.000 ₺')).toBeInTheDocument()
        expect(within(hero).getByRole('status')).toHaveTextContent('%10 düşük')
    })

    it('piyasa fiyatı yoksa karşılaştırma satırı yok', () => {
        render(<HesaplaGirdi {...props({ piyasaFiyati: null })} />)
        const hero = screen.getByRole('region', { name: 'Min. daire fiyatı sonucu' })
        expect(within(hero).queryByText('Piyasa fiyatı')).toBeNull()
        expect(within(hero).queryByRole('status')).toBeNull()
    })

    it("heroDurum 'bos' iken '— ₺' ve parsel seç düğmesi onParselDogrulaAc'ı çağırır", async () => {
        const p = props({ heroDurum: 'bos', minDaireFiyati: null })
        render(<HesaplaGirdi {...p} />)
        const hero = screen.getByRole('region', { name: 'Min. daire fiyatı sonucu' })
        expect(within(hero).getByText('— ₺')).toBeInTheDocument()
        await userEvent.click(within(hero).getByRole('button', { name: 'Haritadan parsel seç' }))
        expect(p.onParselDogrulaAc).toHaveBeenCalledTimes(1)
    })

    it("heroDurum 'hata' iken Yeniden dene onYenidenDene'yi çağırır", async () => {
        const onYenidenDene = jest.fn()
        render(<HesaplaGirdi {...props({ heroDurum: 'hata', onYenidenDene })} />)
        await userEvent.click(screen.getByRole('button', { name: 'Yeniden dene' }))
        expect(onYenidenDene).toHaveBeenCalledTimes(1)
    })
})

describe('HesaplaGirdi — boş hero nedeni ve çip tonları (fix turu 1)', () => {
    const hero = () => screen.getByRole('region', { name: 'Min. daire fiyatı sonucu' })

    it("parsel yok + m² yok: 'parsel' metni ve Haritadan parsel seç", () => {
        render(<HesaplaGirdi {...props({ heroDurum: 'bos', minDaireFiyati: null, parcelContext: null, apartmentSize: null })} />)
        expect(within(hero()).getByText('Parseli seçince bölge fiyatı burada görünür.')).toBeInTheDocument()
        expect(within(hero()).getByRole('button', { name: 'Haritadan parsel seç' })).toBeInTheDocument()
    })

    it("parsel var + m² yok: 'm2' metni; 'Daire m² gir' aktif paneli Daire yapar", async () => {
        render(<HesaplaGirdi {...props({ heroDurum: 'bos', minDaireFiyati: null, apartmentSize: null })} />)
        await userEvent.click(cip('Konum'))
        expect(screen.getByRole('heading', { level: 2, name: 'Konum ayarı' })).toBeInTheDocument()
        expect(within(hero()).getByText("Sonucu görmek için daire m²'sini gir.")).toBeInTheDocument()
        expect(within(hero()).queryByRole('button', { name: 'Haritadan parsel seç' })).toBeNull()
        await userEvent.click(within(hero()).getByRole('button', { name: 'Daire m² gir' }))
        expect(screen.getByRole('heading', { level: 2, name: 'Daire ayarı' })).toBeInTheDocument()
        expect(cip('Daire')).toHaveAttribute('aria-pressed', 'true')
    })

    it("m² var + birim fiyat yok: 'maliyet' metni; 'Sınıf seç' Sınıf panelini açar", async () => {
        render(<HesaplaGirdi {...props({ heroDurum: 'bos', minDaireFiyati: null, globalUnitPrice: null })} />)
        expect(within(hero()).getByText('Sonucu görmek için birim maliyeti seç.')).toBeInTheDocument()
        await userEvent.click(within(hero()).getByRole('button', { name: 'Sınıf seç' }))
        expect(screen.getByRole('heading', { level: 2, name: 'Sınıf ayarı' })).toBeInTheDocument()
    })

    it("parsel yok ama m² var + fiyat yok: 'maliyet' (parsel sonucu kilitlemez)", () => {
        render(<HesaplaGirdi {...props({ heroDurum: 'bos', minDaireFiyati: null, parcelContext: null, globalUnitPrice: null })} />)
        expect(within(hero()).getByText('Sonucu görmek için birim maliyeti seç.')).toBeInTheDocument()
    })

    it('Daire "—" ve Sınıf "Seç" (fiyat yok) boş tonunda (hata değil); dolu değerler normal', () => {
        const { rerender } = render(<HesaplaGirdi {...props({ apartmentSize: null, globalUnitPrice: null })} />)
        expect(within(cip('Daire')).getByText('—')).toHaveAttribute('data-ton', 'bos')
        expect(within(cip('Sınıf')).getByText('Seç')).toHaveAttribute('data-ton', 'bos')
        rerender(<HesaplaGirdi {...props()} />)
        expect(within(cip('Daire')).getByText('140 m²')).toHaveAttribute('data-ton', 'normal')
        expect(within(cip('Sınıf')).getByText('Standart')).toHaveAttribute('data-ton', 'normal')
    })

    it('varsayılan fiyat (durak dışı) sınıf seçilmemiş sayılır: Sınıf "Seç" uyarı tonunda', () => {
        render(<HesaplaGirdi {...props({ globalUnitPrice: 12000, birimMaliyetKaynagi: { tur: 'varsayilan' } })} />)
        expect(within(cip('Sınıf')).getByText('Seç')).toHaveAttribute('data-ton', 'uyari')
    })
})

describe('HesaplaGirdi — panel bağlantıları', () => {
    it('Arsa Payı sürgüsü onLandShareRatio çağırır', () => {
        const p = props()
        render(<HesaplaGirdi {...p} />)
        fireEvent.keyDown(screen.getByRole('slider', { name: 'Arsa payı oranı' }), { key: 'ArrowRight' })
        expect(p.onLandShareRatio).toHaveBeenCalledWith(41)
    })

    it('Daire m² girdisi onApartmentSize çağırır', async () => {
        const p = props()
        render(<HesaplaGirdi {...p} />)
        const girdi = screen.getByLabelText('Daire brüt alanı, metrekare')
        await userEvent.clear(girdi)
        await userEvent.type(girdi, '120{Enter}')
        expect(p.onApartmentSize).toHaveBeenCalledWith(120)
    })

    it('Risk durağı onRiskLevel, İksa modu onIksaMode çağırır', async () => {
        const p = props()
        render(<HesaplaGirdi {...p} />)
        await userEvent.click(cip('Risk'))
        await userEvent.click(screen.getByRole('button', { name: /Yüksek/ }))
        expect(p.onRiskLevel).toHaveBeenCalledWith(15)
        await userEvent.click(cip('İksa'))
        await userEvent.click(screen.getByRole('button', { name: '% Yüzdesel' }))
        expect(p.onIksaMode).toHaveBeenCalledWith('percentage')
    })

    it('Konum: arsa alanı onArsaAlani, elle fiyatta "Fiyatı kaldır" onPiyasaFiyati(null)', async () => {
        const p = props({ piyasaFiyati: 8_000_000, piyasaElleGirildi: true })
        render(<HesaplaGirdi {...p} />)
        await userEvent.click(cip('Konum'))
        const alan = screen.getByLabelText('Arsa alanı, metrekare')
        await userEvent.clear(alan)
        await userEvent.type(alan, '5')
        expect(p.onArsaAlani).toHaveBeenLastCalledWith(5)
        expect(screen.getByText('Elle girildi')).toBeInTheDocument()
        await userEvent.click(screen.getByRole('button', { name: 'Fiyatı kaldır' }))
        expect(p.onPiyasaFiyati).toHaveBeenCalledWith(null)
    })

    it('Konum: "Parsel seç" onParselDogrulaAc çağırır', async () => {
        const p = props({ parcelContext: null })
        render(<HesaplaGirdi {...p} />)
        await userEvent.click(screen.getByRole('button', { name: 'Parsel seç' }))
        expect(p.onParselDogrulaAc).toHaveBeenCalledTimes(1)
    })

    it('admin sınırları limitler prop\'undan gelir (Daire sürgüsü)', () => {
        render(<HesaplaGirdi {...props({ limitler: { ...VARSAYILAN_LIMITLER, daireM2: { min: 60, max: 300 } } })} />)
        const surgu = screen.getByRole('slider', { name: 'Daire brüt alanı' })
        expect(surgu).toHaveAttribute('aria-valuemin', '60')
        expect(surgu).toHaveAttribute('aria-valuemax', '300')
    })

    it('daire sayısı modu (arsaPayiSaltOkunur): Arsa Payı kartı sürgüsüz, etkin değeri gösterir', () => {
        render(<HesaplaGirdi {...props({ arsaPayiSaltOkunur: 42 })} />)
        const kart = screen.getByTestId('arsa-payi-karti')
        expect(within(kart).queryByRole('slider')).toBeNull()
        expect(within(kart).getByTestId('arsa-payi-pil')).toHaveTextContent('%42')
    })

    it('Müteahhit kârı ayrı satır değil, hero dökümünün içinde; tıklanınca onAyarlarAc', async () => {
        const onAyarlarAc = jest.fn()
        const result = CalculatorEngineV2.calculate({
            x: 0.33, L: 1, Ad: 140, P: 45000, K: 1.25, isRiskEnabled: false, isExcavationEnabled: false,
        })
        render(<HesaplaGirdi {...props({ onAyarlarAc, result })} />)
        expect(screen.queryByRole('button', { name: /Müteahhit kârı/ })).toBeNull()
        await userEvent.click(screen.getByRole('button', { name: 'Hesap dökümü' }))
        const hero = screen.getByRole('region', { name: 'Min. daire fiyatı sonucu' })
        const dugme = within(hero).getByRole('button', { name: /Müteahhit kârı/ })
        expect(dugme).toHaveTextContent('%25')
        await userEvent.click(dugme)
        expect(onAyarlarAc).toHaveBeenCalledTimes(1)
    })
})
