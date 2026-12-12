"use client";

import React, { useState, useMemo } from 'react';
import { calculateCashFlow, calculateLoan, FinancialResult, LoanResult } from '@/lib/finance/engine';

interface Props {
    totalInvestment: number;  // M (toplam maliyet)
    totalRevenue: number;     // Sd × FD veya FD
}

export const FinancialDashboard: React.FC<Props> = ({ totalInvestment, totalRevenue }) => {
    // Parametreler
    const [constructionMonths, setConstructionMonths] = useState(18);
    const [sellingMonths, setSellingMonths] = useState(12);
    const [discountRate, setDiscountRate] = useState(25); // % yıllık
    // Kredi
    const [useLoan, setUseLoan] = useState(false);
    const [loanPercent, setLoanPercent] = useState(50); // Yatırımın %'si
    const [loanRate, setLoanRate] = useState(42); // % yıllık
    const [loanTermMonths, setLoanTermMonths] = useState(36);
    const [loanType, setLoanType] = useState<'annuity' | 'equal'>('annuity');

    const financial = useMemo<FinancialResult>(() =>
        calculateCashFlow({
            totalInvestment,
            totalRevenue,
            constructionMonths,
            sellingMonths,
            discountRate,
        }),
        [totalInvestment, totalRevenue, constructionMonths, sellingMonths, discountRate]
    );

    const loan = useMemo<LoanResult | null>(() => {
        if (!useLoan) return null;
        return calculateLoan({
            principal: totalInvestment * (loanPercent / 100),
            annualRate: loanRate,
            termMonths: loanTermMonths,
            type: loanType,
        });
    }, [useLoan, totalInvestment, loanPercent, loanRate, loanTermMonths, loanType]);

    // İşaret yuvarlanmış değere bakar: "−₺0" yazılmaz.
    const yaz = (v: number, on: string, hane: number) => {
        const yuvarlak = Number(v.toFixed(hane));
        const metin = Math.abs(yuvarlak).toLocaleString('tr-TR', { minimumFractionDigits: hane, maximumFractionDigits: hane });
        return `${yuvarlak < 0 ? '−' : ''}${on}${metin}`;
    };
    const formatTL = (v: number) => yaz(v, '₺', 0);
    const formatPct = (v: number) => yaz(v, '%', 1);

    // Yarım liralık pay: eşit başa başta kayan nokta artığı "Dönmüyor" dedirtmesin.
    const geriDondu = (financial.cashFlows[financial.paybackMonth - 1]?.cumulative ?? -1) >= -0.5;

    const kutu = (etiket: string, deger: string, eksi = false) => (
        <div key={etiket} style={{ padding: '10px', borderRadius: '12px', background: 'var(--surface-2, transparent)', border: '1px solid var(--border)', textAlign: 'center', minWidth: 0 }}>
            <div style={{ fontSize: '0.7rem', color: 'var(--muted)', fontWeight: 600, marginBottom: '2px' }}>{etiket}</div>
            <div style={{ fontSize: '0.95rem', fontWeight: 700, fontVariantNumeric: 'tabular-nums', overflowWrap: 'anywhere', color: eksi ? 'var(--red)' : 'var(--val-color)' }}>{deger}</div>
        </div>
    );

    // SVG mini chart for cash flow
    const chartW = 380;
    const chartH = 120;
    const pad = { l: 50, r: 10, t: 10, b: 25 };
    const cW = chartW - pad.l - pad.r;
    const cH = chartH - pad.t - pad.b;

    const cfData = financial.cashFlows;
    const maxCum = Math.max(...cfData.map(c => c.cumulative), 0);
    const minCum = Math.min(...cfData.map(c => c.cumulative), 0);
    const cumRange = maxCum - minCum || 1;

    const toX = (i: number) => pad.l + (i / Math.max(cfData.length - 1, 1)) * cW;
    const toY = (v: number) => pad.t + cH - ((v - minCum) / cumRange) * cH;
    const zeroY = toY(0);

    const cumPath = cfData.map((c, i) => `${i === 0 ? 'M' : 'L'}${toX(i).toFixed(1)},${toY(c.cumulative).toFixed(1)}`).join(' ');

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h5 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--card-title)', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                Finansal Modelleme
            </h5>

            {/* Özet kutuları */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '8px' }}>
                {kutu('Net kâr', formatTL(financial.netProfit), Math.round(financial.netProfit) < 0)}
                {kutu('Yatırıma göre kazanç', formatPct(financial.roi), Number(financial.roi.toFixed(1)) < 0)}
                {kutu('Yıllık getiri', formatPct(financial.irr), Number(financial.irr.toFixed(1)) < 0)}
                {kutu('Bugünkü değerle kazanç', formatTL(financial.npv), Math.round(financial.npv) < 0)}
                {kutu('Yatırım geri döner', geriDondu ? `${financial.paybackMonth}. ay` : 'Dönmüyor', !geriDondu)}
            </div>

            {/* Nakit Akışı Grafiği */}
            <div>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--label-color)', marginBottom: '6px' }}>Kasadaki toplam para</div>
                <svg width="100%" viewBox={`0 0 ${chartW} ${chartH}`} style={{ overflow: 'visible' }}>
                    {/* Zero line */}
                    <line x1={pad.l} y1={zeroY} x2={chartW - pad.r} y2={zeroY} stroke="var(--border)" strokeWidth="0.5" strokeDasharray="4,3" />
                    <text x={pad.l - 5} y={zeroY + 3} fill="var(--muted)" fontSize="7" textAnchor="end">₺0</text>

                    {/* Line */}
                    <path d={cumPath} fill="none" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" />

                    {/* Labels */}
                    <text x={pad.l} y={chartH - 3} fill="var(--muted)" fontSize="7" fontWeight="600">1. ay</text>
                    <text x={chartW - pad.r} y={chartH - 3} fill="var(--muted)" fontSize="7" fontWeight="600" textAnchor="end">{cfData.length}. ay</text>

                    {/* End point */}
                    <circle cx={toX(cfData.length - 1)} cy={toY(cfData[cfData.length - 1]?.cumulative || 0)} r="4" fill="var(--primary)" stroke="var(--surface, white)" strokeWidth="1.5" />
                </svg>
            </div>

            {/* Parametreler */}
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '8px' }}>
                <div>
                    <label style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--muted)' }}>İnşaat Süresi</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <input type="range" min="6" max="36" value={constructionMonths} onChange={e => setConstructionMonths(Number(e.target.value))} style={{ flex: 1, minWidth: 0, accentColor: 'var(--primary)' }} />
                        <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--val-color)', minWidth: '35px' }}>{constructionMonths} ay</span>
                    </div>
                </div>
                <div>
                    <label style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--muted)' }}>Satış Süresi</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <input type="range" min="3" max="24" value={sellingMonths} onChange={e => setSellingMonths(Number(e.target.value))} style={{ flex: 1, minWidth: 0, accentColor: 'var(--primary)' }} />
                        <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--val-color)', minWidth: '35px' }}>{sellingMonths} ay</span>
                    </div>
                </div>
                <div style={{ gridColumn: '1/-1' }}>
                    <label style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--muted)' }}>Paranın yıllık değer kaybı</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <input type="range" min="5" max="60" value={discountRate} onChange={e => setDiscountRate(Number(e.target.value))} style={{ flex: 1, minWidth: 0, accentColor: 'var(--primary)' }} />
                        <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--val-color)', minWidth: '35px' }}>%{discountRate}</span>
                    </div>
                </div>
            </div>

            {/* Banka Kredisi */}
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--card-title)' }}>Banka Kredisi</span>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                        <input type="checkbox" checked={useLoan} onChange={e => setUseLoan(e.target.checked)} style={{ accentColor: 'var(--primary)' }} />
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--muted)' }}>Aktif</span>
                    </label>
                </div>

                {useLoan && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                            <div>
                                <label style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--muted)' }}>Kredi Oranı</label>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    <input type="range" min="10" max="100" value={loanPercent} onChange={e => setLoanPercent(Number(e.target.value))} style={{ flex: 1, accentColor: 'var(--primary)' }} />
                                    <span style={{ fontSize: '0.75rem', fontWeight: 800, minWidth: '30px' }}>%{loanPercent}</span>
                                </div>
                            </div>
                            <div>
                                <label style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--muted)' }}>Faiz (yıllık)</label>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    <input type="range" min="10" max="80" value={loanRate} onChange={e => setLoanRate(Number(e.target.value))} style={{ flex: 1, accentColor: 'var(--primary)' }} />
                                    <span style={{ fontSize: '0.75rem', fontWeight: 800, minWidth: '30px' }}>%{loanRate}</span>
                                </div>
                            </div>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                            <div>
                                <label style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--muted)' }}>Vade</label>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    <input type="range" min="6" max="120" step="6" value={loanTermMonths} onChange={e => setLoanTermMonths(Number(e.target.value))} style={{ flex: 1, accentColor: 'var(--primary)' }} />
                                    <span style={{ fontSize: '0.75rem', fontWeight: 800, minWidth: '35px' }}>{loanTermMonths} ay</span>
                                </div>
                            </div>
                            <div>
                                <label style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--muted)' }}>Taksit Tipi</label>
                                <div style={{ display: 'flex', gap: '4px' }}>
                                    {(['annuity', 'equal'] as const).map(t => (
                                        <button key={t} onClick={() => setLoanType(t)} style={{
                                            flex: 1,
                                            padding: '4px 6px',
                                            borderRadius: '8px',
                                            border: `1px solid ${loanType === t ? 'var(--primary)' : 'var(--border)'}`,
                                            background: loanType === t ? 'var(--primary)' : 'transparent',
                                            color: loanType === t ? 'white' : 'var(--text)',
                                            fontWeight: 700,
                                            fontSize: '0.7rem',
                                            cursor: 'pointer',
                                            fontFamily: 'inherit',
                                        }}>
                                            {t === 'annuity' ? 'Eşit Taksit' : 'Eşit Anapara'}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Loan Results */}
                        {loan && (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '6px', marginTop: '4px' }}>
                                {kutu('Aylık Taksit', formatTL(loan.monthlyPayment))}
                                {kutu('Toplam Faiz', formatTL(loan.totalInterest))}
                                {kutu('Faizin anaparaya oranı', formatPct(loan.effectiveRate))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};
