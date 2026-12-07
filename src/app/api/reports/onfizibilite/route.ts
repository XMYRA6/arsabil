import { Prisma } from '@prisma/client'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { checkRateLimit, getClientIp, RATE_LIMITS } from '@/lib/rate-limit'
import { loadBolgeVerisi, type BolgeVerisi } from '@/lib/onfizibilite/bolgeVerisi'
import { allocateRaporNo } from '@/lib/onfizibilite/raporNo'
import { buildReportModel } from '@/lib/onfizibilite/raporModeli'
import { renderOnFizibilitePdf } from '@/lib/pdf/onfizibilite/render'
import { istekDogrula } from './istekDogrula'

export const runtime = 'nodejs'

const BOS_BOLGE: BolgeVerisi = { arsa: null, trend: [], konut: null }
const HATA = 'Rapor oluşturulamadı'
const MAKS_GOVDE = 32_768 // karakter

/**
 * Ön fizibilite raporu: tarayıcının hesap girdisini alır, sunucuda her şeyi
 * yeniden hesaplar, numaralayıp saklar ve PDF döner. Rate-limit ve doğrulama
 * numara ayırmadan ÖNCE yapılır — geçersiz istek ne numara ne kayıt üretir.
 * Render hatasında numara boşluğu ve kayıt kalır (kabul edildi).
 */
export async function POST(req: Request) {
  const rl = checkRateLimit('onfizibilite:ip:' + getClientIp(req), RATE_LIMITS.FEASIBILITY_REPORT)
  if (!rl.ok) {
    return Response.json(
      { error: 'Çok fazla istek, biraz sonra tekrar dene.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec ?? 60) } },
    )
  }

  const metin = await req.text()
  if (metin.length > MAKS_GOVDE) return Response.json({ error: 'İstek çok büyük.' }, { status: 413 })
  let govde: unknown
  try {
    govde = JSON.parse(metin)
  } catch {
    return Response.json({ error: 'İstek gövdesi geçerli JSON değil.' }, { status: 400 })
  }
  const dogrulama = istekDogrula(govde)
  if (!dogrulama.ok) return Response.json({ error: dogrulama.hata }, { status: 400 })
  const { istek } = dogrulama

  try {
    const session = await getServerSession(authOptions)
    const userId = session?.user?.id ?? null

    const bolge = istek.konum ? await loadBolgeVerisi(prisma, istek.konum, istek.girdi.Ad) : BOS_BOLGE
    const now = new Date()
    const raporNo = await allocateRaporNo(prisma, now)
    const model = buildReportModel(istek, bolge, { raporNo, now })

    await prisma.feasibilityReport.create({
      data: {
        reportNo: raporNo,
        userId,
        input: istek as unknown as Prisma.InputJsonValue,
        model: model as unknown as Prisma.InputJsonValue,
        location: istek.konum ? (istek.konum as unknown as Prisma.InputJsonValue) : Prisma.JsonNull,
        dataScale: model.olcek,
      },
    })

    const pdf = await renderOnFizibilitePdf(model)
    return new Response(new Uint8Array(pdf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="ArsaBil-OnFizibilite-${raporNo}.pdf"`,
        'Cache-Control': 'no-store',
      },
    })
  } catch (e) {
    console.error('[onfizibilite] rapor üretilemedi', e)
    return Response.json({ error: HATA }, { status: 500 })
  }
}
