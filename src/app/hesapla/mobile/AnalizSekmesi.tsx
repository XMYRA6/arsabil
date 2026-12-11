"use client";

import { useMemo, useState } from 'react';
import { CalculatorEngineV2 } from '@/lib/calculator/engine_v2';
import type { CalculationInput, CalculationOutput } from '@/lib/calculator/engine_v2';
import { calculateCashFlow } from '@/lib/finance/engine';
import styles from './sonucDetay.module.css';

export type AnalizSekmesiProps = {
    result: CalculationOutput | null;
    /** Grafiklerin ortak girdisi — `page.tsx`te TEK yerde kuruluyor. */
    baseInput: CalculationInput;
    /** Piyasa daire fiyatı (0 = girilmemiş). */
    marketPrice: number;
};

const sayi = (n: number) => Math.round(n).toLocaleString('tr-TR');
const virgul = (n: number, d = 1) => n.toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d });

/** 8.964.000 → "8,96 milyon ₺"; 850.000 → "850 bin ₺". Okunur, kısaltmasız. */
function kisa(n: number): string {
    const a = Math.abs(n);
    const isaret = n < 0 ? '−' : '';
    if (a >= 1_000_000) return `${isaret}${virgul(a / 1_000_000, 2)} milyon ₺`;
    if (a >= 1_000) return `${isaret}${sayi(a / 1_000)} bin ₺`;
    return `${isaret}${sayi(a)} ₺`;
}

/**
 * "Kâr ve getiri analizi". Her bölüm tek bir soruyu düz cümleyle yanıtlar;
 * grafik yalnız cümleyi gösterir. Motor çıktısından başka hesap yoktur.
 */
export function AnalizSekmesi({ result, baseInput, marketPrice }: AnalizSekmesiProps) {
    if (!result) {
        return (
            <section className={styles.bos}>
                <p className={styles.bosMetin}>
                    Hesap sonucu oluşunca grafikler burada görünecek. Girdileri
                    tamamlayıp sonucun hesaplanmasını bekle.
                </p>
            </section>
        );
    }

    return (
        <div className={styles.grafikGovde}>
            <KarBolumu result={result} marketPrice={marketPrice} />
            <PayBolumu result={result} baseInput={baseInput} />
            {result.x_max != null && <MaksPayBolumu xMax={result.x_max} />}
            <GetiriBolumu result={result} />
        </div>
    );
}

function Bolum({ baslik, soru, children }: { baslik: string; soru: string; children: React.ReactNode }) {
    return (
        <section className={styles.grafikKart} role="group" aria-label={baslik}>
            <h3 className={styles.bolumBaslik}>{baslik}</h3>
            <p className={styles.bolumSoru}>{soru}</p>
            {children}
        </section>
    );
}

function KarBolumu({ result, marketPrice }: { result: CalculationOutput; marketPrice: number }) {
    const kar = result.FD_total - result.M;
    const karYuzde = result.M > 0 ? (kar / result.M) * 100 : 0;
    const fark = marketPrice > 0 ? (result.FD_total / marketPrice - 1) * 100 : null;
    return (
        <Bolum baslik="Müteahhit ne kazanır?" soru="Satış fiyatı ile maliyet arasındaki fark.">
            <div className={styles.buyuk}>{kisa(kar)}</div>
            <p className={styles.cumle}>
                Maliyet {kisa(result.M)}, satış {kisa(result.FD_total)}. Kâr, maliyetin <b>%{virgul(karYuzde, 0)}</b>’i.
            </p>
            <p className={styles.cumle}>
                Daire fiyatı <b>{kisa(result.M)}</b>’nin altına inerse müteahhit zarar eder.
            </p>
            {fark !== null && (
                <p className={styles.cumle}>
                    Piyasa fiyatı {kisa(marketPrice)}: bu hesap piyasadan{' '}
                    <b>%{virgul(Math.abs(fark), 0)} {fark <= 0 ? 'ucuz' : 'pahalı'}</b>.
                </p>
            )}
        </Bolum>
    );
}

function PayBolumu({ result, baseInput }: { result: CalculationOutput; baseInput: CalculationInput }) {
    const nokta = useMemo(() => {
        const out: { x: number; fd: number }[] = [];
        for (let p = 10; p <= 50; p += 2) {
            out.push({ x: p, fd: CalculatorEngineV2.calculate({ ...baseInput, x: p / 100 }).FD_total });
        }
        return out;
    }, [baseInput]);

    const mevcut = Math.round(baseInput.x * 100);
    const al = (p: number) => CalculatorEngineV2.calculate({ ...baseInput, x: Math.min(0.5, Math.max(0.1, p / 100)) }).FD_total;
    const dusuk = Math.max(10, mevcut - 5);
    const yuksek = Math.min(50, mevcut + 5);

    const W = 300, H = 120, pl = 8, pr = 8, pt = 14, pb = 8;
    const min = Math.min(...nokta.map(n => n.fd));
    const max = Math.max(...nokta.map(n => n.fd));
    const aralik = max - min || 1;
    const px = (p: number) => pl + ((p - 10) / 40) * (W - pl - pr);
    const py = (fd: number) => pt + (H - pt - pb) - ((fd - min) / aralik) * (H - pt - pb);
    const yol = nokta.map((n, i) => `${i ? 'L' : 'M'}${px(n.x).toFixed(1)},${py(n.fd).toFixed(1)}`).join(' ');
    const cx = px(Math.min(50, Math.max(10, mevcut)));
    const cy = py(result.FD_total);

    return (
        <Bolum baslik="Arsa payı fiyatı nasıl değiştirir?" soru="Arsa sahibine verilen pay arttıkça daireler pahalanır.">
            <p className={styles.cumle}>
                Arsa payı <b>%{dusuk}</b> olsa {kisa(al(dusuk))}, <b>%{yuksek}</b> olsa {kisa(al(yuksek))}. Şu an{' '}
                <b>%{mevcut}</b> ile {kisa(result.FD_total)}.
            </p>
            <svg viewBox={`0 0 ${W} ${H}`} className={styles.cizim} role="img"
                aria-label={`Arsa payı %10’dan %50’ye çıkarken daire fiyatı ${kisa(min)} ile ${kisa(max)} arasında değişir`}>
                <path d={yol} className={styles.cizgi} />
                <line x1={cx} x2={cx} y1={cy} y2={H - pb} className={styles.kilavuz} />
                <circle cx={cx} cy={cy} r="5" className={styles.nokta} />
            </svg>
            <div className={styles.eksen}>
                <span>%10 pay</span>
                <span>Şu an %{mevcut}</span>
                <span>%50 pay</span>
            </div>
        </Bolum>
    );
}

