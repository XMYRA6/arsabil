"use client";

import { useLayoutEffect } from 'react';
import { CIHAZ_KOYU, secimOku, temaUygula } from './useTema';

/**
 * `notFound()` gibi durumlarda Next kök düzeni istemcide yeniden çizer; bu sırada
 * <head> içindeki tema betiği çalışmaz ve React `data-theme="light"` değerini geri yazar
 * (kayıtlı tercih koyuysa 404/geçersiz-bağlantı sayfaları açık kalıyordu).
 * Bu bileşen her bağlanışta kayıtlı tercihi yeniden uygular; kayıt yoksa dokunmaz.
 * "Sistem" seçiliyken cihaz temasındaki değişimi de tek burada dinlenir.
 */
export function TemaKoru() {
    useLayoutEffect(() => {
        const uygula = () => {
            try {
                if (localStorage.getItem('arsabil-theme') !== null) temaUygula(secimOku());
            } catch { /* gizli sekme vb. */ }
        };
        uygula();
        const mql = window.matchMedia?.(CIHAZ_KOYU);
        const degisti = () => { if (secimOku() === 'system') temaUygula('system'); };
        mql?.addEventListener('change', degisti);
        return () => mql?.removeEventListener('change', degisti);
    }, []);
    return null;
}
