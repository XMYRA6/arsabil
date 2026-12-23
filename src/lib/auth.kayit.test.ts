jest.mock('@auth/prisma-adapter', () => ({ PrismaAdapter: () => ({}) }))
jest.mock('@/lib/prisma', () => ({ prisma: { user: { findUnique: jest.fn() } } }))
jest.mock('@/lib/girisKaydi', () => ({ girisKaydet: jest.fn() }))
jest.mock('bcryptjs', () => ({ compare: jest.fn() }))

import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { girisKaydet } from '@/lib/girisKaydi'
import { resetRateLimits } from '@/lib/rate-limit'
import { authOptions } from './auth'

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- next-auth sağlayıcı tipi authorize'ı dışa açmıyor
const authorize = (authOptions.providers[0] as any).options.authorize
const istek = { headers: { 'x-forwarded-for': '85.105.1.1', 'user-agent': 'Safari' } }
const giris = () => authorize({ email: 'a@b.com', password: 'p' }, istek)

beforeEach(() => { jest.clearAllMocks(); resetRateLimits() })

it('başarılı girişi kaydeder', async () => {
    ;(prisma.user.findUnique as jest.Mock).mockResolvedValue({ id: 'u1', email: 'a@b.com', password: 'h', role: 'USER' })
    ;(bcrypt.compare as jest.Mock).mockResolvedValue(true)
    await giris()
    expect(girisKaydet).toHaveBeenCalledWith({ olay: 'giris', email: 'a@b.com', userId: 'u1', ip: '85.105.1.1', tarayici: 'Safari' })
})

it('yanlış şifreyi ve olmayan hesabı hatalı deneme olarak kaydeder', async () => {
    ;(prisma.user.findUnique as jest.Mock).mockResolvedValue(null)
    await expect(giris()).rejects.toThrow()
    expect(girisKaydet).toHaveBeenLastCalledWith(expect.objectContaining({ olay: 'hatali', email: 'a@b.com' }))
    ;(prisma.user.findUnique as jest.Mock).mockResolvedValue({ id: 'u1', password: 'h' })
    ;(bcrypt.compare as jest.Mock).mockResolvedValue(false)
    await expect(giris()).rejects.toThrow()
    expect(girisKaydet).toHaveBeenLastCalledWith(expect.objectContaining({ olay: 'hatali', userId: 'u1' }))
})
