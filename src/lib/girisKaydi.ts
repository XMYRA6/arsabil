import { prisma } from '@/lib/prisma'
import { ipBilgi } from '@/lib/ipBilgi'

const SAKLAMA_MS = 365 * 86_400_000

type Girdi = { olay: 'kayit' | 'giris' | 'hatali'; email: string; userId?: string; ip: string; tarayici?: string }

/** Güvenlik kaydı: yazılamazsa giriş/kayıt akışı etkilenmez. */
export async function girisKaydet({ olay, email, userId, ip, tarayici }: Girdi): Promise<void> {
    try {
        const bilgi = await ipBilgi(ip)
        await prisma.girisKaydi.create({
            data: { olay, email: email.slice(0, 200), userId, ip: ip.slice(0, 60), tarayici: tarayici?.slice(0, 300), ...bilgi },
        })
        await prisma.girisKaydi.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - SAKLAMA_MS) } } })
    } catch (error) {
        console.error('Giriş kaydı yazılamadı:', error)
    }
}
