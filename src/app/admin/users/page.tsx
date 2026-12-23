"use client";

import { IconUser, IconHome, IconBox, IconBan, IconSearch, IconCheckCircle } from '@/components/icons';
import { useEffect, useState } from "react";
import styles from '../admin.module.css';
import { DataCard, CardList } from '@/components/mobile/DataCard';

interface UserRow {
    id: string;
    name: string | null;
    email: string | null;
    role: string;
    plan: string;
    isVerified: boolean;
    isBanned?: boolean;
    createdAt: string;
    _count: { reports: number; listings: number; offers: number };
}

const ROLES = [
    { value: 'USER', label: 'Kullanıcı', color: 'var(--green)', rgb: 'var(--green-rgb)' },
    { value: 'ARSA_SAHIBI', label: 'Arsa Sahibi', color: 'var(--orange)', rgb: 'var(--orange-rgb)' },
    { value: 'MUTEAHHIT', label: 'Müteahhit', color: 'var(--info)', rgb: 'var(--info-rgb)' },
    { value: 'DANISMAN', label: 'Danışman', color: 'var(--accent-violet-stat)', rgb: '139, 92, 246' },
    { value: 'ADMIN', label: 'Admin', color: 'var(--red)', rgb: 'var(--red-rgb)' },
];

function getRoleStyle(role: string) {
    const r = ROLES.find(x => x.value === role);
    const c = r?.color || 'var(--muted)';
    const rgb = r?.rgb || '107, 114, 128';
    return { background: `rgba(${rgb},0.09)`, color: c, border: `1px solid rgba(${rgb},0.2)` };
}

