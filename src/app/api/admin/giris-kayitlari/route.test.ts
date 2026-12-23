jest.mock('next-auth/next', () => ({ getServerSession: jest.fn() }))
jest.mock('@/lib/auth', () => ({ authOptions: {} }))
jest.mock('@/lib/prisma', () => ({ prisma: { girisKaydi: { findMany: jest.fn(), groupBy: jest.fn() } } }))

import { getServerSession } from 'next-auth/next'
import { prisma } from '@/lib/prisma'
import { GET } from './route'

const oturum = getServerSession as jest.Mock

it('yönetici olmayan göremez', async () => {
    oturum.mockResolvedValue({ user: { role: 'USER' } })
    expect((await GET()).status).toBe(403)
    expect(prisma.girisKaydi.findMany).not.toHaveBeenCalled()
})

it('hareketleri ve IP listesini döner', async () => {
    oturum.mockResolvedValue({ user: { role: 'ADMIN' } })
    ;(prisma.girisKaydi.findMany as jest.Mock)
        .mockResolvedValueOnce([{ id: 'k1', ip: '1.1.1.1' }])
        .mockResolvedValueOnce([{ ip: '1.1.1.1', isp: 'Cloudflare', ulke: 'AU' }])
    ;(prisma.girisKaydi.groupBy as jest.Mock).mockResolvedValue([{ ip: '1.1.1.1', _count: { _all: 3 }, _max: { createdAt: '2026-12-23' } }])
    const veri = await (await GET()).json()
    expect(veri.kayitlar).toHaveLength(1)
    expect(veri.ipler).toEqual([{ ip: '1.1.1.1', isp: 'Cloudflare', ulke: 'AU', adet: 3, son: '2026-12-23' }])
})
