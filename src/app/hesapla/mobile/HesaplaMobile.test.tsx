/** @jest-environment jsdom */
import type { ReactElement } from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { HesaplaMobile, type HesaplaMobileProps } from './HesaplaMobile'
import type { AnalizSekmesiProps } from './AnalizSekmesi'
import type { Scenario } from '@/components/ScenarioCompare'
import { createDefaultScenarioDraft } from '@/lib/studio/scenarioDraft'
import { CalculatorEngineV2 } from '@/lib/calculator/engine_v2'

// AnalizSekmesi grafik bilesenlerini (canvas gerektirir) tasir; bu dosyanin
// SOZLESMESI "tek kapi" (spec K4/K5), grafiklerin kendi cizimi degil —
// AnalizSekmesi'nin kendi testleri Analiz.test.tsx'te. Mock bir jest.fn'e
// sarilir ki tek bir testte (asagida) gercek bilesene gecici olarak
// gecilebilsin — Task 6'nin HesaplaMobile'da biraktigi yinelenen "Kapat"
// satirinin geri donmedigini stub'un kendisi YUTMADAN dogrulamak icin.
const mockAnalizSekmesi = jest.fn<ReactElement, [AnalizSekmesiProps]>(() => <div data-testid="analiz-sekmesi" />)
jest.mock('./AnalizSekmesi', () => ({
    AnalizSekmesi: (props: AnalizSekmesiProps) => mockAnalizSekmesi(props),
}))

jest.mock('jspdf', () => {
    return jest.fn().mockImplementation(() => ({
        setFontSize: jest.fn(),
        text: jest.fn(),
        save: jest.fn(),
    }))
})
jest.mock('jspdf-autotable', () => jest.fn())

const BASE_INPUT = {
    x: 0.33, L: 1.2, Ad: 140, P: 12000, K: 1.3,
    isRiskEnabled: false, R: 1,
    isExcavationEnabled: false, excavationMode: 'percentage' as const,
    Z: 0, MzOriginal: 0,
}

const SCENARIO_1: Scenario = { id: 'sc1', name: 'Senaryo 1', luxLevel: 1.2, apartmentSize: 140, landShareRatio: 0.33, totalApartments: 20, riskLevel: 1.1, builderProfit: 1.3, fdTotal: 8964000, fdPerM2: 64028, mi: 3000000, ma: 2000000, totalCost: 5000000 }
const SCENARIO_2: Scenario = { ...SCENARIO_1, id: 'sc2', name: 'Senaryo 2', fdTotal: 9500000 }
const SCENARIO_3: Scenario = { ...SCENARIO_1, id: 'sc3', name: 'Senaryo 3', fdTotal: 8000000 }

const STUDIO_SCENARIO_DRAFT = createDefaultScenarioDraft({
    id: 'studio-sc-1',
    name: 'Ana Senaryo',
    baseSnapshotRef: { parcelAreaM2: 1000, grossConstructionAreaM2: 2000 },
})

