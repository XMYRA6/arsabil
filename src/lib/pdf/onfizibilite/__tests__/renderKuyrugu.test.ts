// render.ts'nin sıralama + font sıfırlama mantığı. Gerçek renderer jest'te
// çalışmaz (ESM / yoga import.meta), bu yüzden renderToBuffer ve Font mock'lanır.
const olaylar: string[] = []
const aileler: Record<string, unknown> = {}
const bekleyenler: Array<{ coz: (b: Buffer) => void; reddet: (e: Error) => void }> = []

jest.mock('@react-pdf/renderer', () => ({
  Font: {
    register: jest.fn(({ family }: { family: string }) => {
      olaylar.push(`register:${family}`)
      aileler[family] = { yeni: true }
    }),
    registerHyphenationCallback: jest.fn(),
    getRegisteredFonts: jest.fn(() => aileler),
  },
  renderToBuffer: jest.fn(
    () =>
      new Promise<Buffer>((coz, reddet) => {
        olaylar.push('render:basla')
        bekleyenler.push({ coz, reddet })
      }),
  ),
}))
jest.mock('../OnFizibiliteDocument', () => ({ OnFizibiliteDocument: () => null }))

import { renderOnFizibilitePdf } from '../render'
import { ornekModel } from '../__fixtures__/model'

const birTur = () => new Promise((r) => setImmediate(r))

beforeEach(() => {
  olaylar.length = 0
  bekleyenler.length = 0
  for (const k of Object.keys(aileler)) delete aileler[k]
})

it('eşzamanlı istekler sırayla render edilir; her render öncesi Inter taze kaydedilir', async () => {
  aileler.Inter = { eski: true } // önceki render'dan kalan (glif önbelleği kirli) aile
  const m = ornekModel()
  const p1 = renderOnFizibilitePdf(m)
  const p2 = renderOnFizibilitePdf(m)
  await birTur()

  // Yalnız ilki başladı; eski Inter atılıp yeniden kaydedildi.
  expect(olaylar).toEqual(['register:Inter', 'render:basla'])
  expect(aileler.Inter).toEqual({ yeni: true })

  aileler.Inter = { eski: true }
  bekleyenler[0].coz(Buffer.from('bir'))
  await expect(p1).resolves.toEqual(Buffer.from('bir'))
  await birTur()

  // İkincisi ancak ilki bitince ve yine taze fontla başladı.
  expect(olaylar).toEqual(['register:Inter', 'render:basla', 'register:Inter', 'render:basla'])
  expect(aileler.Inter).toEqual({ yeni: true })
  bekleyenler[1].coz(Buffer.from('iki'))
  await expect(p2).resolves.toEqual(Buffer.from('iki'))
})

it('başarısız bir render kuyruğu kilitlemez', async () => {
  const m = ornekModel()
  const p1 = renderOnFizibilitePdf(m)
  const p2 = renderOnFizibilitePdf(m)
  await birTur()
  bekleyenler[0].reddet(new Error('bozuk'))
  await expect(p1).rejects.toThrow('bozuk')
  await birTur()
  expect(bekleyenler).toHaveLength(2)
  bekleyenler[1].coz(Buffer.from('ok'))
  await expect(p2).resolves.toEqual(Buffer.from('ok'))
})
