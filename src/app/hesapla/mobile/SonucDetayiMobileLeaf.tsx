"use client";

import { AnalizSekmesi, type AnalizSekmesiProps } from './AnalizSekmesi';
import styles from './sonucDetay.module.css';

export type SonucDetayiMobileLeafProps = {
    analiz: AnalizSekmesiProps;
};

/**
 * "Kâr ve getiri analizi" panelinin içeriği. Kalem dökümü burada tekrarlanmaz:
 * o, fiyatın altındaki "Hesap dökümü"nde. Başlık ve kapatma düğmesi paneli
 * açan `BottomSheet`indir.
 */
export function SonucDetayiMobileLeaf({ analiz }: SonucDetayiMobileLeafProps) {
    return (
        <div className={styles.panel}>
            <AnalizSekmesi {...analiz} />
        </div>
    );
}
