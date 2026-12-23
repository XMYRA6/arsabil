const getServerSessionMock = jest.fn()
const say = (n: number) => jest.fn(async () => n)
const prismaMock = {
    user: { count: jest.fn(async (a?: unknown) => (a ? 2 : 7)) },
    report: { count: jest.fn(async (a?: unknown) => (a ? 12 : 34)) },
    listing: { count: say(0) },
    offer: { count: say(0) },
    districtPrice: { count: say(0) },
    akifTurnLog: { aggregate: jest.fn(async () => ({ _sum: { estCostUsd: 1.84 } })) },
}
jest.mock('next-auth/next', () => ({ getServerSession: () => getServerSessionMock() }))
jest.mock('@/lib/auth', () => ({ authOptions: {} }))
jest.mock('@/lib/prisma', () => ({ prisma: prismaMock }))

import { GET } from '../route'

describe('/api/admin/stats', () => {
    const env = process.env
    beforeEach(() => { getServerSessionMock.mockResolvedValue({ user: { role: 'ADMIN' } }) })
    afterEach(() => { process.env = env })

    it('admin olmayana 403', async () => {
        getServerSessionMock.mockResolvedValue({ user: { role: 'USER' } })
        expect((await GET()).status).toBe(403)
    })

    it('yönetim özetinin sayılarını ve eksik servis adlarını döndürür, anahtar değerini döndürmez', async () => {
        process.env = { ...env, OPENAI_API_KEY: '', RESEND_API_KEY: 're_gizli', CLOUDINARY_API_KEY: '' }
        const body = await (await GET()).json()
        expect(body).toMatchObject({ users: 7, reports: 34, weekReports: 12, unverified: 2, districtPrices: 0, akifCostUsd: 1.84, missingServices: ['Akif', 'Görsel yükleme'] })
        expect(JSON.stringify(body)).not.toContain('re_gizli')
    })
})
