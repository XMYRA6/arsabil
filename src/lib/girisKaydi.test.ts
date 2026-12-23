jest.mock('@/lib/prisma', () => ({ prisma: { girisKaydi: { create: jest.fn(), deleteMany: jest.fn() } } }))
jest.mock('@/lib/ipBilgi', () => ({ ipBilgi: jest.fn() }))

import { prisma } from '@/lib/prisma'
import { ipBilgi } from '@/lib/ipBilgi'
import { girisKaydet } from './girisKaydi'

const create = prisma.girisKaydi.create as jest.Mock
const bilgi = ipBilgi as jest.Mock

beforeEach(() => {
    jest.clearAllMocks()
    create.mockResolvedValue({})
    ;(prisma.girisKaydi.deleteMany as jest.Mock).mockResolvedValue({})
    bilgi.mockResolvedValue({ isp: 'Turk Telekom', asn: 9121, ulke: 'TR' })
})

it('IP, sağlayıcı ve olayı yazar', async () => {
    await girisKaydet({ olay: 'giris', email: 'a@b.com', userId: 'u1', ip: '85.105.1.1', tarayici: 'Safari' })
    expect(create).toHaveBeenCalledWith({ data: { olay: 'giris', email: 'a@b.com', userId: 'u1', ip: '85.105.1.1', tarayici: 'Safari', isp: 'Turk Telekom', asn: 9121, ulke: 'TR' } })
})

it('saldırgan denetimindeki uzun metinleri kırpar', async () => {
    await girisKaydet({ olay: 'hatali', email: 'x'.repeat(999), ip: '1.1.1.1', tarayici: 'y'.repeat(999) })
    const { data } = create.mock.calls[0][0]
    expect(data.email).toHaveLength(200)
    expect(data.tarayici).toHaveLength(300)
})

it('bir yıldan eski kayıtları siler', async () => {
    await girisKaydet({ olay: 'giris', email: 'a@b.com', ip: '1.1.1.1' })
    const sinir = (prisma.girisKaydi.deleteMany as jest.Mock).mock.calls[0][0].where.createdAt.lt as Date
    expect(Math.round((Date.now() - sinir.getTime()) / 86_400_000)).toBe(365)
})

it('yazılamazsa girişi bozmaz', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    create.mockRejectedValue(new Error('db'))
    await expect(girisKaydet({ olay: 'giris', email: 'a@b.com', ip: '1.1.1.1' })).resolves.toBeUndefined()
})