function props(patch: Partial<HesaplaMobileProps> = {}): HesaplaMobileProps {
    return {
        result: null,
        yapiKutlesi: { katSayisi: 7, daireSayisi: 18, parselDogrulandi: true },
        onSonucDetayiAc: jest.fn(),
        onTeklifAc: jest.fn(),
        girdi: {
            parcelContext: null,
            builderProfit: 1.25,
            arsaAlani: 500, onArsaAlani: jest.fn(),
            apartmentSize: 140, onApartmentSize: jest.fn(),
            globalUnitPrice: 45000, birimMaliyetKaynagi: { tur: 'varsayilan' as const },
            onBirimMaliyet: jest.fn(), onSinifFiyati: jest.fn(),
            luxTier: 'orta' as const, onLuxTier: jest.fn(),
            riskLevel: 10,
            riskLevels: [
                { id: 'r0', label: 'Yok', value: 0, sortOrder: 0, isDefault: true },
                { id: 'r1', label: 'Düşük', value: 5, sortOrder: 1, isDefault: false },
                { id: 'r2', label: 'Orta', value: 10, sortOrder: 2, isDefault: false },
                { id: 'r3', label: 'Yüksek', value: 15, sortOrder: 3, isDefault: false },
            ],
            onRiskLevel: jest.fn(),
            riskKaynagi: { tur: 'varsayilan' as const },
            iksaMode: 'off' as const, onIksaMode: jest.fn(),
            iksaPercentage: 5, onIksaPercentage: jest.fn(),
            iksaManualTL: 0, onIksaManualTL: jest.fn(),
            landShareRatio: 33, onLandShareRatio: jest.fn(),
            minDaireFiyati: 8964000,
            arsaPayiYuzde: 33,
            heroDurum: 'normal' as const,
            piyasaFiyati: null,
            piyasaElleGirildi: false,
            onPiyasaFiyati: jest.fn(),
        },
        onParselDogrulaAc: jest.fn(),
        onAyarlarAc: jest.fn(),
        sonucDetayiAcik: false,
        sonucDetayi: {
            fiyatAciklamasi: {
                result: null,
                apartmentSize: 140,
                unitPrice: 12000,
                landSharePercent: 33,
                profitLabel: 'Orta',
                profitMultiplier: 1.3,
                onKarDegistir: jest.fn(),
            },
            analiz: { result: null, baseInput: BASE_INPUT, marketPrice: 0 },
            onKapat: jest.fn(),
        },
        studioAcik: false,
        studioHubAcik: false,
        onStudioHubKapat: jest.fn(),
        onYerlesimAc: jest.fn(),
        onProgramAc: jest.fn(),
        on3DAc: jest.fn(),
        onSenaryolarAc: jest.fn(),
        studio: {
            mass: null,
            warnings: [],
            geometrySource: 'Parsel sınırı bilinmiyor',
            geometryStatus: 'missing',
            constructionAreaSource: 'İnşaat alanı kaynağı bilinmiyor',
            constructionAreaEstimated: true,
            onKapat: jest.fn(),
        },
        programMixAcik: false,
        programMix: {
            items: [],
            onItemsChange: jest.fn(),
            availableAreaM2: null,
            hasGeometry: false,
            onKapat: jest.fn(),
        },
        landownerOfferAcik: false,
        landownerOffer: {
            shareRatio: 0.33,
            totalUnitCount: 20,
            valuationAssumptions: null,
            onValuationAssumptionsChange: jest.fn(),
            customOverride: null,
            onCustomOverrideChange: jest.fn(),
            onKapat: jest.fn(),
        },
        studio2DAcik: false,
        studio2D: {
            parcelPolygon: null,
            mass: null,
            layoutDraft: null,
            programBands: [],
            onKapat: jest.fn(),
        },
        studioScenarioAcik: false,
        studioScenario: {
            activeScenario: STUDIO_SCENARIO_DRAFT,
            allScenarios: [STUDIO_SCENARIO_DRAFT],
            canUndo: false,
            canRedo: false,
            isDirty: false,
            comparisonRows: [],
            onUndo: jest.fn(),
            onRedo: jest.fn(),
            onNameChange: jest.fn(),
            onSelectScenario: jest.fn(),
            onKapat: jest.fn(),
        },
        savedScenarios: [],
        onAddScenario: jest.fn(),
        onRemoveScenario: jest.fn(),
        hasResult: false,
        karsilastirmaAcik: false,
        onKarsilastirmaAc: jest.fn(),
        onKarsilastirmaKapat: jest.fn(),
        onShareRequest: jest.fn(),
        ...patch,
    }
}

