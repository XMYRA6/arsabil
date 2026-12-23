import { buildScenarioEngineInput, computeFullScenario } from '../scenarioEngine'
import type { EngineDefaults } from '../engineDefaults'

const defaults: EngineDefaults = {
  K: 1.3,
  sinifFiyatlari: { standart: 12000, orta: 14400, luks: 16800 },
}

const args = {
  x: 0.55, // müteahhit %45
  apartmentSize: 100,
  totalApartments: 20,
  birimMaliyet: undefined,
  kaliteSinifi: undefined as 'orta' | undefined,
  arsaAlani: 2000,
  defaults,
}

it('buildScenarioEngineInput maps to engine CalculationInput', () => {
  const input = buildScenarioEngineInput(args)
  expect(input.x).toBe(0.55)
  expect(input.L).toBe(1) // sınıf fiyatı her şey dahil
  expect(input.Ad).toBe(100)
  expect(input.P).toBe(14400) // birimMaliyet yoksa orta sınıf fiyatı
  expect(input.K).toBe(1.3)
  expect(input.Sd).toBe(20)
  expect(input.Aa).toBe(2000)
  expect(input.isRiskEnabled).toBe(false)
  expect(input.isExcavationEnabled).toBe(false)
})

it('totalApartments < 1 → count disabled (Sd undefined)', () => {
  const input = buildScenarioEngineInput({ ...args, totalApartments: 0 })
  expect(input.Sd).toBeUndefined()
})

it('computeFullScenario returns output + mapped scenarioFields + display', () => {
  const r = computeFullScenario(args)
  expect(r.output.FD_total).toBeGreaterThan(0)
  // scenarioFields mapped from engine
  expect(r.scenarioFields.landShareRatio).toBe(0.55)
  expect(r.scenarioFields.luxLevel).toBe(1)
  expect(r.scenarioFields.apartmentSize).toBe(100)
  expect(r.scenarioFields.arsaAlani).toBe(2000)
  expect(r.scenarioFields.totalApartments).toBe(20)
  expect(r.scenarioFields.riskLevel).toBe(0)
  expect(r.scenarioFields.builderProfit).toBe(1.3)
  expect(r.scenarioFields.iksaMode).toBe('off')
  expect(r.scenarioFields.marketPrice).toBe(0)
  expect(r.scenarioFields.fdTotal).toBe(r.output.FD_total)
  expect(r.scenarioFields.mi).toBe(r.output.Mi)
  expect(r.scenarioFields.ma).toBe(r.output.Ma)
  expect(r.scenarioFields.totalCost).toBe(r.output.M)
  expect(r.scenarioFields.sdx).toBe(r.output.Sdx)
  expect(r.scenarioFields.fa).toBe(r.output.FA)
  expect(r.scenarioFields.fabirim).toBe(r.output.FAbirim)
  // display
  expect(r.display.arsaPayiPct).toBeCloseTo(55, 5) // 0.55 * 100 — x is the land owner's share ratio
  expect(r.display.satisFiyati).toBe(r.output.FD_total)
  expect(r.display.toplamMaliyet).toBe(r.output.M)
  expect(r.display.sahibineDaire).toBe(r.output.Sdx)
})

it('kaliteSinifi luks → lüks sınıf fiyatı', () => {
  const input = buildScenarioEngineInput({ ...args, kaliteSinifi: 'luks' })
  expect(input.P).toBe(16800)
})
