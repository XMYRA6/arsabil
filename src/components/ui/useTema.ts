"use client";

import { useCallback, useSyncExternalStore } from 'react';

export type Tema = 'light' | 'dark';
export type TemaSecimi = Tema | 'system';

const ANAHTAR = 'arsabil-theme';
const OLAY = 'arsabil-theme-change';
export const CIHAZ_KOYU = '(prefers-color-scheme: dark)';

/** Kayıtlı seçim; kayıt yoksa ya da bozuksa `light`. */
export function secimOku(): TemaSecimi {
    try {
        const ham = localStorage.getItem(ANAHTAR);
        return ham === 'dark' || ham === 'system' ? ham : 'light';
    } catch {
        return 'light';
    }
}

export function temaCoz(secim: TemaSecimi): Tema {
    if (secim !== 'system') return secim;
    return window.matchMedia?.(CIHAZ_KOYU).matches ? 'dark' : 'light';
}

/** Çözülmüş temayı `<html>`e yazar ve aynı sekmedeki kullanıcılara bildirir. */
export function temaUygula(secim: TemaSecimi) {
    document.documentElement.setAttribute('data-theme', temaCoz(secim));
    window.dispatchEvent(new Event(OLAY));
}

function oku(): Tema {
    if (typeof document === 'undefined') return 'light';
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

function abone(cb: () => void) {
    window.addEventListener(OLAY, cb);
    return () => window.removeEventListener(OLAY, cb);
}

function ayarla(secim: TemaSecimi) {
    try { localStorage.setItem(ANAHTAR, secim); } catch { /* gizli sekme vb. */ }
    temaUygula(secim);
}

/**
 * Tema tercihi (giriş yapmış kullanıcı için hesap menüsü / profil). Gerçek kaynak
 * `<html data-theme>`; ilk değer `layout.tsx`teki eşzamanlı betikten gelir.
 * Seçim `localStorage` ("arsabil-theme") içinde saklanır ve aynı sekmedeki tüm
 * kullanıcılara bildirilir. Dönen değer her zaman çözülmüş temadır.
 */
export function useTema(): [Tema, (t: TemaSecimi) => void] {
    const tema = useSyncExternalStore(abone, oku, () => 'light' as Tema);
    return [tema, useCallback(ayarla, [])];
}

/** Ayarlar'daki Sistem / Açık / Koyu seçimi (çözülmemiş). */
export function useTemaSecimi(): [TemaSecimi, (s: TemaSecimi) => void] {
    const secim = useSyncExternalStore(abone, secimOku, () => 'light' as TemaSecimi);
    return [secim, useCallback(ayarla, [])];
}