function MaksPayBolumu({ xMax }: { xMax: number }) {
    return (
        <Bolum baslik="En fazla ne kadar pay verilebilir?" soru="Müteahhit hedef kârını kaybetmeden verebileceği en yüksek arsa payı.">
            {xMax >= 0 ? (
                <>
                    <div className={styles.buyuk}>%{xMax * 100 >= 100 ? '100' : (xMax * 100).toFixed(1)}</div>
                    <p className={styles.cumle}>Kâr hedefini koruyarak verilebilecek en yüksek pay</p>
                </>
            ) : (
                <p className={styles.cumle}>
                    Bu birim maliyet ve kâr hedefiyle, girilen piyasa fiyatında proje mümkün değil (maliyet piyasa
                    fiyatını aşıyor).
                </p>
            )}
        </Bolum>
    );
}

function GetiriBolumu({ result }: { result: CalculationOutput }) {
    const [insaat, setInsaat] = useState(18);
    const [satis, setSatis] = useState(12);
    const [iskonto, setIskonto] = useState(25);
    const f = useMemo(
        () =>
            calculateCashFlow({
                totalInvestment: result.M,
                totalRevenue: result.FD_total,
                constructionMonths: insaat,
                sellingMonths: satis,
                discountRate: iskonto,
            }),
        [result.M, result.FD_total, insaat, satis, iskonto],
    );
    const toplamAy = f.cashFlows.length;
    const geriDondu = (f.cashFlows[f.paybackMonth - 1]?.cumulative ?? -1) >= 0;

    const W = 300, H = 110, pt = 8, pb = 8;
    const maxC = Math.max(...f.cashFlows.map(c => c.cumulative), 0);
    const minC = Math.min(...f.cashFlows.map(c => c.cumulative), 0);
    const ar = maxC - minC || 1;
    const px = (i: number) => (i / Math.max(toplamAy - 1, 1)) * W;
    const py = (v: number) => pt + (H - pt - pb) - ((v - minC) / ar) * (H - pt - pb);
    const yol = f.cashFlows.map((c, i) => `${i ? 'L' : 'M'}${px(i).toFixed(1)},${py(c.cumulative).toFixed(1)}`).join(' ');

    return (
        <Bolum baslik="Yatırım ne zaman geri döner?" soru="Proje süresince kasadaki toplam para.">
            <div className={styles.uclu}>
                <div><b>{kisa(f.netProfit)}</b><span>net kazanç</span></div>
                <div><b>{geriDondu ? `${f.paybackMonth}. ay` : 'Dönmüyor'}</b><span>yatırım geri döner</span></div>
                <div><b>%{virgul(f.roi, 0)}</b><span>yatırıma göre kazanç</span></div>
            </div>
            <p className={styles.cumle}>
                Çizgi sıfırın altındayken müteahhit cebinden harcıyor; sıfırı geçince yatırımını geri almış olur.
            </p>
            <svg viewBox={`0 0 ${W} ${H}`} className={styles.cizim} role="img" aria-label="Zaman içinde kasadaki toplam para">
                <line x1="0" x2={W} y1={py(0)} y2={py(0)} className={styles.sifir} />
                <path d={yol} className={styles.cizgi} />
            </svg>
            <div className={styles.eksen}><span>1. ay</span><span>{toplamAy}. ay</span></div>

            <details className={styles.varsayim}>
                <summary>Süre ve faiz varsayımları</summary>
                <Surgu etiket="İnşaat süresi" deger={`${insaat} ay`} min={6} max={36} v={insaat} set={setInsaat} />
                <Surgu etiket="Satış süresi" deger={`${satis} ay`} min={3} max={24} v={satis} set={setSatis} />
                <Surgu etiket="Paranın yıllık değer kaybı (enflasyon/faiz)" deger={`%${iskonto}`} min={5} max={60} v={iskonto} set={setIskonto} />
                <p className={styles.cumle}>
                    Bu oranla bugünkü değerle kazanç: <b>{kisa(f.npv)}</b>.
                </p>
            </details>
        </Bolum>
    );
}

function Surgu({ etiket, deger, min, max, v, set }: {
    etiket: string; deger: string; min: number; max: number; v: number; set: (n: number) => void
}) {
    return (
        <label className={styles.surgu}>
            <span>{etiket}<b>{deger}</b></span>
            <input type="range" min={min} max={max} value={v} onChange={e => set(Number(e.target.value))} />
        </label>
    );
}
