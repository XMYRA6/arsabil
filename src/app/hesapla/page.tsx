"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import styles from './page.module.css';
import { Button } from '@/components/ui/Button';
import { CalculatorEngineV2, CalculationInput, CalculationOutput, type LandCostModel } from '@/lib/calculator/engine_v2';
import type { DistrictPriceEntry } from '@/components/LocationSelector';
import { computeEffectiveLandShareX, clampOwnerApartmentShare, parseMarketPrice, buildCalculationInput, type QualityTier } from './calculatorUiHelpers';
import { AuthModal } from '@/components/auth/AuthModal';
import { bildirimGoster } from '@/components/ui/AppToast';
import { raporIndir, raporIstegiKur } from './raporIndir';
import type { Scenario as ScenarioItem } from '@/components/ScenarioCompare';

import type { RiskLevel } from './riskSuggestionHelpers';
import { HesaplaMobile } from './mobile/HesaplaMobile';
import { ParcelVerificationSheet } from '@/components/listing-wizard/ParcelVerificationSheet';
import type { ParcelPickerValue } from '@/components/listing-wizard/ParcelPicker';
import type { RiskMeasurement } from '@/lib/risk/types';
import { sonucDegeri } from './mobile/hesaplaMobileProps';
import { metniPaylas, paylasimMetni } from './mobile/paylas';
import { useHesaplaLimitleri } from './mobile/useHesaplaLimitleri';
import { mobilBaslangicDuragi, mobilKaliteEtiketi } from './mobile/hesaplaLimitleri';
import { HesaplaGirdi, type HesaplaGirdiProps } from './mobile/HesaplaGirdi';
import { formatTRThousands } from './trNumberFormat';
import { GelismisAyarlarSheet } from './mobile/GelismisAyarlarSheet';
import { HesapOzetiPaneli } from './masaustu/HesapOzetiPaneli';
import { type BirimMaliyetKaynagi } from './mobile/unitPriceSource';
import { type RiskKaynagi } from './mobile/riskSource';
import type { OfferComposerValue } from '@/components/studio/OfferComposer';
import { createStudioMassingInput } from '@/lib/studio/calculatorAdapter';
import { createVerifiedParcelPolygon } from '@/lib/studio/parcelGeometry';
import { collectMassingWarnings, deriveBuildingMass } from '@/lib/studio/massing';
import { deriveProgramBands } from '@/lib/studio/programInventory';
import { createDefaultLayoutDraft } from '@/lib/studio/layoutDraft';
import {
  createDefaultScenarioDraft,
  cloneScenarioDraft,
} from '@/lib/studio/scenarioDraft';
import {
  createScenarioHistory,
  executeScenarioCommand,
  undoScenario,
  redoScenario,
  canUndo,
  canRedo,
  isScenarioDirty,
  getRecentHistoryEntries,
} from '@/lib/studio/scenarioHistory';
import { checkRequiresRebalance } from '@/lib/studio/scenarioImpact';
import {
  buildScenarioComparison,
  canCreateAlternative,
} from '@/lib/studio/scenarioComparison';
import {
  saveSessionDrafts,
  loadSessionDrafts,
  computeBaseSnapshotHash,
} from '@/lib/studio/sessionDraftStorage';
import { createStudioSnapshotFromScenarioDraft } from '@/lib/studio/snapshot';
import { computeSnapshotHash } from '@/lib/studio/snapshotVersioning';
import { buildStudioProposalViewModel } from '@/lib/studio/proposalViewModel';
import { generate2dSvgString, svgToDataUri } from '@/lib/studio/proposalAssets';
import { StudioSaveDialog } from '@/components/studio/StudioSaveDialog';
import { StudioScenarioLibrary } from '@/components/studio/StudioScenarioLibrary';
import { ShareProposalDialog } from '@/components/studio/ShareProposalDialog';
import type {
  StudioScenarioRecord,
  StudioScenarioVersionRecord,
} from '@/lib/studio/persistenceTypes';
import type {
  ProgramMixItem,
  ScenarioHistoryState,
  StudioLayoutDraft,
  StudioPolygon,
  StudioScenarioDraft,
  ValuationAssumptions,
} from '@/lib/studio/types';

interface ProfitLevel {
  id: string;
  label: string;
  value: number;
  sortOrder: number;
  isDefault: boolean;
}

/**
 * Gelismis ayar varsayilanlari — TEK kaynak.
 *
 * Tum 11 alan `useState` baslangic degeri olarak buradan okunur. Mobil
 * yapragin "Sifirla" eylemi de buradan okur, ama yalnizca yapragin
 * GOSTERDIGI 8 alan icin (bkz. `GelismisAyarlarSheet` cagrisindaki
 * `onSifirla`) — daire-sayisi/arsa-payi (Task 5, A1 I4) yapraktan cikip
 * girdi kartina tasindigi icin BILEREK Sifirla'nin disinda. Ayri ayri
 * yazildiginda sessizce ayrisiyorlardi: Sifirla `riskLevel`i 0 yapiyordu
 * ama sayfanin baslangici 10'du.
 */
const AYAR_VARSAYILANLARI = {
  builderProfit: 1.30,
  riskLevel: 0, // sunucudaki varsayılan (Risksiz) ile aynı; ayarlar gelince değişmez, ilk hesap ile son hesap ayrışmaz
  iksaMode: 'off' as const,
  iksaPercentage: 5,
  iksaManualTL: 0,
  manualMarketPrice: '',
  isApartmentCountEnabled: false,
  totalApartments: 24,
  ownerApartmentShare: 0,
  isAaEnabled: false,
  arsaAlani: 360,
};

/**
 * Birim maliyet kaynaginin BASLANGIC nesnesi (fiyat henuz hic yazilmadi).
 * Kimligi onemli: /api/settings varsayilani yalniz kaynak hala BU nesneyken
 * kaynagi 'varsayilan' yapar (bkz. ayar fetch'i).
 */
const VARSAYILAN_DAIRE_M2 = 140;
const BASLANGIC_BIRIM_MALIYET_KAYNAGI: BirimMaliyetKaynagi = { tur: 'elle' };

const DEMO_STUDIO_POLYGON: StudioPolygon = {
  source: 'demo',
  points: [
    { x: -16, y: -10 },
    { x: 14, y: -12 },
    { x: 18, y: 8 },
    { x: -12, y: 12 },
  ],
};

