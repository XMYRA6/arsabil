"use client";

import { BottomSheet } from '@/components/mobile/BottomSheet';
import type { RiskCostProps } from '../AdvancedSettingsSections';
import { KarHedefiAlani } from './AyarAlanlari';
import styles from './mobile.module.css';

export type GelismisAyarlarSheetProps =
    & Pick<RiskCostProps, 'builderProfit' | 'setBuilderProfit' | 'profitLevels'>
    & {
        open: boolean;
        onClose: () => void;
        onSifirla: () => void;
    };

/**
 * Müteahhit kârı yaprağı (mobil). 2026-12-08'e kadar "Gelişmiş ayarlar" adıyla
 * kâr + piyasa fiyatı taşıyordu; piyasa fiyatı Konum panelindeki "Piyasa fiyatı
 * ekle" ile AYNI değeri yazdığı için buradan çıktı. Kâr fiyatı doğrudan çarptığı
 * (FD = M × K) için girdi kartındaki satır artık güncel değeri gösterir; bu
 * yaprak yalnızca onu değiştirir.
 *
 * Değişiklik anında uygulanır; alt düğme yalnızca kapatır ("Bitti").
 * Sıfırla yalnızca bu yaprağın GÖSTERDİĞİ alanı sıfırlar (A1 I4 ilkesi).
 * State `page.tsx`ten prop olarak gelir; burada kopyalanmaz.
 */
export function GelismisAyarlarSheet({ open, onClose, onSifirla, ...alanlar }: GelismisAyarlarSheetProps) {
    return (
        <BottomSheet open={open} onClose={onClose} title="Müteahhit kârı" showCloseButton keepGrabber>
            <div className={styles.ayarlarGovde}>
                <section className={styles.ayarBolum} role="group" aria-label="Müteahhit kârı">
                    <KarHedefiAlani
                        builderProfit={alanlar.builderProfit}
                        setBuilderProfit={alanlar.setBuilderProfit}
                        profitLevels={alanlar.profitLevels}
                    />
                </section>
            </div>
            <footer className={styles.ayarlarAyak}>
                <button
                    type="button"
                    className={styles.ayarlarSifirla}
                    aria-label="Kârı varsayılana sıfırla"
                    onClick={onSifirla}
                >
                    Sıfırla
                </button>
                <button type="button" className={styles.ayarlarUygula} onClick={onClose}>
                    Bitti
                </button>
            </footer>
        </BottomSheet>
    );
}
