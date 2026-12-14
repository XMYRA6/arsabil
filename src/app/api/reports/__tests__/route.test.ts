const getServerSessionMock = jest.fn()
const createMock = jest.fn()
const findFirstMock = jest.fn()

jest.mock('next-auth/next', () => ({
    getServerSession: (...args: unknown[]) => getServerSessionMock(...args),
}))
jest.mock('@/lib/auth', () => ({ authOptions: {} }))
jest.mock('@/lib/plan', () => ({ checkPlanLimit: () => Promise.resolve({ allowed: true }) }))
jest.mock('@/lib/prisma', () => ({
    prisma: {
        report: {
            create: (...args: unknown[]) => createMock(...args),
            findFirst: (...args: unknown[]) => findFirstMock(...args),
        },
    },
}))

import { POST } from '../route'
import { GET } from '../[id]/route'

const GIRDI = {
    apartmentSize: 120, globalUnitPrice: 40000, birimMaliyetKaynagi: { tur: 'elle' }, luxTier: 'luks',
    landShareRatio: 40, builderProfit: 1.5, riskLevel: 10, riskKaynagi: { tur: 'elle' },
    iksaMode: 'percentage', iksaPercentage: 7, iksaManualTL: 0, arsaAlani: 500, isAaEnabled: true,
    manualMarketPrice: '8.000.000', parcelContext: null,
}

const kaydet = (input: unknown) => POST(new Request('http://localhost/api/reports', {
    method: 'POST',
    body: JSON.stringify({ title: 't', input }),
}))
const oku = () => GET(new Request('http://localhost/api/reports/r1'), { params: Promise.resolve({ id: 'r1' }) })

beforeEach(() => {
    jest.clearAllMocks()
    getServerSessionMock.mockResolvedValue({ user: { id: 'u1' } })
    createMock.mockResolvedValue({ id: 'r1' })
})

describe('POST /api/reports', () => {
    it('girdileri rapora kaydeder, bilinmeyen alanları atar', async () => {
        await kaydet({ ...GIRDI, fazla: 'x' })
        expect(createMock.mock.calls[0][0].data.input).toEqual(GIRDI)
    })

    it('bozuk girdiyi kaydetmez, rapor yine oluşur', async () => {
        const res = await kaydet({ apartmentSize: 'abc' })
        expect(res.status).toBe(201)
        expect(createMock.mock.calls[0][0].data.input).toBeUndefined()
    })
})

describe('GET /api/reports/[id]', () => {
    it('oturum yoksa 401', async () => {
        getServerSessionMock.mockResolvedValue(null)
        expect((await oku()).status).toBe(401)
        expect(findFirstMock).not.toHaveBeenCalled()
    })

    it('yalnız kendi raporunu arar, yoksa 404', async () => {
        findFirstMock.mockResolvedValue(null)
        expect((await oku()).status).toBe(404)
        expect(findFirstMock).toHaveBeenCalledWith({ where: { id: 'r1', userId: 'u1' } })
    })

    it('raporu döner', async () => {
        findFirstMock.mockResolvedValue({ id: 'r1', input: GIRDI })
        expect(await (await oku()).json()).toEqual({ success: true, report: { id: 'r1', input: GIRDI } })
    })
})
