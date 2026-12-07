const getServerSessionMock = jest.fn()
const createMock = jest.fn()
const allocateRaporNoMock = jest.fn()
const loadBolgeVerisiMock = jest.fn()
const renderMock = jest.fn()

jest.mock('next-auth/next', () => ({
  getServerSession: (...a: unknown[]) => getServerSessionMock(...a),
}))
jest.mock('@/lib/auth', () => ({ authOptions: {} }))
jest.mock('@/lib/prisma', () => ({
  prisma: { feasibilityReport: { create: (...a: unknown[]) => createMock(...a) } },
}))
jest.mock('@/lib/onfizibilite/raporNo', () => ({
  allocateRaporNo: (...a: unknown[]) => allocateRaporNoMock(...a),
}))
jest.mock('@/lib/onfizibilite/bolgeVerisi', () => ({
  loadBolgeVerisi: (...a: unknown[]) => loadBolgeVerisiMock(...a),
}))
jest.mock('@/lib/pdf/onfizibilite/render', () => ({
  renderOnFizibilitePdf: (...a: unknown[]) => renderMock(...a),
}))

import { Prisma } from '@prisma/client'
import { POST } from '../route'
import { resetRateLimits } from '@/lib/rate-limit'

const KONUM = { il: 'İstanbul', ilce: 'Kadıköy', mahalle: 'Moda', adaNo: '12', parselNo: '3', areaSqm: 800 }

const govde = (over: Record<string, unknown> = {}, girdiOver: Record<string, unknown> = {}) => ({
  girdi: {
    x: 0.4,
    L: 1.2,
    Ad: 120,
    P: 25_000,
    K: 1.2,
    Sd: 12,
    Aa: 800,
    isRiskEnabled: false,
    R: 1,
    isExcavationEnabled: false,
    excavationMode: 'percentage',
    Z: 0,
    MzOriginal: 0,
    landCostModel: 'proportional',
    ...girdiOver,
  },
  teklifX: 0.42,
  kalite: { tier: 'orta', levels: { standart: 1, orta: 1.2, luks: 1.4 } },
  konum: KONUM,
  ...over,
})

const istek = (body: unknown, ip = '203.0.113.5') =>
  new Request('http://localhost/api/onfizibilite-raporu', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })

const BOLGE = {
  arsa: { olcek: 'ilce', p25: 20_000, ortanca: 30_000, p75: 40_000, ilanSayisi: 20, tarih: '2026-11-01T00:00:00.000Z' },
  trend: [],
  konut: null,
}

