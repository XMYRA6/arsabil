import { parselYolu } from './parselSiniri'

const kare = (dLng: number, dLat: number) => ({
    type: 'Polygon',
    coordinates: [[[39, 41], [39 + dLng, 41], [39 + dLng, 41 + dLat], [39, 41 + dLat], [39, 41]]],
})
const noktalar = (d: string) => [...d.matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map(m => [Number(m[1]), Number(m[2])])
const olcu = (d: string) => {
    const p = noktalar(d)
    const x = p.map(n => n[0]); const y = p.map(n => n[1])
    return { gen: Math.max(...x) - Math.min(...x), yuk: Math.max(...y) - Math.min(...y), p }
}

describe('parselYolu', () => {
    it('gercek sinirin en-boy oranini enlem duzeltmesiyle korur ve kutuya sigdirir', () => {
        // Enlem 41°: boylam derecesi cos(41°)≈0.755 kat kisadir.
        const o = olcu(parselYolu(kare(0.002, 0.001), 100, 100)!)
        expect(o.gen / o.yuk).toBeCloseTo(2 * Math.cos((41.0005 * Math.PI) / 180), 1)
        expect(o.gen).toBeLessThanOrEqual(100)
        expect(o.yuk).toBeLessThanOrEqual(100)
        expect(o.p).toHaveLength(4)
    })

    it('kuzey yukarida: buyuk enlem kucuk y', () => {
        const p = noktalar(parselYolu(kare(0.001, 0.001), 100, 100)!)
        expect(p[0][1]).toBeGreaterThan(p[2][1])
    })

    it('MultiPolygon ilk parcasini cizer', () => {
        const g = { type: 'MultiPolygon', coordinates: [kare(0.001, 0.001).coordinates] }
        expect(parselYolu(g, 60, 40)).toMatch(/^M.*Z$/)
    })

    it('geometri yoksa ya da bozuksa null', () => {
        expect(parselYolu(null, 60, 40)).toBeNull()
        expect(parselYolu({ type: 'Polygon', coordinates: [] }, 60, 40)).toBeNull()
        expect(parselYolu({ type: 'Point', coordinates: [39, 41] }, 60, 40)).toBeNull()
    })
})
