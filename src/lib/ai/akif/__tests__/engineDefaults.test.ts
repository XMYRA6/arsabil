import { resolveEngineDefaults } from '../gateway/engineDefaults'
import { buildScenarioEngineInput } from '../gateway/scenarioEngine'
import type { EngineDefaultsDb } from '../gateway/engineDefaults'

const db = (ayar: { hesaplaLimitleri?: unknown } | null, kar: number | null = null): EngineDefaultsDb => ({
  globalSettings: { findUnique: async () => ayar },
  profitLevel: { findFirst: async () => (kar === null ? null : { value: kar }) },
})

const panel = {
  siniflar: [
    { ad: 'Ekonomik', fiyat: 32000, tier: 'standart' },
    { ad: 'Standart', fiyat: 48000, tier: 'orta' },
    { ad: 'Lüks', fiyat: 70000, tier: 'luks' },
  ],
}

const girdi = { x: 0.6, apartmentSize: 100, totalApartments: 10, arsaAlani: 500 }

describe('Akif motor varsayılanları', () => {
  it('birim fiyatı yönetim panelindeki inşaat sınıflarından alır', async () => {
    const d = await resolveEngineDefaults(db({ hesaplaLimitleri: panel }, 1.4))
    expect(d).toEqual({ K: 1.4, sinifFiyatlari: { standart: 32000, orta: 48000, luks: 70000 } })
  })

  it('ayar satırı yoksa telefon ekranıyla aynı varsayılanları kullanır', async () => {
    const d = await resolveEngineDefaults(db(null))
    expect(d).toEqual({ K: 1.3, sinifFiyatlari: { standart: 30000, orta: 45000, luks: 65000 } })
  })

  it.each([['standart', 32000], ['orta', 48000], ['luks', 70000], [undefined, 48000]] as const)(
    '%s sınıfında motor o sınıfın fiyatını katsayısız kullanır',
    async (kaliteSinifi, fiyat) => {
      const defaults = await resolveEngineDefaults(db({ hesaplaLimitleri: panel }))
      const input = buildScenarioEngineInput({ ...girdi, birimMaliyet: undefined, kaliteSinifi, defaults })
      expect([input.P, input.L]).toEqual([fiyat, 1])
    },
  )

  it('elle verilen birim maliyet sınıfla çarpılmaz', async () => {
    const defaults = await resolveEngineDefaults(db({ hesaplaLimitleri: panel }))
    const input = buildScenarioEngineInput({ ...girdi, birimMaliyet: 20000, kaliteSinifi: 'luks', defaults })
    expect([input.P, input.L]).toEqual([20000, 1])
  })
})
