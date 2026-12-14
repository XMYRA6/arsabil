/** Hesap eylemleri: Profil (masaüstü) ve telefon Ayarlar ekranı ortak kullanır. */

export async function verilerimiIndir(): Promise<void> {
    const res = await fetch('/api/user/export')
    if (!res.ok) throw new Error('export failed')
    const data = await res.json()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `arsabil-verilerim-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
}

export async function hesabiSil(sifre: string): Promise<{ ok: boolean; mesaj: string }> {
    try {
        const res = await fetch('/api/user/account', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password: sifre }),
        })
        const data = await res.json()
        return { ok: res.ok, mesaj: data.message || (res.ok ? '' : 'Hesap silinemedi.') }
    } catch {
        return { ok: false, mesaj: 'Bağlantı hatası.' }
    }
}

/** Başarıda yeni görselin adresi, değilse `null`. */
export async function avatarYukle(dosya: File): Promise<string | null> {
    const form = new FormData()
    form.append('file', dosya)
    try {
        const res = await fetch('/api/user/avatar', { method: 'POST', body: form })
        const data = await res.json()
        return res.ok ? data.imageUrl : null
    } catch {
        return null
    }
}
