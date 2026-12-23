"use client";

import { IconStar, IconStarFilled, IconTrash } from '@/components/icons';
import { useEffect, useState } from "react";
import styles from '../admin.module.css';
import { useTelefon } from '@/components/apple/useTelefon';
import { MotorListesi } from '../telefon/Motor';
import { Button } from "@/components/ui/Button";
import { VARSAYILAN_LIMITLER, limitleriBirlestir, type HesaplaLimitleri, type SinifDurak } from '@/app/hesapla/mobile/hesaplaLimitleri';

interface ProfitLevel {
    id: string;
    label: string;
    value: number;
    sortOrder: number;
    isDefault: boolean;
}

interface RiskLevel {
    id: string;
    label: string;
    value: number;
    sortOrder: number;
    isDefault: boolean;
}

export default function AdminSettings() {
    const telefon = useTelefon();
    if (telefon === null) return null;
    return telefon ? <MotorListesi /> : <AyarlarMasaustu />;
}

function AyarlarMasaustu() {
    // Hesapla mobil sınırları
    const [limitler, setLimitler] = useState<HesaplaLimitleri>(VARSAYILAN_LIMITLER);

    // Kalite Katsayıları
    const [qualityStandard, setQualityStandard] = useState(1.0);
    const [qualityMedium, setQualityMedium] = useState(1.2);
    const [qualityLux, setQualityLux] = useState(1.4);

    // Birim İnşaat Fiyatı (varsayılan)
    const [defaultUnitPrice, setDefaultUnitPrice] = useState(10000);

    // Müteahhit Kâr Katsayıları
    const [profitLevels, setProfitLevels] = useState<ProfitLevel[]>([]);
    const [profitLoading, setProfitLoading] = useState(true);

    // Risk Payı Katsayıları
    const [riskLevels, setRiskLevels] = useState<RiskLevel[]>([]);
    const [riskLoading, setRiskLoading] = useState(true);

    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    const fetchProfitLevels = async () => {
        setProfitLoading(true);
        try {
            const res = await fetch('/api/settings/profit-levels');
            const data = await res.json();
            if (Array.isArray(data)) {
                setProfitLevels(data);
            } else {
                console.error("Profit levels API did not return an array:", data);
            }
        } catch (error) {
            console.error("Kâr katsayıları getirilemedi:", error);
        } finally {
            setProfitLoading(false);
        }
    };

    const fetchRiskLevels = async () => {
        setRiskLoading(true);
        try {
            const res = await fetch('/api/settings/risk-levels');
            const data = await res.json();
            if (Array.isArray(data)) {
                setRiskLevels(data);
            } else {
                console.error("Risk levels API did not return an array:", data);
            }
        } catch (error) {
            console.error("Risk seviyeleri getirilemedi:", error);
        } finally {
            setRiskLoading(false);
        }
    };

    useEffect(() => {
        // Global ayarları çek
        fetch('/api/settings')
            .then(r => r.json())
            .then(data => {
                if (data.qualityStandard) setQualityStandard(data.qualityStandard);
                if (data.qualityMedium) setQualityMedium(data.qualityMedium);
                if (data.qualityLux) setQualityLux(data.qualityLux);
                if (data.defaultUnitPrice) setDefaultUnitPrice(data.defaultUnitPrice);
                setLimitler(limitleriBirlestir(data.hesaplaLimitleri));
            })
            .catch(console.error);

        // eslint-disable-next-line react-hooks/set-state-in-effect -- bileşen montajında ayar verisi çekiliyor; setState fetchProfitLevels/fetchRiskLevels içinde gerçekleşiyor
        fetchProfitLevels();
        fetchRiskLevels();
    }, []);

    const handleSave = async () => {
        setLoading(true);
        setMessage(null);
        try {
            const res = await fetch('/api/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    qualityStandard,
                    qualityMedium,
                    qualityLux,
                    defaultUnitPrice,
                    hesaplaLimitleri: limitler,
                }),
            });
            if (res.ok) {
                // Sunucu gecersiz araligi/duragi sessizce varsayilana cevirir; formu
                // KAYDEDILEN degerle esitle ki admin gercek kaydi gorsun (final review bulgu 4).
                const data = await res.json().catch(() => null);
                const kayitli = limitleriBirlestir(data?.settings?.hesaplaLimitleri ?? limitler);
                const gonderilen = { ...limitler, siniflar: [...limitler.siniflar].sort((a, b) => a.fiyat - b.fiyat) };
                setLimitler(kayitli);
                if (JSON.stringify(kayitli) !== JSON.stringify(gonderilen)) {
                    setMessage({
                        type: 'error',
                        text: 'Kaydedildi, ancak bazı geçersiz sınır veya durak değerleri varsayılana döndürüldü (ya da boş durak atıldı). Form kaydedilen değerlerle güncellendi; kontrol edin.',
                    });
                } else {
                    setMessage({ type: 'success', text: 'Ayarlar başarıyla güncellendi.' });
                }
            } else {
                const data = await res.json();
                setMessage({ type: 'error', text: data.message || 'Hata oluştu.' });
            }
        } catch {
            setMessage({ type: 'error', text: 'Sunucu hatası.' });
        } finally {
            setLoading(false);
        }
    };

    // === Kâr Katsayıları CRUD ===

    const handleProfitLevelChange = (index: number, field: keyof ProfitLevel, val: string | number | boolean) => {
        setProfitLevels(prev => {
            const updated = [...prev];
            if (field === 'isDefault' && val === true) {
                // Sadece bir tane varsayılan olabilir
                updated.forEach((l, i) => { updated[i] = { ...l, isDefault: i === index }; });
            } else {
                updated[index] = { ...updated[index], [field]: val };
            }
            return updated;
        });
    };

    const handleAddLevel = () => {
        const maxOrder = profitLevels.reduce((max, l) => Math.max(max, l.sortOrder), -1);
        setProfitLevels(prev => [...prev, {
            id: `new-${Date.now()}`,
            label: '',
            value: 1.0,
            sortOrder: maxOrder + 1,
            isDefault: false,
        }]);
    };

    const handleDeleteLevel = async (index: number) => {
        const level = profitLevels[index];

        if (profitLevels.length <= 1) {
            setMessage({ type: 'error', text: 'En az bir kâr katsayısı kalmalıdır.' });
            return;
        }

        // Yeni eklenen ama henüz kaydedilmemiş
        if (level.id.startsWith('new-')) {
            setProfitLevels(prev => prev.filter((_, i) => i !== index));
            return;
        }

        try {
            const res = await fetch('/api/settings/profit-levels', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: level.id }),
            });
            if (res.ok) {
                setProfitLevels(prev => prev.filter((_, i) => i !== index));
                setMessage({ type: 'success', text: `"${level.label}" silindi.` });
            } else {
                const data = await res.json();
                setMessage({ type: 'error', text: data.message || 'Silme hatası.' });
            }
        } catch {
            setMessage({ type: 'error', text: 'Silme sırasında hata oluştu.' });
        }
    };

    const handleSaveProfitLevels = async () => {
        setLoading(true);
        setMessage(null);
        try {
            // Yeni olanları ayrı ekle
            const newLevels = profitLevels.filter(l => l.id.startsWith('new-'));
            const existingLevels = profitLevels.filter(l => !l.id.startsWith('new-'));

            // Sıralamayı güncelle
            existingLevels.forEach((l, i) => { l.sortOrder = i; });

            // Mevcut olanları toplu güncelle
            if (existingLevels.length > 0) {
                const putRes = await fetch('/api/settings/profit-levels', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ levels: existingLevels }),
                });
                if (!putRes.ok) {
                    const data = await putRes.json();
                    setMessage({ type: 'error', text: data.message || 'Güncelleme hatası.' });
                    setLoading(false);
                    return;
                }
            }

            // Yeni olanları tek tek ekle
            for (const level of newLevels) {
                const postRes = await fetch('/api/settings/profit-levels', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        label: level.label,
                        value: level.value,
                        sortOrder: level.sortOrder,
                        isDefault: level.isDefault,
                    }),
                });
                if (!postRes.ok) {
                    const data = await postRes.json();
                    setMessage({ type: 'error', text: data.message || 'Ekleme hatası.' });
                    setLoading(false);
                    return;
                }
            }

            setMessage({ type: 'success', text: 'Kâr katsayıları güncellendi.' });
            // Yeniden çek (ID'leri güncellemek için)
            await fetchProfitLevels();
        } catch {
            setMessage({ type: 'error', text: 'Katsayılar kaydedilirken hata oluştu.' });
        } finally {
            setLoading(false);
        }
    };

    const moveLevelUp = (index: number) => {
        if (index === 0) return;
        setProfitLevels(prev => {
            const updated = [...prev];
            [updated[index - 1], updated[index]] = [updated[index], updated[index - 1]];
            updated.forEach((l, i) => { l.sortOrder = i; });
            return updated;
        });
    };

    const moveLevelDown = (index: number) => {
        if (index >= profitLevels.length - 1) return;
        setProfitLevels(prev => {
            const updated = [...prev];
            [updated[index], updated[index + 1]] = [updated[index + 1], updated[index]];
            updated.forEach((l, i) => { l.sortOrder = i; });
            return updated;
        });
    };

    // === Risk Seviyeleri CRUD ===

    const handleRiskLevelChange = (index: number, field: keyof RiskLevel, val: string | number | boolean) => {
        setRiskLevels(prev => {
            const updated = [...prev];
            if (field === 'isDefault' && val === true) {
                updated.forEach((l, i) => { updated[i] = { ...l, isDefault: i === index }; });
            } else {
                updated[index] = { ...updated[index], [field]: val };
            }
            return updated;
        });
    };

    const handleAddRiskLevel = () => {
        const maxOrder = riskLevels.reduce((max, l) => Math.max(max, l.sortOrder), -1);
        setRiskLevels(prev => [...prev, {
            id: `new-${Date.now()}`,
            label: '',
            value: 0,
            sortOrder: maxOrder + 1,
            isDefault: false,
        }]);
    };

    const handleDeleteRiskLevel = async (index: number) => {
        const level = riskLevels[index];
        if (riskLevels.length <= 1) {
            setMessage({ type: 'error', text: 'En az bir risk seviyesi kalmalıdır.' });
            return;
        }
        if (level.id.startsWith('new-')) {
            setRiskLevels(prev => prev.filter((_, i) => i !== index));
            return;
        }
        try {
            const res = await fetch('/api/settings/risk-levels', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: level.id }),
            });
            if (res.ok) {
                setRiskLevels(prev => prev.filter((_, i) => i !== index));
                setMessage({ type: 'success', text: `"${level.label}" (Risk) silindi.` });
            } else {
                const data = await res.json();
                setMessage({ type: 'error', text: data.message || 'Silme hatası.' });
            }
        } catch {
            setMessage({ type: 'error', text: 'Silme sırasında hata oluştu.' });
        }
    };

    const handleSaveRiskLevels = async () => {
        setLoading(true);
        setMessage(null);
        try {
            const newLevels = riskLevels.filter(l => l.id.startsWith('new-'));
            const existingLevels = riskLevels.filter(l => !l.id.startsWith('new-'));
            existingLevels.forEach((l, i) => { l.sortOrder = i; });

            if (existingLevels.length > 0) {
                const putRes = await fetch('/api/settings/risk-levels', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ levels: existingLevels }),
                });
                if (!putRes.ok) {
                    const data = await putRes.json();
                    setMessage({ type: 'error', text: data.message || 'Güncelleme hatası.' });
                    setLoading(false);
                    return;
                }
            }

            for (const level of newLevels) {
                const postRes = await fetch('/api/settings/risk-levels', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        label: level.label,
                        value: level.value,
                        sortOrder: level.sortOrder,
                        isDefault: level.isDefault,
                    }),
                });
                if (!postRes.ok) {
                    const data = await postRes.json();
                    setMessage({ type: 'error', text: data.message || 'Ekleme hatası.' });
                    setLoading(false);
                    return;
                }
            }

            setMessage({ type: 'success', text: 'Risk seviyeleri güncellendi.' });
            await fetchRiskLevels();
        } catch {
            setMessage({ type: 'error', text: 'Risk seviyeleri kaydedilirken hata oluştu.' });
        } finally {
            setLoading(false);
        }
    };

    const moveRiskLevelUp = (index: number) => {
        if (index === 0) return;
        setRiskLevels(prev => {
            const updated = [...prev];
            [updated[index - 1], updated[index]] = [updated[index], updated[index - 1]];
            updated.forEach((l, i) => { l.sortOrder = i; });
            return updated;
        });
    };

    const moveRiskLevelDown = (index: number) => {
        if (index >= riskLevels.length - 1) return;
        setRiskLevels(prev => {
            const updated = [...prev];
            [updated[index], updated[index + 1]] = [updated[index + 1], updated[index]];
            updated.forEach((l, i) => { l.sortOrder = i; });
            return updated;
        });
    };

    // === Hesapla mobil sınırları ===

    const setAralik = (alan: 'daireM2' | 'birimFiyat' | 'arsaPayi', uc: 'min' | 'max', val: number) => {
        setLimitler(prev => ({ ...prev, [alan]: { ...prev[alan], [uc]: val } }));
    };

    const setDurak = (index: number, patch: Partial<SinifDurak>) => {
        setLimitler(prev => ({
            ...prev,
            siniflar: prev.siniflar.map((s, i) => (i === index ? { ...s, ...patch } : s)),
        }));
    };

    const handleAddDurak = () => {
        setLimitler(prev => ({ ...prev, siniflar: [...prev.siniflar, { ad: '', fiyat: 0, tier: 'orta' }] }));
    };

    const handleDeleteDurak = (index: number) => {
        if (limitler.siniflar.length <= 1) {
            setMessage({ type: 'error', text: 'En az bir sınıf durağı kalmalıdır.' });
            return;
        }
        setLimitler(prev => ({ ...prev, siniflar: prev.siniflar.filter((_, i) => i !== index) }));
    };

    const aralikAlanlari: { alan: 'daireM2' | 'birimFiyat' | 'arsaPayi'; etiket: string }[] = [
        { alan: 'daireM2', etiket: 'Daire m²' },
        { alan: 'birimFiyat', etiket: 'Birim fiyat (₺/m²)' },
        { alan: 'arsaPayi', etiket: 'Arsa payı (%)' },
    ];

    return (
        <>
            <div className={styles.pageHeader}>
                <h1>Motor Ayarları</h1>
                <p>Hesaplama motorunun global katsayılarını yönet</p>
            </div>

            {message && (
                <div className={message.type === 'success' ? styles.successMsg : styles.errorMsg}>
                    {message.text}
                </div>
            )}

            {/* Müteahhit Kâr Katsayıları — CRUD */}
            <div className={styles.settingsCard}>
                <h3>Müteahhit Kâr Katsayıları (K)</h3>

                {profitLoading ? (
                    <div style={{ padding: '1rem', color: 'var(--muted)', textAlign: 'center' }}>Yükleniyor...</div>
                ) : (
                    <>
                        <div className={styles.profitLevelHeader}>
                            <span>Etiket</span>
                            <span>Katsayı</span>
                            <span>Sıra</span>
                            <span>Vars.</span>
                            <span>İşlem</span>
                        </div>

                        {profitLevels.map((level, i) => (
                            <div key={level.id} className={styles.profitLevelRow}>
                                <input
                                    aria-label={`Kâr seviyesi ${i + 1} adı`}
                                    type="text"
                                    value={level.label}
                                    placeholder="Etiket adı"
                                    onChange={e => handleProfitLevelChange(i, 'label', e.target.value)}
                                />
                                <input
                                    aria-label={`Kâr seviyesi ${i + 1} değeri`}
                                    type="number"
                                    step="0.01"
                                    value={level.value}
                                    onChange={e => handleProfitLevelChange(i, 'value', Number(e.target.value))}
                                />
                                <div style={{ display: 'flex', gap: '2px' }}>
                                    <button className={styles.iconBtn} onClick={() => moveLevelUp(i)} disabled={i === 0} title="Yukarı">↑</button>
                                    <button className={styles.iconBtn} onClick={() => moveLevelDown(i)} disabled={i === profitLevels.length - 1} title="Aşağı">↓</button>
                                </div>
                                <button
                                    className={`${styles.defaultBadge} ${level.isDefault ? styles.defaultBadgeActive : ''}`}
                                    onClick={() => handleProfitLevelChange(i, 'isDefault', true)}
                                    title="Varsayılan yap"
                                >
                                    {level.isDefault ? <IconStarFilled size={16} /> : <IconStar size={16} />}
                                </button>
                                <button
                                    className={styles.deleteBtn}
                                    onClick={() => handleDeleteLevel(i)}
                                    title="Sil"
                                >
                                    <IconTrash size={16} />
                                </button>
                            </div>
                        ))}

                        <button className={styles.addLevelBtn} onClick={handleAddLevel}>
                            + Yeni Seviye Ekle
                        </button>

                        <div style={{ marginTop: '1rem' }}>
                            <Button variant="primary" onClick={handleSaveProfitLevels} disabled={loading} className={styles.adminPrimaryBtn}>
                                {loading ? 'Kaydediliyor...' : 'Kâr Katsayılarını Kaydet'}
                            </Button>
                        </div>
                    </>
                )}
            </div>

            {/* Risk Payı Katsayıları — CRUD */}
            <div className={styles.settingsCard}>
                <h3>Risk Payı Katsayıları (R)</h3>

                {riskLoading ? (
                    <div style={{ padding: '1rem', color: 'var(--muted)', textAlign: 'center' }}>Yükleniyor...</div>
                ) : (
                    <>
                        <div className={styles.profitLevelHeader}>
                            <span>Etiket</span>
                            <span>Değer (%)</span>
                            <span>Sıra</span>
                            <span>Vars.</span>
                            <span>İşlem</span>
                        </div>

                        {riskLevels.map((level, i) => (
                            <div key={level.id} className={styles.profitLevelRow}>
                                <input
                                    aria-label={`Risk seviyesi ${i + 1} adı`}
                                    type="text"
                                    value={level.label}
                                    placeholder="Etiket adı"
                                    onChange={e => handleRiskLevelChange(i, 'label', e.target.value)}
                                />
                                <input
                                    aria-label={`Risk seviyesi ${i + 1} değeri`}
                                    type="number"
                                    step="1"
                                    value={level.value}
                                    onChange={e => handleRiskLevelChange(i, 'value', Number(e.target.value))}
                                />
                                <div style={{ display: 'flex', gap: '2px' }}>
                                    <button className={styles.iconBtn} onClick={() => moveRiskLevelUp(i)} disabled={i === 0} title="Yukarı">↑</button>
                                    <button className={styles.iconBtn} onClick={() => moveRiskLevelDown(i)} disabled={i === riskLevels.length - 1} title="Aşağı">↓</button>
                                </div>
                                <button
                                    className={`${styles.defaultBadge} ${level.isDefault ? styles.defaultBadgeActive : ''}`}
                                    onClick={() => handleRiskLevelChange(i, 'isDefault', true)}
                                    title="Varsayılan yap"
                                >
                                    {level.isDefault ? <IconStarFilled size={16} /> : <IconStar size={16} />}
                                </button>
                                <button
                                    className={styles.deleteBtn}
                                    onClick={() => handleDeleteRiskLevel(i)}
                                    title="Sil"
                                >
                                    <IconTrash size={16} />
                                </button>
                            </div>
                        ))}

                        <button className={styles.addLevelBtn} onClick={handleAddRiskLevel}>
                            + Yeni Risk Seviyesi Ekle
                        </button>

                        <div style={{ marginTop: '1rem' }}>
                            <Button variant="primary" onClick={handleSaveRiskLevels} disabled={loading} className={styles.adminPrimaryBtn}>
                                {loading ? 'Kaydediliyor...' : 'Risk Katsayılarını Kaydet'}
                            </Button>
                        </div>
                    </>
                )}
            </div>

            <div className={styles.settingsCard}>
                <h3>Kalite Sınıfı Katsayıları (L)</h3>
                <div className={styles.formGrid}>
                    <div className={styles.formGroup}>
                        <label htmlFor="kalite-standart">Standart</label>
                        <input id="kalite-standart" type="number" step="0.1" value={qualityStandard} onChange={e => setQualityStandard(Number(e.target.value))} />
                    </div>
                    <div className={styles.formGroup}>
                        <label htmlFor="kalite-orta">Orta</label>
                        <input id="kalite-orta" type="number" step="0.1" value={qualityMedium} onChange={e => setQualityMedium(Number(e.target.value))} />
                    </div>
                    <div className={styles.formGroup}>
                        <label htmlFor="kalite-luks">Lüks</label>
                        <input id="kalite-luks" type="number" step="0.1" value={qualityLux} onChange={e => setQualityLux(Number(e.target.value))} />
                    </div>
                </div>
            </div>

            <div className={styles.settingsCard}>
                <h3>Birim İnşaat Fiyatı (P)</h3>
                <div className={styles.formGrid}>
                    <div className={styles.formGroup}>
                        <label htmlFor="birim-fiyat">Varsayılan Birim Fiyat (TL/m²)</label>
                        <input id="birim-fiyat" type="number" value={defaultUnitPrice} onChange={e => setDefaultUnitPrice(Number(e.target.value))} />
                    </div>
                </div>
            </div>

            <div className={styles.settingsCard}>
                <h3>Hesapla mobil sınırları</h3>
                <div className={styles.formGrid}>
                    {aralikAlanlari.map(({ alan, etiket }) => (
                        <div key={alan} className={styles.formGroup}>
                            <label htmlFor={`${alan}-min`}>{etiket} — en az</label>
                            <input id={`${alan}-min`} type="number" value={limitler[alan].min} onChange={e => setAralik(alan, 'min', Number(e.target.value))} />
                            <label htmlFor={`${alan}-max`}>{etiket} — en çok</label>
                            <input id={`${alan}-max`} type="number" value={limitler[alan].max} onChange={e => setAralik(alan, 'max', Number(e.target.value))} />
                        </div>
                    ))}
                    <div className={styles.formGroup}>
                        <label htmlFor="iksa-yuzde-max">İksa yüzde üst sınırı (%)</label>
                        <input id="iksa-yuzde-max" type="number" value={limitler.iksaYuzdeMax} onChange={e => setLimitler(prev => ({ ...prev, iksaYuzdeMax: Number(e.target.value) }))} />
                    </div>
                    <div className={styles.formGroup}>
                        <label htmlFor="iksa-sabit-max">İksa sabit tutar üst sınırı (₺)</label>
                        <input id="iksa-sabit-max" type="number" value={limitler.iksaSabitMax} onChange={e => setLimitler(prev => ({ ...prev, iksaSabitMax: Number(e.target.value) }))} />
                    </div>
                </div>

                <h4 style={{ marginTop: '1rem' }}>Sınıf durakları</h4>
                <div className={styles.profitLevelHeader}>
                    <span>Ad</span>
                    <span>₺/m²</span>
                    <span>Kalite</span>
                    <span>İşlem</span>
                </div>
                {limitler.siniflar.map((durak, i) => (
                    <div key={i} className={styles.profitLevelRow}>
                        <input
                            type="text"
                            value={durak.ad}
                            placeholder="Sınıf adı"
                            aria-label={`Durak ${i + 1} adı`}
                            onChange={e => setDurak(i, { ad: e.target.value })}
                        />
                        <input
                            type="number"
                            value={durak.fiyat}
                            aria-label={`Durak ${i + 1} fiyatı`}
                            onChange={e => setDurak(i, { fiyat: Number(e.target.value) })}
                        />
                        <select
                            value={durak.tier}
                            aria-label={`Durak ${i + 1} kalite`}
                            onChange={e => setDurak(i, { tier: e.target.value as SinifDurak['tier'] })}
                        >
                            <option value="standart">Standart</option>
                            <option value="orta">Orta</option>
                            <option value="luks">Lüks</option>
                        </select>
                        <button className={styles.deleteBtn} onClick={() => handleDeleteDurak(i)} title="Sil">
                            <IconTrash size={16} />
                        </button>
                    </div>
                ))}
                <button className={styles.addLevelBtn} onClick={handleAddDurak}>
                    + Yeni Durak Ekle
                </button>
            </div>

            <Button variant="primary" onClick={handleSave} disabled={loading} className={styles.adminPrimaryBtn}>
                {loading ? 'Kaydediliyor...' : 'Genel Ayarları Kaydet'}
            </Button>
        </>
    );
}