export default function Home() {
  const { data: session } = useSession();

  // State: Kullanım Girdileri
  // Secim TIER (kimlik) olarak tutulur, ham katsayi olarak DEGIL — admin
  // panelinden katsayi degisse bile secim kaybolmamali (denetim bulgusu C3).
  const [luxTier, setLuxTier] = useState<QualityTier>('luks');
  // Ilk acilista bos rakam yerine standart daire (140 m2) ile hemen bir fiyat gosterilir.
  const [apartmentSize, setApartmentSize] = useState<number | null>(VARSAYILAN_DAIRE_M2);
  const [isApartmentCountEnabled] = useState<boolean>(AYAR_VARSAYILANLARI.isApartmentCountEnabled);
  const [totalApartments] = useState<number>(AYAR_VARSAYILANLARI.totalApartments);
  const [ownerApartmentShare, setOwnerApartmentShare] = useState<number>(AYAR_VARSAYILANLARI.ownerApartmentShare);
  const [landShareRatio, setLandShareRatio] = useState<number>(33); // %
  // Mobil BIRLESIK Sonuc Detayi ekrani acik mi (Hesap Fisi + Analiz, 2
  // sekme arkasinda). Gorunum durumu da `page.tsx`te yasar — `HesaplaMobile`
  // hicbir state sahiplenmez (plan mimari karari).
  const [mobilSonucDetayiAcik, setMobilSonucDetayiAcik] = useState<boolean>(false);
  // Senaryo karsilastirma derinlestirme yapragi (Task 6/7'nin AnalizSekmesi'yle
  // AYNI desen). savedScenarios/handleAddScenario/handleRemoveScenario zaten
  // var — bu state yalnizca YAPRAGIN acik/kapali gorunumunu tutar.
  const [mobilKarsilastirmaAcik, setMobilKarsilastirmaAcik] = useState<boolean>(false);
  // Studio 3D onizleme derinlestirme yapragi — bilinen bosluk kapatildi:
  // oncesi Studio yalnizca masaustu dalinda kabloluydu (Faz1B QA bulgusu).
  // Ayni "tek derinlestirme yapragi" deseni (mobilSonucDetayiAcik ile ayni).
  const [mobilStudioAcik, setMobilStudioAcik] = useState<boolean>(false);
  // Program Dagilimi derinlestirme yapragi (Faz 2A Task 3) — ayni desen.
  const [mobilProgramMixAcik, setMobilProgramMixAcik] = useState<boolean>(false);
  // Arsa Sahibi Teklifi derinlestirme yapragi (Faz 2B Task 3) — ayni desen.
  const [mobilLandownerOfferAcik, setMobilLandownerOfferAcik] = useState<boolean>(false);
  // 2D Yerlesim Tahtasi derinlestirme yapragi (Faz 3A) — ayni desen.
  const [mobilStudio2DAcik, setMobilStudio2DAcik] = useState<boolean>(false);
  // Tasarim Studyosu hub menusu acik mi — 2026-08-23 IA sadelestirmesi.
  const [mobilStudioHubAcik, setMobilStudioHubAcik] = useState<boolean>(false);
  // Müteahhit kârı yaprağı (eski "Gelişmiş ayarlar", mobil).
  const [mobilAyarlarAcik, setMobilAyarlarAcik] = useState(false);

  const [isParcelModalOpen, setIsParcelModalOpen] = useState(false);
  const [parcelContext, setParcelContext] = useState<ParcelPickerValue | null>(null);
  const [landCostModel, setLandCostModel] = useState<LandCostModel>('proportional');
  const [districtPrice, setDistrictPrice] = useState<DistrictPriceEntry | null>(null);

  const effectiveLandShareRatio = computeEffectiveLandShareX({
    isApartmentCountEnabled,
    ownerApartmentShare,
    totalApartments,
    landShareRatio,
  }) * 100;


  const [riskLevel, setRiskLevel] = useState<number>(AYAR_VARSAYILANLARI.riskLevel); // 0, 5, 10, 15
  const [riskLevels, setRiskLevels] = useState<RiskLevel[]>([
    { id: 'default-risk-0', label: 'Risksiz', value: 0, sortOrder: 0, isDefault: true },
    { id: 'default-risk-1', label: 'Düşük', value: 5, sortOrder: 1, isDefault: false },
    { id: 'default-risk-2', label: 'Orta', value: 10, sortOrder: 2, isDefault: false },
    { id: 'default-risk-3', label: 'Yüksek', value: 15, sortOrder: 3, isDefault: false },
  ]);
  const [riskKaynagi, setRiskKaynagi] = useState<RiskKaynagi>({ tur: 'varsayilan' });
  // Asenkron varsayilan-risk getirisi mount'tan SONRA cozuluyor; risk pilleri o
  // sirada zaten tiklanabilir. Guncel kaynagi bir ref'te tutmak, getiri
  // gecikirse kullanicinin (veya TKGM'nin) sectigi degeri ezmesini onler —
  // ezilseydi rozet "Elle girildi" derken deger kullanicinin secmedigi
  // varsayilan olurdu. Ref, bos bagimlilikli mount effect'inin bayat closure
  // degeri okumasini engellemek icin gerekli.
  const riskKaynagiRef = useRef<RiskKaynagi>(riskKaynagi);
  useEffect(() => { riskKaynagiRef.current = riskKaynagi; }, [riskKaynagi]);

  const [isDesktopViewport, setIsDesktopViewport] = useState<boolean | null>(null);
  // Sinif fiyati "her sey dahil"dir: gosterilen ₺/m² = motorun P'si, bu yuzden
  // L her ekranda 1 (2026-12-12: masaustu ile mobil ayni fiyati verir).
  const luxLevel = 1;
  // Masaustunde "Kâr ve getiri analizi" bolumu (grafikler + finans).
  const [masaustuDetayAcik, setMasaustuDetayAcik] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia('not all and (max-width: 768px)');
    const update = () => setIsDesktopViewport(mql.matches);
    update();
    mql.addEventListener('change', update);
    return () => mql.removeEventListener('change', update);
  }, []);
  // Mobil Hesapla admin sinirlari (m², sinif duraklari, arsa payi, iksa).
  // Hook kurali: asagidaki `isDesktopViewport === null` erken donusunden
  // ONCE, her render'da kosulsuz cagrilir.
  const hesaplaLimitleri = useHesaplaLimitleri();

  const [builderProfit, setBuilderProfit] = useState<number>(AYAR_VARSAYILANLARI.builderProfit);
  const [profitLevels, setProfitLevels] = useState<ProfitLevel[]>([
    // "Zarar" — denetim taslağının §1/§13'te tanımladığı 4. kademe, K<1.0
    // (maliyetin altında satış). Kod tarafı hazır; canlı DB'ye admin
    // panelinden ("+ Yeni Seviye Ekle") eklenmesi gerekiyor çünkü tablo
    // zaten seed'lenmiş (denetim-2 bulgusu, kullanıcı onayıyla eklendi).
    { id: 'default-0', label: 'Zarar', value: 0.90, sortOrder: -1, isDefault: false },
    { id: 'default-1', label: 'Düşük', value: 1.15, sortOrder: 0, isDefault: false },
    { id: 'default-2', label: 'Orta', value: 1.30, sortOrder: 1, isDefault: true },
    { id: 'default-3', label: 'Yüksek', value: 1.50, sortOrder: 2, isDefault: false },
  ]);
  const [manualMarketPrice, setManualMarketPrice] = useState<string>(AYAR_VARSAYILANLARI.manualMarketPrice);

  const [result, setResult] = useState<CalculationOutput | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [raporIndiriliyor, setRaporIndiriliyor] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [savedScenarios, setSavedScenarios] = useState<ScenarioItem[]>([]);

  // Arsa Alanı (Aa) toggle
  const [isAaEnabled, setIsAaEnabled] = useState<boolean>(AYAR_VARSAYILANLARI.isAaEnabled);
  const [arsaAlani, setArsaAlani] = useState<number>(AYAR_VARSAYILANLARI.arsaAlani);

  const selectedDistrictLandPrice = districtPrice?.avgLandPricePerM2 ?? null;
  // Emsal modeli arsayı daire başına böler (Aa / Sd), bu yüzden daire sayısı da şart.
  const canUseComparableLandCost = isAaEnabled && isApartmentCountEnabled && totalApartments > 0
    && selectedDistrictLandPrice != null && selectedDistrictLandPrice > 0;
  const activeLandCostModel: LandCostModel = landCostModel === 'comparable' && canUseComparableLandCost ? 'comparable' : 'proportional';
  // Ekranda/kayıtta kullanılan arsa payı (%). Emsal modunda pay girilmez,
  // motor türetir (result.derivedX); kullanıcının sürgü değeri o modda etkisizdir.
  // Motor girdisi (x) ve rapor teklifi bilerek effectiveLandShareRatio'da kalır.
  const gosterilenArsaPayi = activeLandCostModel === 'comparable' && result
    ? result.derivedX * 100
    : effectiveLandShareRatio;

  // İksa modü: 'off' | 'percentage' | 'manual'
  const [iksaMode, setIksaMode] = useState<'off' | 'percentage' | 'manual'>(AYAR_VARSAYILANLARI.iksaMode);
  const [iksaPercentage, setIksaPercentage] = useState<number>(AYAR_VARSAYILANLARI.iksaPercentage); // %
  const [iksaManualTL, setIksaManualTL] = useState<number>(AYAR_VARSAYILANLARI.iksaManualTL);

  const [globalUnitPrice, setGlobalUnitPrice] = useState<number | null>(null);
  // Birim maliyetin KAYNAGI
  const [birimMaliyetKaynagi, setBirimMaliyetKaynagi] = useState<BirimMaliyetKaynagi>(BASLANGIC_BIRIM_MALIYET_KAYNAGI);

  // Sayfa yüklendiğinde Admin'in belirlediği global ayarları çek
  useEffect(() => {
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => {
        if (data.defaultUnitPrice) {
          setGlobalUnitPrice(prev => prev ?? data.defaultUnitPrice);
          // Kaynak yalniz fiyat HALA bos iken 'varsayilan' olur. Her fiyat yazimi
          // kaynagi da degistirdigi icin "kaynak hala baslangic nesnesi" ==
          // "fiyat hala null"; gec gelen cevap kullanicinin elle/sinif secimini ezmez.
          setBirimMaliyetKaynagi(k => k === BASLANGIC_BIRIM_MALIYET_KAYNAGI ? { tur: 'varsayilan' } : k);
        }
      })
      .catch(console.error);

    // Kâr katsayılarını API'den çek
    fetch('/api/settings/profit-levels')
      .then(res => res.json())
      .then((data: ProfitLevel[]) => {
        if (Array.isArray(data) && data.length > 0) {
          setProfitLevels(data);
          const defaultLevel = data.find(l => l.isDefault);
          if (defaultLevel) setBuilderProfit(defaultLevel.value);
        }
      })
      .catch(console.error);

    // Risk seviyelerini API'den çek
    fetch('/api/settings/risk-levels')
      .then(res => res.json())
      .then((data: RiskLevel[]) => {
        if (Array.isArray(data) && data.length > 0) {
          setRiskLevels(data);
          // Secenek listesi her zaman guncellenir; ama VARSAYILAN deger
          // yalnizca kullanici/TKGM henuz bir secim yapmadiysa uygulanir.
          const defaultLevel = data.find(l => l.isDefault);
          if (defaultLevel && riskKaynagiRef.current.tur === 'varsayilan') {
            setRiskLevel(defaultLevel.value);
          }
        }
      })
      .catch(console.error);

  }, []);

  useEffect(() => {
    const il = parcelContext?.parcel?.il;
    const ilce = parcelContext?.parcel?.ilce;
    if (!il || !ilce) {
      setDistrictPrice(null);
      setLandCostModel('proportional');
      return;
    }

    let cancelled = false;
    fetch('/api/district-prices?il=' + encodeURIComponent(il))
      .then(res => res.ok ? res.json() : [])
      .then((prices: DistrictPriceEntry[]) => {
        if (cancelled) return;
        const normalizedIlce = ilce.toLocaleLowerCase('tr-TR');
        const found = Array.isArray(prices)
          ? prices.find(p => p.ilce.toLocaleLowerCase('tr-TR') === normalizedIlce) ?? null
          : null;
        setDistrictPrice(found);
        if (!found?.avgLandPricePerM2) setLandCostModel('proportional');
      })
      .catch(() => {
        if (!cancelled) {
          setDistrictPrice(null);
          setLandCostModel('proportional');
        }
      });

    return () => { cancelled = true; };
  }, [parcelContext?.parcel?.il, parcelContext?.parcel?.ilce]);

  useEffect(() => {
    if (landCostModel === 'comparable' && !canUseComparableLandCost) {
      setLandCostModel('proportional');
    }
  }, [landCostModel, canUseComparableLandCost]);

  useEffect(() => {
    if (isApartmentCountEnabled) {
      const clamped = clampOwnerApartmentShare(ownerApartmentShare, totalApartments);
      if (clamped !== ownerApartmentShare) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- totalApartments azaltılınca ownerApartmentShare'i sınırlar
        setOwnerApartmentShare(clamped);
        return;
      }
    }

    if (apartmentSize === null || globalUnitPrice === null) {
      setResult(null);
      return;
    }

    const activeLandShare = computeEffectiveLandShareX({
      isApartmentCountEnabled,
      ownerApartmentShare,
      totalApartments,
      landShareRatio,
    });

    const input: CalculationInput = buildCalculationInput({
      x: activeLandShare,
      luxLevel,
      apartmentSize,
      globalUnitPrice,
      builderProfit,
      isApartmentCountEnabled,
      totalApartments,
      isAaEnabled,
      arsaAlani,
      riskLevel,
      iksaMode,
      iksaPercentage,
      iksaManualTL,
      Pmarket: parseMarketPrice(manualMarketPrice) || undefined,
      landCostModel: activeLandCostModel,
      districtLandPricePerM2: selectedDistrictLandPrice,
    });

    const res = CalculatorEngineV2.calculate(input);
    setResult(res);
  }, [apartmentSize, totalApartments, ownerApartmentShare, landShareRatio, builderProfit, riskLevel, isApartmentCountEnabled, iksaMode, iksaPercentage, iksaManualTL, isAaEnabled, arsaAlani, globalUnitPrice, manualMarketPrice, activeLandCostModel, selectedDistrictLandPrice]);


  const hasEnoughDataForResult = apartmentSize !== null && globalUnitPrice !== null;

  const handleApartmentSizeChange = (v: number | null) => {
    setApartmentSize(v);
  };

  // Birim fiyatin TEK yazma yolu: deger + kaynak birlikte.
  // Elle giris (masaustu ve mobil) kaynagi 'elle', mobil Sinif duragi 'sinif'
  // yazar.
  const birimFiyatAyarla = (v: number, kaynak: BirimMaliyetKaynagi) => {
    setGlobalUnitPrice(v);
    setBirimMaliyetKaynagi(kaynak);
  };

  const handleGlobalUnitPriceChange = (v: number) => birimFiyatAyarla(v, { tur: 'elle' });

  // Baslangic fiyati (final review bulgu 1, karar A): L=1 ve sinif fiyati "her
  // sey dahil"dir; ayar varsayilani ise TABAN maliyettir. Varsayilan kaynak
  // gorulurse orta sinif duragi uygulanir. Admin duraklari sonradan gelirse,
  // kullanici dokunmadikca (kaynak hala bizim otomatik nesnemiz) yeni durak
  // fiyatina esitlenir.
  const otomatikDurakKaynagi = useRef<BirimMaliyetKaynagi | null>(null);
  useEffect(() => {
    const otomatik = birimMaliyetKaynagi === otomatikDurakKaynagi.current;
    // Henuz hic fiyat yazilmadiysa da durak uygulanir: ayar servisi bos donse
    // ya da hata verse bile sayfa hesapli acilir.
    const dokunulmadi = birimMaliyetKaynagi === BASLANGIC_BIRIM_MALIYET_KAYNAGI;
    if (birimMaliyetKaynagi.tur !== 'varsayilan' && !otomatik && !dokunulmadi) return;
    const durak = mobilBaslangicDuragi(hesaplaLimitleri.siniflar);
    if (!durak) return;
    if (otomatik && globalUnitPrice === durak.fiyat && luxTier === durak.tier) return;
    const kaynak: BirimMaliyetKaynagi = { tur: 'sinif' };
    otomatikDurakKaynagi.current = kaynak;
    setLuxTier(durak.tier);
    birimFiyatAyarla(durak.fiyat, kaynak);
  }, [birimMaliyetKaynagi, hesaplaLimitleri.siniflar, globalUnitPrice, luxTier]);

  const handleParcelConfirm = (payload: { parcelValue: ParcelPickerValue, risk: RiskMeasurement | null, suggestedRiskPercent: number | null }) => {
    setParcelContext(payload.parcelValue);
    if (payload.parcelValue.parcel?.areaSqm) {
      setIsAaEnabled(true);
      setArsaAlani(payload.parcelValue.parcel.areaSqm);
    }
    if (payload.suggestedRiskPercent !== null) {
      setRiskLevel(payload.suggestedRiskPercent);
      setRiskKaynagi({ tur: 'tkgm' });
    }
  };

  const handleRiskLevel = (v: number) => {
    setRiskLevel(v);
    setRiskKaynagi({ tur: 'elle' });
  };

  const handleSaveReport = async () => {
    if (!result) return;

    if (!session) {
      setShowAuthModal(true);
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `${parcelContext?.parcel?.mahalle || 'Arsa'} analizi - ${new Date().toLocaleDateString('tr-TR')}`,
          totalApartments: isApartmentCountEnabled ? totalApartments : 12,
          // result dolu ise apartmentSize de doludur (hasEnoughDataForResult
          // geçidi ikisini birlikte garanti eder — bkz. useEffect).
          apartmentSizeSqm: apartmentSize as number,
          luxLevelModifier: luxLevel,
          landShareRatio: gosterilenArsaPayi / 100,
          minApartmentPrice: result.FD_total,
          landCost: result.FA || result.Ma // Eğer Toplam hesaplanıyorsa FA, yoksa tek arsa maliyeti
        })
      });
      if (response.ok) {
        bildirimGoster({
          tip: 'basari',
          baslik: 'Rapor kaydedildi',
          aciklama: 'Teklife açıldı.',
          eylem: { etiket: 'Raporlarım', href: '/dashboard/reports' },
        });
      } else {
        bildirimGoster({ tip: 'hata', baslik: 'Kaydedilemedi', aciklama: 'Lütfen tekrar dene.' });
      }
    } catch (error) {
      console.error(error);
      bildirimGoster({ tip: 'hata', baslik: 'Bir hata oluştu', aciklama: 'Bağlantını kontrol edip tekrar dene.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handlePdfDownload = async () => {
    if (!result || raporIndiriliyor) return;
    setRaporIndiriliyor(true);
    try {
      // Dugme yalniz masaustu dokumunde. girdi = ekrandaki sonuc girdisi:
      // chartBaseInput + sonuc hesabindaki AYNI Pmarket ifadesi (elle piyasa fiyati rapora ulasir).
      await raporIndir(raporIstegiKur({
        girdi: { ...chartBaseInput, Pmarket: parseMarketPrice(manualMarketPrice) || undefined },
        activeLandCostModel,
        effectiveLandShareRatio: effectiveLandShareRatio / 100,
        siniflar: hesaplaLimitleri.siniflar,
        parcel: parcelContext?.parcel ?? null,
      }));
    } catch (err) {
      bildirimGoster({
        tip: 'hata',
        baslik: 'Rapor oluşturulamadı',
        aciklama: err instanceof Error ? err.message : 'Lütfen tekrar dene.',
      });
    } finally {
      setRaporIndiriliyor(false);
    }
  };

  const handleAddScenario = () => {
    if (!result) return;
    setSavedScenarios(prev => {
      if (prev.length >= 3) return prev;
      return [...prev, {
        id: Date.now().toString(),
        name: `Senaryo ${prev.length + 1}`,
        luxLevel,
        // L=1: etiketi katsayi degil sinif adi + fiyat tasir (bulgu 1).
        kaliteEtiketi: mobilKaliteEtiketi(globalUnitPrice, hesaplaLimitleri.siniflar),
        apartmentSize: apartmentSize as number, // result dolu ise apartmentSize de doludur
        landShareRatio: gosterilenArsaPayi / 100,
        totalApartments: isApartmentCountEnabled ? totalApartments : undefined,
        riskLevel: riskLevel > 0 ? 1 + riskLevel / 100 : 1,
        builderProfit,
        fdTotal: result.FD_total,
        fdPerM2: result.FD_per_m2,
        mi: result.Mi,
        ma: result.Ma,
        totalCost: result.M,
        fa: result.FA ?? undefined,
        sdx: result.Sdx ?? undefined,
      }];
    });
  };

  const handleRemoveScenario = (id: string) => {
    setSavedScenarios(prev => prev.filter(s => s.id !== id));
  };

  const handleShareScenarios = async (ids: string[]): Promise<string | null> => {
    // `fetch` ag hatasinda reject eder, `res.json()` bozuk govdede fırlatir;
    // ikisi de yakalanmazsa cagiran (`ScenarioCompare.handleShare`) hicbir
    // try/catch olmadan `await` ettigi icin "Paylaş" butonu
    // `setSharing(false)` hic calismadan surekli devre disi kalirdi.
    try {
      const res = await fetch('/api/compare/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scenarioIds: ids }),
      });
      if (!res.ok) return null;
      const { token } = await res.json();
      return `${window.location.origin}/compare/${token}`;
    } catch {
      return null;
    }
  };

  const marketPriceNum = parseMarketPrice(manualMarketPrice);


  // Grafiklerin ortak girdisi TEK yerde. Onceden bu nesne masaustu JSX'inde
  // iki kez satir ici yaziliydi; mobil analiz sekmesi ucuncu bir kopya
  // olusturacakti. Kopyalar zamanla ayrisir — 2026-07-24'te grafiklerin
  // sabit `P: 10000` kullanmasi tam olarak bu sinifin hatasiydi.
  // Artik `input` (yukarida, sonuc hesabinda) ile AYNI `buildCalculationInput`
  // fonksiyonundan turuyor (denetim-2 bulgusu) — tek fark Pmarket'in burada
  // hic verilmemesi (grafikler piyasa fiyatini kendi ayri `marketPrice`
  // prop'uyla aliyor).
  const chartBaseInput: CalculationInput = buildCalculationInput({
    x: effectiveLandShareRatio / 100,
    luxLevel,
    apartmentSize,
    globalUnitPrice,
    builderProfit,
    isApartmentCountEnabled,
    totalApartments,
    isAaEnabled,
    arsaAlani,
    riskLevel,
    iksaMode,
    iksaPercentage,
    iksaManualTL,
    landCostModel: activeLandCostModel,
    districtLandPricePerM2: selectedDistrictLandPrice,
  });

  const verifiedStudioPolygon = parcelContext?.status === 'verified' && parcelContext.parcel
    ? createVerifiedParcelPolygon(parcelContext.parcel)
    : null;

  const studioMassingInput = createStudioMassingInput({
    calculationInput: {
      ...chartBaseInput,
      Aa: chartBaseInput.Aa ?? arsaAlani,
      Sd: chartBaseInput.Sd ?? totalApartments,
    },
    calculationOutput: result,
    parcelPolygon: result ? (verifiedStudioPolygon ?? DEMO_STUDIO_POLYGON) : undefined,
  });
  const studioBuildingMass = result ? deriveBuildingMass(studioMassingInput) : null;
  const studioWarnings = studioBuildingMass?.warnings ?? collectMassingWarnings(studioMassingInput);

  // Faz 2A Task 3: Program Dagilimi kalemleri. Masaustu+mobil AYNI state'i
  // paylasir (StudioPreview ile ayni desen) — iki ayri kopya YOK.
  const [programMixItems, setProgramMixItems] = useState<ProgramMixItem[]>([]);
  // Faz 2B Task 3: Arsa sahibi teklif senaryolari — degerleme varsayimi ve
  // ozel teklif de ayni desenle masaustu+mobil arasinda paylasilir.
  const [valuationAssumptions, setValuationAssumptions] = useState<ValuationAssumptions | null>(null);
  const [landownerCustomOverride, setLandownerCustomOverride] = useState<OfferComposerValue | null>(null);

  // Faz 3A: 2D yerlesim taslagi.
  const programBands = deriveProgramBands(programMixItems);
  const [layoutDraft, setLayoutDraft] = useState<StudioLayoutDraft | null>(null);
  const effectiveLayoutDraft = layoutDraft ?? (studioBuildingMass ? createDefaultLayoutDraft(programBands) : null);
  const layoutRequiresRecalculation = !!effectiveLayoutDraft && (
    effectiveLayoutDraft.footprint.scale !== 1 || (effectiveLayoutDraft.footprint.insetM ?? 0) !== 0
  );

  // Faz 3B: Senaryo Taslagi, Gecmis ve Karsilastirma
  const initialBaseScenario = useMemo(() => createDefaultScenarioDraft({
    id: 'scenario-1',
    name: 'Varsayılan Senaryo',
    baseSnapshotRef: {
      sourceId: result ? 'calc-active' : undefined,
      parcelAreaM2: studioMassingInput.parcelAreaM2,
      grossConstructionAreaM2: studioMassingInput.grossConstructionAreaM2,
      parcelGeometrySource: studioMassingInput.parcelPolygon?.source,
      hash: computeBaseSnapshotHash({
        parcelAreaM2: studioMassingInput.parcelAreaM2,
        grossConstructionAreaM2: studioMassingInput.grossConstructionAreaM2,
        parcelGeometrySource: studioMassingInput.parcelPolygon?.source,
      }),
    },
    programMix: programMixItems,
    layout: effectiveLayoutDraft,
    valuationAssumptions,
    customOffer: landownerCustomOverride,
  }), [result, studioMassingInput]);

  const [scenarios, setScenarios] = useState<StudioScenarioDraft[]>([initialBaseScenario]);
  const [activeScenarioId, setActiveScenarioId] = useState<string>('scenario-1');
  const [scenarioHistory, setScenarioHistory] = useState<ScenarioHistoryState>(() =>
    createScenarioHistory(initialBaseScenario)
  );
  const [mobilStudioScenarioAcik, setMobilStudioScenarioAcik] = useState(false);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [showScenarioLibrary, setShowScenarioLibrary] = useState(false);
  const [savedScenarioId, setSavedScenarioId] = useState<string | null>(null);
  const [savedScenarioVersionNumber, setSavedScenarioVersionNumber] = useState<number | null>(null);

  const activeScenario = scenarios.find((s) => s.id === activeScenarioId) ?? scenarios[0] ?? initialBaseScenario;
  const isDirty = isScenarioDirty(scenarioHistory);
  const historyEntries = getRecentHistoryEntries(scenarioHistory, 15);
  const needsRebalance = checkRequiresRebalance(activeScenario, null);

  const activeScenarioSnapshot = useMemo(() => {
    return createStudioSnapshotFromScenarioDraft({
      scenarioDraft: activeScenario,
      massingInput: studioMassingInput,
      landShareRatio: gosterilenArsaPayi / 100,
      averageUnitAreaM2: apartmentSize ?? undefined,
    });
  }, [activeScenario, studioMassingInput, gosterilenArsaPayi, apartmentSize]);

  const handleOpenSaveDialog = useCallback(() => {
    if (!session?.user) {
      setShowAuthModal(true);
    } else {
      setShowSaveDialog(true);
    }
  }, [session]);

  const handleOpenLibrary = useCallback(() => {
    if (!session?.user) {
      setShowAuthModal(true);
    } else {
      setShowScenarioLibrary(true);
    }
  }, [session]);

  const handleSaveSuccess = useCallback((scenario: StudioScenarioRecord, version: StudioScenarioVersionRecord) => {
    setSavedScenarioId(scenario.id);
    setSavedScenarioVersionNumber(version.versionNumber);
  }, []);

  const handleLoadScenarioVersion = useCallback((scenario: StudioScenarioRecord, versionRecord: StudioScenarioVersionRecord) => {
    const snapshot = versionRecord.snapshot;
    const newDraft: StudioScenarioDraft = {
      id: `scenario-${Date.now()}`,
      name: scenario.name,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      baseSnapshotRef: {
        sourceId: scenario.id,
        parcelAreaM2: snapshot.massingInput.parcelAreaM2,
        grossConstructionAreaM2: snapshot.massingInput.grossConstructionAreaM2,
        parcelGeometrySource: snapshot.massingInput.parcelPolygon?.source,
        hash: computeBaseSnapshotHash({
          parcelAreaM2: snapshot.massingInput.parcelAreaM2,
          grossConstructionAreaM2: snapshot.massingInput.grossConstructionAreaM2,
          parcelGeometrySource: snapshot.massingInput.parcelPolygon?.source,
        }),
      },
      programMix: snapshot.programMix || [],
      layout: snapshot.layoutDraft || null,
      valuationAssumptions: snapshot.valuationAssumptions || null,
      customOffer: null,
    };

    setScenarios((prev) => [newDraft, ...prev.filter((s) => s.id !== newDraft.id).slice(0, 2)]);
    setActiveScenarioId(newDraft.id);
    setScenarioHistory(createScenarioHistory(newDraft));
    setProgramMixItems(newDraft.programMix);
    setLayoutDraft(newDraft.layout);
    setValuationAssumptions(newDraft.valuationAssumptions);
    setLandownerCustomOverride(newDraft.customOffer);
    setSavedScenarioId(scenario.id);
    setSavedScenarioVersionNumber(versionRecord.versionNumber);
  }, []);

  const [showShareDialog, setShowShareDialog] = useState(false);

  const activeProposalViewModel = useMemo(() => {
    const scenarioRec: StudioScenarioRecord = {
      id: savedScenarioId || activeScenario.id,
      userId: session?.user?.id || 'anonymous',
      name: activeScenario.name,
      description: null,
      parcelIdentity: studioMassingInput.parcelPolygon?.parcelIdentity ?? null,
      baseInputHash: activeScenario.baseSnapshotRef.hash || '',
      parcelSourceStatus: (studioMassingInput.parcelPolygon?.source || 'unavailable') as any,
      currentVersionNumber: savedScenarioVersionNumber || 1,
      isArchived: false,
      createdAt: activeScenario.createdAt,
      updatedAt: activeScenario.updatedAt,
    };

    const versionRec: StudioScenarioVersionRecord = {
      id: savedScenarioId ? `ver-${savedScenarioVersionNumber}` : 'draft-v1',
      scenarioId: savedScenarioId || activeScenario.id,
      versionNumber: savedScenarioVersionNumber || 1,
      snapshot: activeScenarioSnapshot,
      snapshotHash: computeSnapshotHash(activeScenarioSnapshot),
      schemaVersion: 1,
      summaryNotes: null,
      needsRebalance,
      warningCount: studioWarnings.length,
      createdAt: activeScenario.updatedAt,
    };

    return buildStudioProposalViewModel(scenarioRec, versionRec);
  }, [
    activeScenario,
    savedScenarioId,
    savedScenarioVersionNumber,
    activeScenarioSnapshot,
    needsRebalance,
    studioWarnings,
    studioMassingInput,
    session,
  ]);

  const handleOpenShareDialog = useCallback(() => {
    if (!session?.user) {
      setShowAuthModal(true);
    } else if (!savedScenarioId) {
      setShowSaveDialog(true);
    } else {
      setShowShareDialog(true);
    }
  }, [session, savedScenarioId]);

  const handleDownloadStudioPdf = useCallback(async () => {
    const { downloadStudioProposalPdf } = await import('@/lib/pdf/studioProposalPdfGenerator');
    const svgString = generate2dSvgString({
      parcelPolygon: studioBuildingMass?.footprint ?? null,
      width: 600,
      height: 360,
    });
    const svgUri = svgToDataUri(svgString);
    await downloadStudioProposalPdf(activeProposalViewModel, svgUri);
  }, [studioBuildingMass, activeProposalViewModel]);

  const scenarioComparisonResult = useMemo(() => {
    return buildScenarioComparison(
      scenarios,
      studioMassingInput,
      gosterilenArsaPayi / 100,
      apartmentSize ?? undefined
    );
  }, [scenarios, studioMassingInput, gosterilenArsaPayi, apartmentSize]);

  // Session storage sync
  useEffect(() => {
    const currentBaseHash = computeBaseSnapshotHash({
      parcelAreaM2: studioMassingInput.parcelAreaM2,
      grossConstructionAreaM2: studioMassingInput.grossConstructionAreaM2,
      parcelGeometrySource: studioMassingInput.parcelPolygon?.source,
    });
    const loaded = loadSessionDrafts({ currentBaseHash });
    if (loaded && loaded.scenarios.length > 0) {
      setScenarios(loaded.scenarios);
      setActiveScenarioId(loaded.activeScenarioId);
      const active = loaded.scenarios.find((s) => s.id === loaded.activeScenarioId) ?? loaded.scenarios[0];
      setScenarioHistory(createScenarioHistory(active));
      setProgramMixItems(active.programMix);
      setLayoutDraft(active.layout);
      setValuationAssumptions(active.valuationAssumptions);
      setLandownerCustomOverride(active.customOffer);
    }
  }, []);

  useEffect(() => {
    if (scenarios.length > 0) {
      const baseHash = computeBaseSnapshotHash({
        parcelAreaM2: studioMassingInput.parcelAreaM2,
        grossConstructionAreaM2: studioMassingInput.grossConstructionAreaM2,
        parcelGeometrySource: studioMassingInput.parcelPolygon?.source,
      });
      saveSessionDrafts({
        scenarios,
        activeScenarioId,
        baseHash,
      });
    }
  }, [scenarios, activeScenarioId, studioMassingInput]);

  const handleProgramMixChange = useCallback((items: ProgramMixItem[]) => {
    setProgramMixItems(items);
    setScenarioHistory((prev) => {
      const nextHist = executeScenarioCommand(
        prev,
        { type: 'SET_PROGRAM_MIX', payload: { items } },
        'Program dağılımı güncellendi'
      );
      setScenarios((scs) =>
        scs.map((s) => (s.id === activeScenarioId ? nextHist.present : s))
      );
      return nextHist;
    });
  }, [activeScenarioId]);

  const handleLayoutDraftChange = useCallback((layout: StudioLayoutDraft) => {
    setLayoutDraft(layout);
    setScenarioHistory((prev) => {
      const nextHist = executeScenarioCommand(
        prev,
        { type: 'SET_LAYOUT', payload: { layout } },
        '2D Yerleşim güncellendi'
      );
      setScenarios((scs) =>
        scs.map((s) => (s.id === activeScenarioId ? nextHist.present : s))
      );
      return nextHist;
    });
  }, [activeScenarioId]);

  const handleValuationAssumptionsChange = useCallback((assumptions: ValuationAssumptions | null) => {
    setValuationAssumptions(assumptions);
    setScenarioHistory((prev) => {
      const nextHist = executeScenarioCommand(
        prev,
        { type: 'SET_VALUATION_ASSUMPTIONS', payload: { assumptions } },
        'Değerleme varsayımı güncellendi'
      );
      setScenarios((scs) =>
        scs.map((s) => (s.id === activeScenarioId ? nextHist.present : s))
      );
      return nextHist;
    });
  }, [activeScenarioId]);

  const handleCustomOverrideChange = useCallback((override: OfferComposerValue | null) => {
    setLandownerCustomOverride(override);
    setScenarioHistory((prev) => {
      const nextHist = executeScenarioCommand(
        prev,
        { type: 'SET_CUSTOM_OFFER', payload: { customOffer: override } },
        'Özel teklif güncellendi'
      );
      setScenarios((scs) =>
        scs.map((s) => (s.id === activeScenarioId ? nextHist.present : s))
      );
      return nextHist;
    });
  }, [activeScenarioId]);

  const handleScenarioNameChange = useCallback((name: string) => {
    setScenarioHistory((prev) => {
      const nextHist = executeScenarioCommand(
        prev,
        { type: 'SET_SCENARIO_NAME', payload: { name } },
        'Senaryo adı değiştirildi'
      );
      setScenarios((scs) =>
        scs.map((s) => (s.id === activeScenarioId ? nextHist.present : s))
      );
      return nextHist;
    });
  }, [activeScenarioId]);

  const handleUndo = useCallback(() => {
    setScenarioHistory((prev) => {
      const nextHist = undoScenario(prev);
      const restored = nextHist.present;
      setProgramMixItems(restored.programMix);
      setLayoutDraft(restored.layout);
      setValuationAssumptions(restored.valuationAssumptions);
      setLandownerCustomOverride(restored.customOffer);
      setScenarios((scs) =>
        scs.map((s) => (s.id === activeScenarioId ? restored : s))
      );
      return nextHist;
    });
  }, [activeScenarioId]);

  const handleRedo = useCallback(() => {
    setScenarioHistory((prev) => {
      const nextHist = redoScenario(prev);
      const restored = nextHist.present;
      setProgramMixItems(restored.programMix);
      setLayoutDraft(restored.layout);
      setValuationAssumptions(restored.valuationAssumptions);
      setLandownerCustomOverride(restored.customOffer);
      setScenarios((scs) =>
        scs.map((s) => (s.id === activeScenarioId ? restored : s))
      );
      return nextHist;
    });
  }, [activeScenarioId]);

  const handleAddAlternative = useCallback(() => {
    if (!canCreateAlternative(scenarios)) return;
    const newId = `scenario-${Date.now()}`;
    const newName = `Alternatif ${scenarios.length}`;
    const newDraft = cloneScenarioDraft(activeScenario, newId, newName);
    setScenarios((prev) => [...prev, newDraft]);
    setActiveScenarioId(newId);
    setScenarioHistory(createScenarioHistory(newDraft));
    setProgramMixItems(newDraft.programMix);
    setLayoutDraft(newDraft.layout);
    setValuationAssumptions(newDraft.valuationAssumptions);
    setLandownerCustomOverride(newDraft.customOffer);
  }, [scenarios, activeScenario]);

  const handleSelectScenario = useCallback((scenarioId: string) => {
    const target = scenarios.find((s) => s.id === scenarioId);
    if (!target) return;
    setActiveScenarioId(scenarioId);
    setScenarioHistory(createScenarioHistory(target));
    setProgramMixItems(target.programMix);
    setLayoutDraft(target.layout);
    setValuationAssumptions(target.valuationAssumptions);
    setLandownerCustomOverride(target.customOffer);
  }, [scenarios]);

  const handleDeleteScenario = useCallback((scenarioId: string) => {
    if (scenarios.length <= 1) return;
    const remaining = scenarios.filter((s) => s.id !== scenarioId);
    setScenarios(remaining);
    if (activeScenarioId === scenarioId) {
      const nextActive = remaining[0];
      setActiveScenarioId(nextActive.id);
      setScenarioHistory(createScenarioHistory(nextActive));
      setProgramMixItems(nextActive.programMix);
      setLayoutDraft(nextActive.layout);
      setValuationAssumptions(nextActive.valuationAssumptions);
      setLandownerCustomOverride(nextActive.customOffer);
    }
  }, [scenarios, activeScenarioId]);


  /**
   * PLATFORMDAN BAGIMSIZ OVERLAY'LER — tek tanim, iki dalda da render edilir.
   *
   * Bu sayfa mobilde erken donup asagidaki masaustu agacini TAMAMEN atliyor.
   * Bir overlay yalnizca masaustu dalina konursa mobilde sessizce olur: buton
   * state'i set eder, o state'i okuyan hicbir JSX render edilmez, hata da
   * verilmez. `AuthModal` bu tuzagi bir kez yasadi; `ParcelModal` ayni tuzaga
   * yeniden dustu (mobilde "Haritadan parsel sec" hicbir sey yapmiyordu).
   *
   * Yeni bir modal/overlay eklenecekse YERI BURASI. Iki dala ayri ayri
   * eklenmemeli — bu blok tam olarak o hatayi imkansiz kilmak icin var.
   * Bekcisi: `page.test.tsx` her iki viewport'ta da modali aciyor.
   */
  const ortakKatmanlar = (
    <>
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        message="Rapor kaydetmek ve özel finansal modellemelerine panelinden ulaşabilmek için lütfen giriş yap."
      />
      <ParcelVerificationSheet
        key={isParcelModalOpen ? 'open' : 'closed'}
        isOpen={isParcelModalOpen}
        onClose={() => setIsParcelModalOpen(false)}
        onConfirm={handleParcelConfirm}
      />
      <StudioSaveDialog
        isOpen={showSaveDialog}
        onClose={() => setShowSaveDialog(false)}
        currentSnapshot={activeScenarioSnapshot}
        scenarioName={activeScenario.name}
        savedScenarioId={savedScenarioId}
        savedScenarioVersionNumber={savedScenarioVersionNumber}
        onSaveSuccess={handleSaveSuccess}
      />
      <StudioScenarioLibrary
        isOpen={showScenarioLibrary}
        onClose={() => setShowScenarioLibrary(false)}
        currentScenarioId={savedScenarioId}
        onLoadScenarioVersion={handleLoadScenarioVersion}
      />
      <ShareProposalDialog
        isOpen={showShareDialog}
        onClose={() => setShowShareDialog(false)}
        scenarioId={savedScenarioId}
        versionNumber={savedScenarioVersionNumber}
        scenarioName={activeScenario.name}
        viewModel={activeProposalViewModel}
      />
    </>
  );

  // Viewport henuz olculmedi: SSR ve ilk client render'i BURAYA duser, ikisi de
  // ayni ciktiyi urettigi icin hydration uyusmazligi olusmaz. Yanlis arayuzu
  // basip sonra degistirmek yerine notr bir iskelet gosterilir.
  if (isDesktopViewport === null) {
    return <div className={styles.viewportIskelet} aria-busy="true" aria-live="polite" />;
  }

  // Girdi yigini (spec 2026-12-06): hero + 5 cip + tek panel + Arsa Payi.
  // Mobil ve masaustu AYNI sozlesmeyi kullanir.
  const girdi: Omit<HesaplaGirdiProps, 'onParselDogrulaAc' | 'onAyarlarAc'> = {
    parcelContext,
    builderProfit,
    onBuilderProfit: setBuilderProfit,
    profitLevels,
    arsaAlani,
    // Elle girilen pozitif alan "hesaba kat"i acar (anahtar mobilde gorunmez);
    // bos/0 ise mevcut anahtar durumu korunur.
    onArsaAlani: (v: number) => {
      setArsaAlani(v > 0 ? v : 0);
      if (v > 0) setIsAaEnabled(true);
    },
    apartmentSize, onApartmentSize: handleApartmentSizeChange,
    globalUnitPrice, birimMaliyetKaynagi,
    onBirimMaliyet: handleGlobalUnitPriceChange,
    // Sinif duragi P'yi (kaynak 'sinif') VE luxTier'i ayarlar. Mobilde luxLevel=1
    // oldugundan (yukarida) gosterilen ₺/m² = motorun P'si; luxTier yalniz
    // masaustu/rapor etiketi icin saklanir (spec 2026-12-06 "Uygulama notu").
    onSinifFiyati: (v: number) => birimFiyatAyarla(v, { tur: 'sinif' }),
    luxTier, onLuxTier: setLuxTier,
    riskLevel, riskLevels, onRiskLevel: handleRiskLevel, riskKaynagi,
    iksaMode, onIksaMode: setIksaMode,
    iksaPercentage, onIksaPercentage: setIksaPercentage,
    iksaManualTL, onIksaManualTL: setIksaManualTL,
    landShareRatio, onLandShareRatio: setLandShareRatio,
    minDaireFiyati: sonucDegeri(result?.FD_total),
    arsaPayiYuzde: Math.round(gosterilenArsaPayi),
    // 2026-07-24 invariantı: daire sayisi modunda arsa payi turetilir, mobilde salt-okunur.
    arsaPayiSaltOkunur: isApartmentCountEnabled ? Math.round(gosterilenArsaPayi) : null,
    // Fiyat servisi baglanana dek yalniz normal/bos uretilir (spec "Fiyat servisi").
    heroDurum: hasEnoughDataForResult ? 'normal' : 'bos',
    piyasaFiyati: marketPriceNum > 0 ? marketPriceNum : null,
    // Servis yok: piyasa fiyatinin tek kaynagi kullanicinin kendi girisi.
    piyasaElleGirildi: marketPriceNum > 0,
    // PiyasaAlani (Gelismis ayarlar) ile AYNI bicim: "8.000.000".
    onPiyasaFiyati: (v: number | null) => setManualMarketPrice(v == null ? '' : formatTRThousands(String(v))),
    limitler: hesaplaLimitleri,
    onKaydet: handleSaveReport,
    kaydediliyor: isSaving,
    onPaylas: async () => {
      if (!result || apartmentSize === null || globalUnitPrice === null) return;
      const sonuc = await metniPaylas(paylasimMetni({
        fiyat: result.FD_total,
        daireM2: apartmentSize,
        arsaPayiYuzde: Math.round(gosterilenArsaPayi),
        birimMaliyet: globalUnitPrice,
      }));
      if (sonuc === 'kopyalandi') bildirimGoster({ tip: 'basari', baslik: 'Özet kopyalandı', aciklama: 'İstediğin yere yapıştırabilirsin.' });
      if (sonuc === 'hata') bildirimGoster({ tip: 'hata', baslik: 'Paylaşılamadı', aciklama: 'Tarayıcın paylaşıma izin vermiyor.' });
    },
  };

  // Mobil dal: yeni "Premium Liquid Glass" ekranina devreder (spec 2026-07-28).
  if (!isDesktopViewport) {
    return (
      <>
        <HesaplaMobile
          result={result}
          yapiKutlesi={{
            katSayisi: studioBuildingMass?.floorCount ?? null,
            daireSayisi: isApartmentCountEnabled ? totalApartments : null,
            parselDogrulandi: !!verifiedStudioPolygon,
          }}
          onSonucDetayiAc={() => setMobilSonucDetayiAcik(true)}
          onTeklifAc={() => setMobilLandownerOfferAcik(true)}
          onAyarlarAc={() => setMobilAyarlarAcik(true)}
          sonucDetayiAcik={mobilSonucDetayiAcik}
          sonucDetayi={{
            analiz: { result, baseInput: chartBaseInput, marketPrice: marketPriceNum },
            onKapat: () => setMobilSonucDetayiAcik(false),
          }}
          studioAcik={mobilStudioAcik}
          studio={{
            mass: studioBuildingMass,
            warnings: studioWarnings,
            geometrySource: verifiedStudioPolygon ? 'TKGM doğrulanmış parsel sınırı' : result ? 'Demo parsel sınırı' : 'Parsel geometrisi bekleniyor',
            geometryStatus: verifiedStudioPolygon ? 'verified' : result ? 'demo' : 'missing',
            constructionAreaSource: studioMassingInput.grossConstructionAreaSource === 'authoritative'
              ? 'Otoriter inşaat alanı verisi'
              : 'Daire adedi x ortalama daire m² varsayımı (tahmini)',
            constructionAreaEstimated: studioMassingInput.grossConstructionAreaSource !== 'authoritative',
            programMixItems,
            programBands,
            layoutDraft: effectiveLayoutDraft,
            onKapat: () => setMobilStudioAcik(false),
          }}
          studioHubAcik={mobilStudioHubAcik}
          onStudioHubKapat={() => setMobilStudioHubAcik(false)}
          onYerlesimAc={() => setMobilStudio2DAcik(true)}
          onProgramAc={() => setMobilProgramMixAcik(true)}
          on3DAc={() => setMobilStudioAcik(true)}
          onSenaryolarAc={() => setMobilStudioScenarioAcik(true)}
          programMixAcik={mobilProgramMixAcik}
          programMix={{
            items: programMixItems,
            onItemsChange: handleProgramMixChange,
            availableAreaM2: studioBuildingMass?.grossConstructionAreaM2 ?? null,
            hasGeometry: !!studioBuildingMass,
            layoutRequiresRecalculation,
            onKapat: () => setMobilProgramMixAcik(false),
          }}
          landownerOfferAcik={mobilLandownerOfferAcik}
          landownerOffer={{
            shareRatio: gosterilenArsaPayi / 100,
            totalUnitCount: totalApartments,
            valuationAssumptions,
            onValuationAssumptionsChange: handleValuationAssumptionsChange,
            averageUnitAreaM2: apartmentSize ?? undefined,
            customOverride: landownerCustomOverride,
            onCustomOverrideChange: handleCustomOverrideChange,
            programMixItems,
            onKapat: () => setMobilLandownerOfferAcik(false),
          }}
          studio2DAcik={mobilStudio2DAcik}
          studio2D={{
            parcelPolygon: studioBuildingMass?.footprint ?? null,
            mass: studioBuildingMass,
            layoutDraft: effectiveLayoutDraft,
            programBands,
            onLayoutDraftChange: handleLayoutDraftChange,
            onParcelEkleClick: () => setIsParcelModalOpen(true),
            onKapat: () => setMobilStudio2DAcik(false),
          }}
          studioScenarioAcik={mobilStudioScenarioAcik}
          studioScenario={{
            activeScenario,
            allScenarios: scenarios,
            canUndo: canUndo(scenarioHistory),
            canRedo: canRedo(scenarioHistory),
            isDirty,
            needsRebalance,
            historyEntries,
            comparisonRows: scenarioComparisonResult.rows,
            canAddMore: scenarioComparisonResult.canAddMore,
            onUndo: handleUndo,
            onRedo: handleRedo,
            onNameChange: handleScenarioNameChange,
            onAddAlternative: handleAddAlternative,
            onSelectScenario: handleSelectScenario,
            onDeleteScenario: handleDeleteScenario,
            onSaveClick: handleOpenSaveDialog,
            onLibraryClick: handleOpenLibrary,
            onShareClick: handleOpenShareDialog,
            onPdfClick: handleDownloadStudioPdf,
            savedScenarioId,
            savedScenarioVersionNumber,
            onRebalanceClick: () => {
              setMobilLandownerOfferAcik(true);
              setMobilStudioScenarioAcik(false);
            },
            onKapat: () => setMobilStudioScenarioAcik(false),
          }}
          onParselDogrulaAc={() => setIsParcelModalOpen(true)}
          girdi={girdi}
          savedScenarios={savedScenarios}
          onAddScenario={handleAddScenario}
          onRemoveScenario={handleRemoveScenario}
          hasResult={!!result}
          karsilastirmaAcik={mobilKarsilastirmaAcik}
          onKarsilastirmaAc={() => setMobilKarsilastirmaAcik(true)}
          onKarsilastirmaKapat={() => setMobilKarsilastirmaAcik(false)}
          onShareRequest={handleShareScenarios}
        />

        <GelismisAyarlarSheet
          open={mobilAyarlarAcik}
          onClose={() => setMobilAyarlarAcik(false)}
          // Yalnızca yaprağın GÖSTERDİĞİ alan (kâr) sıfırlanır. Risk, iksa, piyasa
          // fiyatı, daire sayısı ve arsa alanı kendi panellerinde düzenlenir;
          // burada sıfırlamak görünmeyen bir ekranı sessizce yeniden yazardı (A1 I4).
          onSifirla={() => setBuilderProfit(AYAR_VARSAYILANLARI.builderProfit)}
          builderProfit={builderProfit} setBuilderProfit={setBuilderProfit}
          profitLevels={profitLevels}
        />

        {ortakKatmanlar}
      </>
    );
  }

  const detayiAcKapat = () => {
    const acilacak = !masaustuDetayAcik;
    setMasaustuDetayAcik(acilacak);
    if (acilacak) {
      requestAnimationFrame(() => {
        document.getElementById('masaustu-detay')?.scrollIntoView?.({ behavior: 'smooth' });
      });
    }
  };

  // Masaüstü = mobil mantık (2026-12-12): aynı parçalar, iki sütun.
  return (
    <div className={styles.container}>
      <header className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>Arsa payını ve minimum daire fiyatını hesapla</h1>
          <p className={styles.pageSub}>Girdilerini düzenle, sonuç anında güncellensin. Sayılar deterministik motordan gelir.</p>
        </div>
        <div className={styles.pageActions}>
          <Button variant="secondary" onClick={() => window.location.assign('/hesapla')}>+ Yeni hesaplama</Button>
        </div>
      </header>

      <HesaplaGirdi
        {...girdi}
        genis
        result={result}
        onParselDogrulaAc={() => setIsParcelModalOpen(true)}
        onSonucDetayiAc={detayiAcKapat}
        onPdfIndir={handlePdfDownload}
        pdfHazirlaniyor={raporIndiriliyor}
      />

      {masaustuDetayAcik && (
        <div id="masaustu-detay" className={styles.masaustuDetay}>
          <HesapOzetiPaneli
            result={result}
            hasEnoughDataForResult={hasEnoughDataForResult}
            chartBaseInput={chartBaseInput}
            marketPriceNum={marketPriceNum}
          />
        </div>
      )}

      {ortakKatmanlar}
    </div>
  );
}






