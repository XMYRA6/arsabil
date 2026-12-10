"use client";

import { MobileScreen } from '@/components/mobile/MobileScreen';
import { BottomSheet } from '@/components/mobile/BottomSheet';
import { YapiKutlesiKarti, type YapiKutlesiKartiProps } from './YapiKutlesiKarti';
import { SenaryolarKarti } from './SenaryolarKarti';
import type { CalculationOutput } from '@/lib/calculator/engine_v2';
import { HesaplaGirdi, type HesaplaGirdiProps } from './HesaplaGirdi';
import { SonucDetayiMobileLeaf, type SonucDetayiMobileLeafProps } from './SonucDetayiMobileLeaf';
import { TasarimStudyosuHub } from './TasarimStudyosuHub';
import { SenaryoKarsilastirmaSekmesi } from './SenaryoKarsilastirmaSekmesi';
import { StudioMobileLeaf, type StudioMobileLeafProps } from './StudioMobileLeaf';
import { ProgramMixMobileLeaf, type ProgramMixMobileLeafProps } from './ProgramMixMobileLeaf';
import { LandownerOfferMobileLeaf, type LandownerOfferMobileLeafProps } from './LandownerOfferMobileLeaf';
import { Studio2DMobileLeaf, type Studio2DMobileLeafProps } from './Studio2DMobileLeaf';
import { StudioScenarioMobileLeaf, type StudioScenarioMobileLeafProps } from './StudioScenarioMobileLeaf';
import type { Scenario } from '@/components/ScenarioCompare';
import styles from './mobile.module.css';

export type HesaplaMobileProps = {
    /** Hero'daki hesap dökümü için motor çıktısı. */
    result: CalculationOutput | null;
    yapiKutlesi: Pick<YapiKutlesiKartiProps, 'katSayisi' | 'daireSayisi' | 'parselDogrulandi'>;
    /** Sonuç Detayı yaprağını açar (hesap dökümü > Grafikler ve hesap fişi). */
    onSonucDetayiAc: () => void;
    /** Arsa Sahibi Teklifi yaprağını açar (Yapı kütlesi kartı). */
    onTeklifAc: () => void;
    /** Hero + çipler + tek aktif panel + Arsa Payı (spec 2026-12-06). */
    girdi: Omit<HesaplaGirdiProps, 'onParselDogrulaAc' | 'onAyarlarAc' | 'result' | 'onSonucDetayiAc'>;
    /** Parsel doğrulama modalını açar */
    onParselDogrulaAc: () => void;
    /** "Sonuç Detayı" yaprağı açık mı — Hesap Fişi + Analiz birleşimi
        (2026-08-23 IA sadeleştirmesi). Durum `page.tsx`te yaşar. */
    sonucDetayiAcik: boolean;
    sonucDetayi: SonucDetayiMobileLeafProps & { onKapat: () => void };
    /** Hesap dokumundeki "Muteahhit kari" satiri `4f` yapragini acar —
        kar ayarina TEK kapi (spec K4/K5). */
    onAyarlarAc: () => void;
    /** Studio 3D onizleme derinlestirme yapragi acik mi. Bilinen bosluk
        kapatildi: oncesi Studio yalnizca masaustu dalinda kabloluydu. */
    studioAcik: boolean;
    studio: StudioMobileLeafProps;
    /** Program Dagilimi derinlestirme yapragi acik mi (Faz 2A Task 3). */
    programMixAcik: boolean;
    programMix: ProgramMixMobileLeafProps;
    /** Arsa Sahibi Teklifi derinlestirme yapragi acik mi (Faz 2B Task 3). */
    landownerOfferAcik: boolean;
    landownerOffer: LandownerOfferMobileLeafProps;
    /** 2D Yerleşim Tahtası derinlestirme yapragi acik mi (Faz 3A). */
    studio2DAcik: boolean;
    studio2D: Studio2DMobileLeafProps;
    /** Tasarım Senaryoları derinlestirme yapragi acik mi (Faz 3B). */
    studioScenarioAcik: boolean;
    studioScenario: StudioScenarioMobileLeafProps;
    /** "Tasarım Stüdyosu" iç-içe hub menüsü açık mı — hiçbir alt-yaprak
        (studioAcik/programMixAcik/studio2DAcik/studioScenarioAcik) açık
        DEĞİLKEN ve bu true iken görünür (2026-08-23 IA sadeleştirmesi). */
    studioHubAcik: boolean;
    onStudioHubKapat: () => void;
    /** Hub'ın 4 alt-butonunun açtığı yapraklar — `SonucKarti`'nin eski
        `onStudioAc`/`onProgramMixAc`/`onStudio2DAc`/`onStudioScenarioAc`
        callback'leriyle AYNI setter'lara (`page.tsx`te) bağlanır, yalnızca
        artık `SonucKarti` yerine `TasarimStudyosuHub`'tan çağrılırlar. */
    onYerlesimAc: () => void;
    onProgramAc: () => void;
    on3DAc: () => void;
    onSenaryolarAc: () => void;
    /** Masaustundeki savedScenarios ile AYNI state, page.tsx'ten prop olarak akar. */
    savedScenarios: Scenario[];
    onAddScenario: () => void;
    onRemoveScenario: (id: string) => void;
    /** `!!result` — Yapi kutlesi / Senaryolar kartlarinin etkinlik kosulu. */
    hasResult: boolean;
    /** Karsilastirma derinlestirme yapragi acik mi. Durum `page.tsx`te yasar. */
    karsilastirmaAcik: boolean;
    onKarsilastirmaAc: () => void;
    onKarsilastirmaKapat: () => void;
    onShareRequest: (ids: string[]) => Promise<string | null>;
};

