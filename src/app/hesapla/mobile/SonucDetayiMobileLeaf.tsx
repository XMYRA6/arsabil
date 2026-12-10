"use client";

import { HesapFisi } from '../HesapFisi';
import { AnalizSekmesi, type AnalizSekmesiProps } from './AnalizSekmesi';
import styles from './sonucDetay.module.css';

export type SonucDetayiMobileLeafProps = {
    analiz: AnalizSekmesiProps;
};

/**
 * "Hesap fişi ve grafikler" panelinin içeriği. Kalem dökümü burada
 * tekrarlanmaz: o, fiyatın altındaki "Hesap dökümü"nde. Başlık ve kapatma
 * düğmesi paneli açan `BottomSheet`indir.
 */
export function SonucDetayiMobileLeaf({ analiz }: SonucDetayiMobileLeafProps) {
    return (
        <div className={styles.panel}>
            <AnalizSekmesi {...analiz} />
            <section>
                <h3 className={styles.grafikBaslik}>Hesap fişi</h3>
                <HesapFisi result={analiz.result} />
            </section>
        </div>
    );
}