describe('HesaplaMobile — tek kapi', () => {
    it('muteahhit kari yapragina giden TEK bir etiketli satir var', () => {
        render(<HesaplaMobile {...props()} />)
        expect(screen.getAllByRole('button', { name: /Müteahhit kârı/ })).toHaveLength(1)
    })

    it('ana ekran: sr-only h1 var; baslik satiri, "Örnek proje", Rapor ve sonuc cubugu YOK', () => {
        render(<HesaplaMobile {...props()} />)
        expect(screen.getByRole('heading', { level: 1, name: 'Kat karşılığı hesaplama' })).toHaveClass('sr-only')
        expect(screen.queryByRole('banner')).toBeNull()
        expect(screen.queryByText(/Örnek proje/i)).toBeNull()
        expect(screen.queryByText(/Rapor/)).toBeNull()
        // Eski SonucCubugu `role="region" aria-label="Hesap sonucu"` idi.
        expect(screen.queryByRole('region', { name: 'Hesap sonucu' })).toBeNull()
    })

    it('ana ekran: HesaplaGirdi (hero + cipler + Arsa Payi) ve altinda Hesap ozeti karti', () => {
        render(<HesaplaMobile {...props({ result: CalculatorEngineV2.calculate(BASE_INPUT), hasResult: true })} />)
        const hero = screen.getByRole('region', { name: 'Min. daire fiyatı sonucu' })
        expect(screen.getByRole('group', { name: 'Hesap ayarları' })).toBeInTheDocument()
        const pay = screen.getByTestId('arsa-payi-karti')
        const ozet = screen.getByRole('region', { name: 'Hesap özeti' })
        expect(hero.compareDocumentPosition(pay) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
        expect(pay.compareDocumentPosition(ozet) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    })

    it('Muteahhit kari satiri onAyarlarAc, hero parsel dugmesi onParselDogrulaAc cagirir', () => {
        const onAyarlarAc = jest.fn(); const onParselDogrulaAc = jest.fn()
        const p = props({ onAyarlarAc, onParselDogrulaAc })
        render(<HesaplaMobile {...p} girdi={{ ...p.girdi, heroDurum: 'bos' }} />)
        fireEvent.click(screen.getByRole('button', { name: /Müteahhit kârı/ }))
        fireEvent.click(screen.getByRole('button', { name: 'Haritadan parsel seç' }))
        expect(onAyarlarAc).toHaveBeenCalledTimes(1)
        expect(onParselDogrulaAc).toHaveBeenCalledTimes(1)
    })

    it('sonucDetayiAcik ile sonuc karti yerine Sonuc Detayi gorunumu gelir', () => {
        const { rerender } = render(<HesaplaMobile {...props({ sonucDetayiAcik: false })} />)
        expect(screen.getByText(/Min\. daire fiyatı/)).toBeInTheDocument()
        expect(screen.queryByRole('heading', { name: 'Sonuç Detayı' })).toBeNull()

        rerender(<HesaplaMobile {...props({ sonucDetayiAcik: true })} />)
        expect(screen.getByRole('heading', { name: 'Sonuç Detayı' })).toBeInTheDocument()
        expect(screen.queryByText(/Min\. daire fiyatı/)).toBeNull()
    })

    it('studioHubAcik ile sonuc karti yerine Tasarim Studyosu hub gorunumu gelir', () => {
        const { rerender } = render(<HesaplaMobile {...props({ studioHubAcik: false })} />)
        expect(screen.getByText(/Min\. daire fiyatı/)).toBeInTheDocument()
        expect(screen.queryByRole('heading', { name: 'Tasarım Stüdyosu' })).toBeNull()

        rerender(<HesaplaMobile {...props({ studioHubAcik: true })} />)
        expect(screen.getByRole('heading', { name: 'Tasarım Stüdyosu' })).toBeInTheDocument()
        expect(screen.queryByText(/Min\. daire fiyatı/)).toBeNull()
    })

    it('hub acikken 4 alt-yapraktan biri acilirsa hub yerine o yaprak gorunur (studioAcik ornegi)', () => {
        render(<HesaplaMobile {...props({ studioHubAcik: true, studioAcik: true })} />)
        expect(screen.getByRole('heading', { name: '3D Önizleme' })).toBeInTheDocument()
        expect(screen.queryByRole('heading', { name: 'Tasarım Stüdyosu' })).toBeNull()
    })

    // Bilinen bosluk kapatildi: Studio 3D onizleme oncesi yalnizca masaustu
    // dalinda kabloluydu (Faz1B QA bulgusu) — artik `analizAcik` ile ayni
    // "derinlestirme yapragi" deseniyle mobilde de acilabiliyor.
    it('studioAcik ile sonuc karti yerine 3D onizleme gorunumu gelir', () => {
        const { rerender } = render(<HesaplaMobile {...props({ studioAcik: false })} />)
        expect(screen.getByText(/Min\. daire fiyatı/)).toBeInTheDocument()
        expect(screen.queryByRole('heading', { name: '3D Önizleme' })).toBeNull()

        rerender(<HesaplaMobile {...props({ studioAcik: true })} />)
        expect(screen.getByRole('heading', { name: '3D Önizleme' })).toBeInTheDocument()
        expect(screen.queryByText(/Min\. daire fiyatı/)).toBeNull()
    })

    it('3D onizleme yapraginda Kapat tiklaninca studio.onKapat cagirilir', () => {
        const onKapat = jest.fn()
        render(<HesaplaMobile {...props({ studioAcik: true, studio: { ...props().studio, onKapat } })} />)
        fireEvent.click(screen.getByRole('button', { name: 'Kapat' }))
        expect(onKapat).toHaveBeenCalledTimes(1)
    })

    it('programMixAcik ile sonuc karti yerine Program Dagilimi gorunumu gelir', () => {
        const { rerender } = render(<HesaplaMobile {...props({ programMixAcik: false })} />)
        expect(screen.getByText(/Min\. daire fiyatı/)).toBeInTheDocument()
        expect(screen.queryByRole('heading', { name: 'Program Dağılımı' })).toBeNull()

        rerender(<HesaplaMobile {...props({ programMixAcik: true })} />)
        expect(screen.getByRole('heading', { name: 'Program Dağılımı' })).toBeInTheDocument()
        expect(screen.queryByText(/Min\. daire fiyatı/)).toBeNull()
    })

    it('landownerOfferAcik ile sonuc karti yerine Arsa Sahibi Teklifi gorunumu gelir', () => {
        const { rerender } = render(<HesaplaMobile {...props({ landownerOfferAcik: false })} />)
        expect(screen.getByText(/Min\. daire fiyatı/)).toBeInTheDocument()
        expect(screen.queryByRole('heading', { name: 'Arsa Sahibi Teklifi' })).toBeNull()

        rerender(<HesaplaMobile {...props({ landownerOfferAcik: true })} />)
        expect(screen.getByRole('heading', { name: 'Arsa Sahibi Teklifi' })).toBeInTheDocument()
        expect(screen.queryByText(/Min\. daire fiyatı/)).toBeNull()
    })

    it('studio2DAcik ile sonuc karti yerine 2D Yerleşim Tahtası gorunumu gelir', () => {
        const { rerender } = render(<HesaplaMobile {...props({ studio2DAcik: false })} />)
        expect(screen.getByText(/Min\. daire fiyatı/)).toBeInTheDocument()
        expect(screen.queryByRole('heading', { name: '2D Yerleşim Tahtası' })).toBeNull()

        rerender(<HesaplaMobile {...props({ studio2DAcik: true })} />)
        expect(screen.getByRole('heading', { name: '2D Yerleşim Tahtası' })).toBeInTheDocument()
        expect(screen.queryByText(/Min\. daire fiyatı/)).toBeNull()
    })

    it('Sonuc Detayi yapraginda TEK "Kapat" butonu doner (AnalizSekmesi kendi Kapat ini geri getirmez)', () => {
        // Bu test SADECE burada gercek `AnalizSekmesi`yi render eder (dosyanin
        // geri kalani canvas gerektiren grafikler yuzunden stub'lar) — Task 2
        // AnalizSekmesi'nin KENDI Kapat'ini kaldirdi; stub kullanilsaydi bu
        // regresyon (ikisi geri gelse bile) testler yesil kalirdi.
        const { AnalizSekmesi: GercekAnalizSekmesi } = jest.requireActual('./AnalizSekmesi') as typeof import('./AnalizSekmesi')
        mockAnalizSekmesi.mockImplementation(GercekAnalizSekmesi)

        try {
            render(<HesaplaMobile {...props({ sonucDetayiAcik: true })} />)
            fireEvent.click(screen.getByRole('tab', { name: 'Grafikler' }))
            expect(screen.getAllByRole('button', { name: 'Kapat' })).toHaveLength(1)
        } finally {
            mockAnalizSekmesi.mockImplementation(() => <div data-testid="analiz-sekmesi" />)
        }
    })

    it('savedScenarios bosken pill satiri ve Karsilastir cipi gorunmez', () => {
        render(<HesaplaMobile {...props({ savedScenarios: [] })} />)
        expect(screen.queryByText(/Karşılaştır \(/)).toBeNull()
    })

    it('1 senaryo kaydedilince pill gorunur ama Karsilastir cipi henuz gorunmez (2 esigi)', () => {
        render(<HesaplaMobile {...props({ savedScenarios: [SCENARIO_1] })} />)
        expect(screen.getByText('Senaryo 1')).toBeInTheDocument()
        expect(screen.queryByText(/Karşılaştır \(/)).toBeNull()
    })

    it('2+ senaryo kaydedilince Karsilastir cipi gorunur, tiklaninca onKarsilastirmaAc cagirir', () => {
        const onKarsilastirmaAc = jest.fn()
        render(<HesaplaMobile {...props({ savedScenarios: [SCENARIO_1, SCENARIO_2], onKarsilastirmaAc })} />)
        fireEvent.click(screen.getByText(/Karşılaştır \(2\)/))
        expect(onKarsilastirmaAc).toHaveBeenCalled()
    })

    it('bir pill kaldirilinca onRemoveScenario dogru id ile cagirilir', () => {
        const onRemoveScenario = jest.fn()
        render(<HesaplaMobile {...props({ savedScenarios: [SCENARIO_1], onRemoveScenario })} />)
        fireEvent.click(screen.getByLabelText("Senaryo 1'i kaldır"))
        expect(onRemoveScenario).toHaveBeenCalledWith('sc1')
    })

    it('Senaryolar kartinda "+ Ekle" var; hasResult false veya 3 senaryo doluyken devre disi', () => {
        const { rerender } = render(<HesaplaMobile {...props({ hasResult: false, savedScenarios: [] })} />)
        expect(screen.getByRole('button', { name: '+ Ekle' })).toBeDisabled()

        rerender(<HesaplaMobile {...props({ hasResult: true, savedScenarios: [SCENARIO_1, SCENARIO_2, SCENARIO_3] })} />)
        expect(screen.getByRole('button', { name: '+ Ekle' })).toBeDisabled()

        rerender(<HesaplaMobile {...props({ hasResult: true, savedScenarios: [] })} />)
        expect(screen.getByRole('button', { name: '+ Ekle' })).not.toBeDisabled()
    })

    it('"+ Ekle" tiklaninca onAddScenario cagirir', () => {
        const onAddScenario = jest.fn()
        render(<HesaplaMobile {...props({ hasResult: true, onAddScenario })} />)
        fireEvent.click(screen.getByRole('button', { name: '+ Ekle' }))
        expect(onAddScenario).toHaveBeenCalled()
    })

    it('Yapi kutlesi kartinin kisayollari ilgili yapraklari acar', () => {
        const onYerlesimAc = jest.fn(); const onProgramAc = jest.fn(); const onTeklifAc = jest.fn(); const onSenaryolarAc = jest.fn()
        render(<HesaplaMobile {...props({ hasResult: true, onYerlesimAc, onProgramAc, onTeklifAc, onSenaryolarAc })} />)
        fireEvent.click(screen.getByRole('button', { name: '2B plan' }))
        fireEvent.click(screen.getByRole('button', { name: 'Program karması' }))
        fireEvent.click(screen.getByRole('button', { name: 'Arsa sahibi teklifi' }))
        fireEvent.click(screen.getByRole('button', { name: 'Tasarım senaryoları' }))
        expect(onYerlesimAc).toHaveBeenCalledTimes(1)
        expect(onProgramAc).toHaveBeenCalledTimes(1)
        expect(onTeklifAc).toHaveBeenCalledTimes(1)
        expect(onSenaryolarAc).toHaveBeenCalledTimes(1)
    })

    it('karsilastirmaAcik ile SenaryoKarsilastirmaSekmesi render edilir (sonuc karti yerine)', () => {
        render(<HesaplaMobile {...props({ karsilastirmaAcik: true, savedScenarios: [SCENARIO_1, SCENARIO_2] })} />)
        expect(screen.getByRole('heading', { name: 'Senaryo Karşılaştırması' })).toBeInTheDocument()
        expect(screen.queryByText(/Min\. daire fiyatı/)).toBeNull()
    })
})