/**
 * Mobil `/hesapla` ekraninin koku.
 *
 * State SAHIPLENMEZ — tum girdi/sonuc state'i `page.tsx`'te yasar, buraya
 * prop olarak gelir (bkz. plan mimari karari: masaustu JSX'e hic dokunmadan
 * mobil ekran kendi agacinda kurulur).
 */
export function HesaplaMobile({
    result,
    yapiKutlesi,
    onSonucDetayiAc,
    onTeklifAc,
    girdi,
    sonucDetayiAcik,
    sonucDetayi,
    onParselDogrulaAc,
    onAyarlarAc,
    studioAcik,
    studio,
    programMixAcik,
    programMix,
    landownerOfferAcik,
    landownerOffer,
    studio2DAcik,
    studio2D,
    studioScenarioAcik,
    studioScenario,
    studioHubAcik,
    onStudioHubKapat,
    onYerlesimAc,
    onProgramAc,
    on3DAc,
    onSenaryolarAc,
    savedScenarios,
    onAddScenario,
    onRemoveScenario,
    hasResult,
    karsilastirmaAcik,
    onKarsilastirmaAc,
    onKarsilastirmaKapat,
    onShareRequest,
}: HesaplaMobileProps) {
    return (
        /* `hasBottomNav={false}` BILEREK: bu sayfanin alt cubuk dolgusunu
           `SiteChrome.tsx` zaten `--mobile-nav-pb` ile <main>'e veriyor.
           Varsayilan `true` birakilsaydi dolgu IKI KEZ uygulanip ~180px olu
           kaydirma alani olusurdu. Dolgunun sahibi bu sayfa icin SiteChrome'dur.
           Sabit sonuc cubugu (SonucCubugu) kalkti; sonuc artik hero'da, bu
           yuzden `hasStickyCta` de yok (spec 2026-12-06, Yapi 1/7). */
        <MobileScreen hasBottomNav={false}>
            <div className={styles.hesaplaMobilKok}>
                {/* Gorunur baslik yok (spec Yapi 1): hero dogrudan ustte baslar. */}
                <h1 className="sr-only">Kat karşılığı hesaplama</h1>

                {studioScenarioAcik
                    ? <StudioScenarioMobileLeaf {...studioScenario} />
                    : studio2DAcik
                    ? <Studio2DMobileLeaf {...studio2D} />
                    : landownerOfferAcik
                    ? <LandownerOfferMobileLeaf {...landownerOffer} />
                    : programMixAcik
                    ? <ProgramMixMobileLeaf {...programMix} />
                    : studioAcik
                    ? <StudioMobileLeaf {...studio} />
                    : studioHubAcik
                    ? <TasarimStudyosuHub
                        onKapat={onStudioHubKapat}
                        onYerlesimAc={onYerlesimAc}
                        onProgramAc={onProgramAc}
                        on3DAc={on3DAc}
                        onSenaryolarAc={onSenaryolarAc}
                      />
                    : karsilastirmaAcik
                    ? <SenaryoKarsilastirmaSekmesi scenarios={savedScenarios} onKapat={onKarsilastirmaKapat} onShareRequest={onShareRequest} />
                    : (
                        <>
                            <HesaplaGirdi
                                {...girdi}
                                result={result}
                                onParselDogrulaAc={onParselDogrulaAc}
                                onAyarlarAc={onAyarlarAc}
                                onSonucDetayiAc={onSonucDetayiAc}
                            />
                            <YapiKutlesiKarti
                                hasResult={hasResult}
                                {...yapiKutlesi}
                                on2BPlan={onYerlesimAc}
                                onProgramAc={onProgramAc}
                                onTeklifAc={onTeklifAc}
                                onTasarimSenaryolariAc={onSenaryolarAc}
                            />
                            <SenaryolarKarti
                                senaryolar={savedScenarios}
                                onEkle={onAddScenario}
                                onKaldir={onRemoveScenario}
                                onKarsilastirAc={onKarsilastirmaAc}
                                hasResult={hasResult}
                            />
                        </>
                    )}
            </div>
            {/* Sayfanin USTUNE acilir: kapaninca fiyat ve acik dokum oldugu yerde durur. */}
            <BottomSheet open={sonucDetayiAcik} onClose={sonucDetayi.onKapat} title="Hesap fişi ve grafikler" showCloseButton keepGrabber>
                <SonucDetayiMobileLeaf analiz={sonucDetayi.analiz} />
            </BottomSheet>
        </MobileScreen>
    );
}