describe('POST /api/onfizibilite-raporu', () => {
  beforeEach(() => {
    resetRateLimits()
    getServerSessionMock.mockReset().mockResolvedValue(null)
    createMock.mockReset().mockResolvedValue({ id: 'r1' })
    allocateRaporNoMock.mockReset().mockResolvedValue('AB-2026-00007')
    loadBolgeVerisiMock.mockReset().mockResolvedValue(BOLGE)
    renderMock.mockReset().mockResolvedValue(Buffer.from('%PDF-1.4 test'))
  })

  it('geçerli gövde → 200 PDF, kayıt 1 kez yazılır', async () => {
    const res = await POST(istek(govde()))
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toBe('application/pdf')
    expect(res.headers.get('content-disposition')).toBe(
      'attachment; filename="ArsaBil-OnFizibilite-AB-2026-00007.pdf"',
    )
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(Buffer.from(await res.arrayBuffer()).toString()).toBe('%PDF-1.4 test')

    expect(loadBolgeVerisiMock).toHaveBeenCalledTimes(1)
    expect(loadBolgeVerisiMock.mock.calls[0][1]).toEqual(KONUM)
    expect(loadBolgeVerisiMock.mock.calls[0][2]).toBe(120) // daireM2 = girdi.Ad

    expect(createMock).toHaveBeenCalledTimes(1)
    const data = createMock.mock.calls[0][0].data
    expect(data.reportNo).toBe('AB-2026-00007')
    expect(data.userId).toBeNull()
    expect(data.input.girdi.Ad).toBe(120)
    expect(data.model.raporNo).toBe('AB-2026-00007')
    expect(data.location).toEqual(KONUM)
    expect(data.dataScale).toBe('ilce')
    expect(data.model.olcek).toBe('ilce')

    expect(renderMock).toHaveBeenCalledTimes(1)
    expect(renderMock.mock.calls[0][0].raporNo).toBe('AB-2026-00007')
  })

  it.each<[string, unknown]>([
    ['Ad: -5', govde({}, { Ad: -5 })],
    ['x: 1.5', govde({}, { x: 1.5 })],
    ['P: NaN (JSON null)', govde({}, { P: NaN })],
    ['girdi eksik', { ...govde(), girdi: undefined }],
    ['gövde JSON değil', '{bozuk json'],
    ['levels 1e300', govde({ kalite: { tier: 'orta', levels: { standart: 1, orta: 1e300, luks: 1.4 } } })],
    ['levels 6', govde({ kalite: { tier: 'orta', levels: { standart: 1, orta: 1.2, luks: 6 } } })],
    ['MzOriginal 1e13', govde({}, { MzOriginal: 1e13 })],
    ['areaSqm 1e8', govde({ konum: { ...KONUM, areaSqm: 1e8 } })],
    ['L ile levels[tier] uyuşmuyor', govde({}, { L: 1.4 })],
  ])('geçersiz gövde (%s) → 400, numara ayrılmaz, kayıt yazılmaz', async (_ad, body) => {
    const res = await POST(istek(body))
    expect(res.status).toBe(400)
    const json = await res.json()
    expect(typeof json.error).toBe('string')
    expect(allocateRaporNoMock).not.toHaveBeenCalled()
    expect(createMock).not.toHaveBeenCalled()
    expect(renderMock).not.toHaveBeenCalled()
  })

  it('comparable mod → 400 Türkçe hata, numara ayrılmaz, kayıt yazılmaz (R17)', async () => {
    const res = await POST(istek(govde({}, { landCostModel: 'comparable', districtLandPricePerM2: 30_000 })))
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'Emsal arsa modelinde rapor henüz desteklenmiyor.' })
    expect(allocateRaporNoMock).not.toHaveBeenCalled()
    expect(createMock).not.toHaveBeenCalled()
    expect(renderMock).not.toHaveBeenCalled()
  })

  it('40 KB gövde → 413, numara ayrılmaz, kayıt yazılmaz', async () => {
    const res = await POST(istek({ ...govde(), dolgu: 'a'.repeat(40 * 1024) }))
    expect(res.status).toBe(413)
    expect(await res.json()).toEqual({ error: 'İstek çok büyük.' })
    expect(allocateRaporNoMock).not.toHaveBeenCalled()
    expect(createMock).not.toHaveBeenCalled()
    expect(renderMock).not.toHaveBeenCalled()
  })

  it('aynı IP’den 11. istek → 429 + Retry-After, numara ayrılmaz', async () => {
    for (let i = 0; i < 10; i++) {
      expect((await POST(istek(govde()))).status).toBe(200)
    }
    allocateRaporNoMock.mockClear()
    createMock.mockClear()
    const res = await POST(istek(govde()))
    expect(res.status).toBe(429)
    expect(await res.json()).toEqual({ error: 'Çok fazla istek, biraz sonra tekrar dene.' })
    expect(Number(res.headers.get('Retry-After'))).toBeGreaterThan(0)
    expect(allocateRaporNoMock).not.toHaveBeenCalled()
    expect(createMock).not.toHaveBeenCalled()

    // başka IP etkilenmez
    expect((await POST(istek(govde(), '198.51.100.9'))).status).toBe(200)
  })

  it('oturum varsa userId yazılır', async () => {
    getServerSessionMock.mockResolvedValue({ user: { id: 'u42' } })
    await POST(istek(govde()))
    expect(createMock.mock.calls[0][0].data.userId).toBe('u42')
  })

  it('konum: null → bölge okunmaz, boş bölge; location JsonNull', async () => {
    const res = await POST(istek(govde({ konum: null })))
    expect(res.status).toBe(200)
    expect(loadBolgeVerisiMock).not.toHaveBeenCalled()
    const data = createMock.mock.calls[0][0].data
    expect(data.model.bolge).toEqual({ arsa: null, trend: [], konut: null })
    expect(data.location).toBe(Prisma.JsonNull)
    expect(data.dataScale).toBeNull()
    expect(renderMock.mock.calls[0][0].bolge).toEqual({ arsa: null, trend: [], konut: null })
  })

  it('render hatası → 500, kayıt kalır', async () => {
    const errSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
    renderMock.mockRejectedValue(new Error('yoga patladı'))
    const res = await POST(istek(govde()))
    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({ error: 'Rapor oluşturulamadı' })
    expect(createMock).toHaveBeenCalledTimes(1)
    expect(errSpy).toHaveBeenCalled()
    errSpy.mockRestore()
  })
})
