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

/** `/api/user/avatar` sınırı. */
const EN_BUYUK_BAYT = 2 * 1024 * 1024
const EN_BUYUK_KENAR = 1024

/** Telefon fotoğrafları sınırı aşar: büyükse küçültülmüş JPEG, olmazsa özgün dosya. */
async function kucult(dosya: File): Promise<File> {
    if (dosya.size <= EN_BUYUK_BAYT) return dosya
    try {
        const resim = await createImageBitmap(dosya)
        const oran = Math.min(1, EN_BUYUK_KENAR / Math.max(resim.width, resim.height))
        const tuval = document.createElement('canvas')
        tuval.width = Math.round(resim.width * oran)
        tuval.height = Math.round(resim.height * oran)
        tuval.getContext('2d')!.drawImage(resim, 0, 0, tuval.width, tuval.height)
        resim.close()
        const blob = await new Promise<Blob | null>((coz) => tuval.toBlob(coz, 'image/jpeg', 0.85))
        return blob ? new File([blob], 'avatar.jpg', { type: 'image/jpeg' }) : dosya
    } catch {
        return dosya
    }
}

/** Başarıda yeni görselin adresi, değilse `null`. */
export async function avatarYukle(dosya: File): Promise<string | null> {
    const form = new FormData()
    form.append('file', await kucult(dosya))
    try {
        const res = await fetch('/api/user/avatar', { method: 'POST', body: form })
        const data = await res.json()
        return res.ok ? data.imageUrl : null
    } catch {
        return null
    }
}
