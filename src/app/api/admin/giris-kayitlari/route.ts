import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { prisma } from '@/lib/prisma'
import { authOptions } from '@/lib/auth'

export async function GET() {
    const session = await getServerSession(authOptions)
    if (session?.user?.role !== 'ADMIN') return NextResponse.json({ message: 'Yetkisiz.' }, { status: 403 })

    const [kayitlar, gruplar] = await Promise.all([
        prisma.girisKaydi.findMany({ orderBy: { createdAt: 'desc' }, take: 200 }),
        prisma.girisKaydi.groupBy({ by: ['ip'], _count: { _all: true }, _max: { createdAt: true }, orderBy: { _max: { createdAt: 'desc' } }, take: 200 }),
    ])
    const bilgiler = await prisma.girisKaydi.findMany({
        where: { ip: { in: gruplar.map(g => g.ip) } },
        distinct: ['ip'],
        orderBy: { createdAt: 'desc' },
        select: { ip: true, isp: true, ulke: true },
    })
    const ipler = gruplar.map(g => {
        const b = bilgiler.find(x => x.ip === g.ip)
        return { ip: g.ip, isp: b?.isp ?? null, ulke: b?.ulke ?? null, adet: g._count._all, son: g._max.createdAt }
    })
    return NextResponse.json({ kayitlar, ipler })
}