export default function AdminUsers() {
    const [users, setUsers] = useState<UserRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState('ALL');
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    const fetchUsers = () => {
        setLoading(true);
        fetch('/api/admin/users')
            .then(r => r.json())
            .then(data => { setUsers(data.users || []); setLoading(false); })
            .catch(() => setLoading(false));
    };

    // eslint-disable-next-line react-hooks/set-state-in-effect -- bileşen montajında veri çekme; setState fetchUsers içinde gerçekleşiyor
    useEffect(() => { fetchUsers(); }, []);

    const handleRoleChange = async (userId: string, newRole: string) => {
        setMessage(null);
        try {
            const res = await fetch('/api/admin/users', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId, role: newRole }),
            });
            if (res.ok) {
                setMessage({ type: 'success', text: 'Rol güncellendi.' });
                fetchUsers();
            } else {
                const data = await res.json();
                setMessage({ type: 'error', text: data.message || 'Hata oluştu.' });
            }
        } catch {
            setMessage({ type: 'error', text: 'Sunucu hatası.' });
        }
        setTimeout(() => setMessage(null), 3000);
    };

    const handleBan = async (userId: string, ban: boolean) => {
        if (!confirm(ban ? 'Bu kullanıcıyı askıya almak istediğinden emin misin?' : 'Askıyı kaldırmak istediğinden emin misin?')) return;
        setMessage(null);
        try {
            const res = await fetch('/api/admin/users', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId, isBanned: ban }),
            });
            if (res.ok) {
                setMessage({ type: 'success', text: ban ? 'Kullanıcı askıya alındı.' : 'Askı kaldırıldı.' });
                fetchUsers();
            }
        } catch {
            setMessage({ type: 'error', text: 'Sunucu hatası.' });
        }
        setTimeout(() => setMessage(null), 3000);
    };

    const handleVerified = async (userId: string, isVerified: boolean) => {
        try {
            await fetch('/api/admin/users', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId, isVerified }),
            });
            fetchUsers();
        } catch {
            setMessage({ type: 'error', text: 'Sunucu hatası.' });
            setTimeout(() => setMessage(null), 3000);
        }
    };

    const handlePlan = async (userId: string, plan: string) => {
        try {
            const res = await fetch('/api/admin/users', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId, plan }),
            });
            if (res.ok) {
                setMessage({ type: 'success', text: `Plan güncellendi: ${plan}` });
                fetchUsers();
            }
        } catch {
            setMessage({ type: 'error', text: 'Sunucu hatası.' });
        }
        setTimeout(() => setMessage(null), 3000);
    };

    const formatDate = (d: string) => new Date(d).toLocaleDateString('tr-TR');

    const filteredUsers = users.filter(u => {
        const matchSearch = !search ||
            (u.name || '').toLowerCase().includes(search.toLowerCase()) ||
            (u.email || '').toLowerCase().includes(search.toLowerCase());
        const matchRole = roleFilter === 'ALL' || u.role === roleFilter;
        return matchSearch && matchRole;
    });

    return (
        <>
            <div className={styles.pageHeader}>
                <h1>Kullanıcılar</h1>
                <p>Platformdaki tüm kullanıcıları yönet, rollerini değiştir ve hesapları askıya al</p>
            </div>

            {/* Stats row */}
            <div className={styles.statsGrid}>
                {[
                    { icon: <IconUser size={22} />, value: users.length, label: 'Toplam' },
                    { icon: <IconHome size={22} />, value: users.filter(u => u.role === 'ARSA_SAHIBI').length, label: 'Arsa Sahibi' },
                    { icon: <IconBox size={22} />, value: users.filter(u => u.role === 'MUTEAHHIT').length, label: 'Müteahhit' },
                    { icon: <IconBan size={22} />, value: users.filter(u => u.isBanned).length, label: 'Askıda' },
                ].map(s => (
                    <div key={s.label} className={styles.statBox}>
                        <div className={styles.icon}>{s.icon}</div>
                        <div className={styles.value}>{loading ? '—' : s.value}</div>
                        <div className={styles.label}>{s.label}</div>
                    </div>
                ))}
            </div>

            {/* Toolbar: Search + Filter */}
            <div className={styles.toolbar}>
                <div className={styles.searchBox}>
                    <span aria-hidden="true"><IconSearch size={18} /></span>
                    <input
                        type="text"
                        placeholder="İsim veya e-posta ara..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                </div>
                <select
                    aria-label="Role göre filtrele"
                    className={styles.roleSelect}
                    value={roleFilter}
                    onChange={e => setRoleFilter(e.target.value)}
                >
                    <option value="ALL">Tüm Roller</option>
                    {ROLES.map(r => (
                        <option key={r.value} value={r.value}>{r.label}</option>
                    ))}
                </select>
                <div style={{ fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 600, marginLeft: 'auto' }}>
                    {filteredUsers.length} / {users.length} kullanıcı
                </div>
            </div>

            {message && (
                <div className={message.type === 'success' ? styles.successMsg : styles.errorMsg}>
                    {message.text}
                </div>
            )}

            {loading ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--muted)' }}>Yükleniyor...</div>
            ) : (
                <>
                <div className={styles.tableWrap}>
                <table className={styles.table}>
                    <thead>
                        <tr>
                            <th>Kullanıcı</th>
                            <th>E-posta</th>
                            <th>Rol</th>
                            <th>Durum</th>
                            <th>Doğrulandı</th>
                            <th>Plan</th>
                            <th style={{ textAlign: 'center' }}>Rapor</th>
                            <th style={{ textAlign: 'center' }}>İlan</th>
                            <th style={{ textAlign: 'center' }}>Teklif</th>
                            <th>Kayıt</th>
                            <th>İşlemler</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredUsers.map(user => (
                            <tr key={user.id} style={user.isBanned ? { opacity: 0.5 } : undefined}>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <div style={{
                                            width: 32, height: 32, borderRadius: 10,
                                            background: `hsl(${user.id.charCodeAt(0) * 7 % 360}, 50%, 35%)`,
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            color: 'white', fontSize: '0.75rem', fontWeight: 800,
                                        }}>
                                            {(user.name || 'U').charAt(0).toUpperCase()}
                                        </div>
                                        <span>{user.name || '—'}</span>
                                    </div>
                                </td>
                                <td style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>{user.email || '—'}</td>
                                <td>
                                    <span className={styles.roleBadge} style={getRoleStyle(user.role)}>
                                        {ROLES.find(r => r.value === user.role)?.label || user.role}
                                    </span>
                                </td>
                                <td>
                                    <span className={styles.roleBadge} style={
                                        user.isBanned
                                            ? { background: 'rgba(var(--red-rgb),.12)', color: 'var(--red)', border: '1px solid rgba(var(--red-rgb),.25)' }
                                            : { background: 'rgba(var(--green-rgb),.12)', color: 'var(--green)', border: '1px solid rgba(var(--green-rgb),.25)' }
                                    }>
                                        {user.isBanned ? 'Askıda' : 'Aktif'}
                                    </span>
                                </td>
                                <td>
                                    <div
                                        onClick={() => handleVerified(user.id, !user.isVerified)}
                                        title={user.isVerified ? 'Doğrulamayı Kaldır' : 'Doğrula'}
                                        style={{
                                            width: 36, height: 18, borderRadius: 9,
                                            background: user.isVerified ? 'var(--green)' : '#30363d',
                                            position: 'relative', cursor: 'pointer',
                                            transition: 'background 0.2s',
                                        }}
                                    >
                                        <div style={{
                                            width: 14, height: 14, background: 'white', borderRadius: '50%',
                                            position: 'absolute',
                                            top: 2,
                                            left: user.isVerified ? 20 : 2,
                                            transition: 'left 0.2s',
                                        }} />
                                    </div>
                                </td>
                                <td>
                                    <select
                                        aria-label="Plan"
                                        value={user.plan ?? 'FREE'}
                                        onChange={e => handlePlan(user.id, e.target.value)}
                                        className={styles.roleSelect}
                                        style={{
                                            fontSize: '0.78rem', height: 28,
                                            color: user.plan === 'PRO' ? 'var(--orange)' : 'var(--muted)',
                                        }}
                                    >
                                        <option value="FREE">FREE</option>
                                        <option value="PRO">PRO</option>
                                    </select>
                                </td>
                                <td style={{ textAlign: 'center' }}>{user._count.reports}</td>
                                <td style={{ textAlign: 'center' }}>{user._count.listings}</td>
                                <td style={{ textAlign: 'center' }}>{user._count.offers}</td>
                                <td style={{ fontSize: '0.82rem' }}>{formatDate(user.createdAt)}</td>
                                <td>
                                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                                        <select
                                            aria-label="Rol"
                                            className={styles.roleSelect}
                                            value={user.role}
                                            onChange={e => handleRoleChange(user.id, e.target.value)}
                                            style={{ fontSize: '0.78rem', height: 32 }}
                                        >
                                            {ROLES.map(r => (
                                                <option key={r.value} value={r.value}>{r.label}</option>
                                            ))}
                                        </select>
                                        <button
                                            onClick={() => handleBan(user.id, !user.isBanned)}
                                            title={user.isBanned ? 'Askıyı Kaldır' : 'Askıya Al'}
                                            style={{
                                                width: 32, height: 32, borderRadius: 8,
                                                border: '1px solid var(--border)',
                                                background: user.isBanned ? 'rgba(var(--green-rgb),.1)' : 'rgba(var(--red-rgb),.1)',
                                                color: user.isBanned ? 'var(--green)' : 'var(--red)',
                                                cursor: 'pointer', fontSize: '0.85rem',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            }}
                                        >
                                            {user.isBanned ? <IconCheckCircle size={16} /> : <IconBan size={16} />}
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                </div>
                <div className={styles.mobileCardList}>
                    <CardList>
                        {filteredUsers.map(user => (
                            <DataCard
                                key={user.id}
                                className={styles.dataCardGlass}
                                title={user.name || '—'}
                                subtitle={user.email || '—'}
                                fields={[
                                    {
                                        label: 'Rol',
                                        value: (
                                            <span className={styles.roleBadge} style={getRoleStyle(user.role)}>
                                                {ROLES.find(r => r.value === user.role)?.label || user.role}
                                            </span>
                                        ),
                                    },
                                    {
                                        label: 'Durum',
                                        value: user.isBanned ? 'Askıda' : 'Aktif',
                                    },
                                    {
                                        label: 'Doğrulandı',
                                        value: (
                                            <div
                                                onClick={() => handleVerified(user.id, !user.isVerified)}
                                                style={{
                                                    width: 36, height: 18, borderRadius: 9,
                                                    background: user.isVerified ? 'var(--green)' : '#30363d',
                                                    position: 'relative', cursor: 'pointer',
                                                }}
                                            >
                                                <div style={{
                                                    width: 14, height: 14, background: 'white', borderRadius: '50%',
                                                    position: 'absolute', top: 2,
                                                    left: user.isVerified ? 20 : 2,
                                                }} />
                                            </div>
                                        ),
                                    },
                                    {
                                        label: 'Plan',
                                        value: (
                                            <select
                                                aria-label="Plan"
                                                value={user.plan ?? 'FREE'}
                                                onChange={e => handlePlan(user.id, e.target.value)}
                                                className={styles.roleSelect}
                                                style={{ fontSize: '0.78rem', height: 28 }}
                                            >
                                                <option value="FREE">FREE</option>
                                                <option value="PRO">PRO</option>
                                            </select>
                                        ),
                                    },
                                    {
                                        label: 'Rapor / İlan / Teklif',
                                        value: (
                                            <span className={styles.tabularNums}>
                                                {user._count.reports} / {user._count.listings} / {user._count.offers}
                                            </span>
                                        ),
                                    },
                                    { label: 'Kayıt', value: formatDate(user.createdAt) },
                                ]}
                                actions={
                                    <>
                                        <select
                                            aria-label="Rol"
                                            className={styles.roleSelect}
                                            value={user.role}
                                            onChange={e => handleRoleChange(user.id, e.target.value)}
                                            style={{ fontSize: '0.78rem', height: 32, flex: 1 }}
                                        >
                                            {ROLES.map(r => (
                                                <option key={r.value} value={r.value}>{r.label}</option>
                                            ))}
                                        </select>
                                        <button
                                            onClick={() => handleBan(user.id, !user.isBanned)}
                                            title={user.isBanned ? 'Askıyı Kaldır' : 'Askıya Al'}
                                            className={styles.iconBtn}
                                            style={{
                                                background: user.isBanned ? 'rgba(var(--green-rgb),.1)' : 'rgba(var(--red-rgb),.1)',
                                                color: user.isBanned ? 'var(--green)' : 'var(--red)',
                                            }}
                                        >
                                            {user.isBanned ? <IconCheckCircle size={16} /> : <IconBan size={16} />}
                                        </button>
                                    </>
                                }
                            />
                        ))}
                    </CardList>
                </div>
                </>
            )}
        </>
    );
}
