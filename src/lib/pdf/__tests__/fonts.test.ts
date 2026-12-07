// @react-pdf/renderer ESM; jest (ts-jest/commonjs) onu cozemez — diger PDF
// testleri gibi mock'lanir.
jest.mock('@react-pdf/renderer', () => ({
  Font: { register: jest.fn(), registerHyphenationCallback: jest.fn() },
}))

import path from 'path'
// eslint-disable-next-line @typescript-eslint/no-require-imports
const fontkit = require('fontkit')
import { INTER_FILES } from '../fonts'

const TR = 'İıŞşĞğÇçÖöÜü'
describe.each(Object.values(INTER_FILES))('%s', (file) => {
  it('Türkçe glifleri içerir', () => {
    const f = fontkit.openSync(path.join(process.cwd(), 'public', 'fonts', file))
    for (const ch of TR) expect([ch, f.hasGlyphForCodePoint(ch.codePointAt(0)!)]).toEqual([ch, true])
  })
})

it('registerInterFonts iki kez çağrılınca bir kez kaydeder', () => {
  // Taze modül kaydı: fonts.ts'teki modül düzeyi bayrak false'tan başlar.
  jest.isolateModules(() => {
    /* eslint-disable @typescript-eslint/no-require-imports */
    const { Font } = require('@react-pdf/renderer')
    const { registerInterFonts } = require('../fonts')
    /* eslint-enable @typescript-eslint/no-require-imports */
    registerInterFonts('/fonts')
    registerInterFonts('/fonts')
    expect(Font.register).toHaveBeenCalledTimes(1)
    expect(Font.register).toHaveBeenCalledWith({
      family: 'Inter',
      fonts: [
        { src: '/fonts/Inter-Regular.ttf', fontWeight: 400 },
        { src: '/fonts/Inter-SemiBold.ttf', fontWeight: 600 },
        { src: '/fonts/Inter-Bold.ttf', fontWeight: 700 },
      ],
    })
    expect(Font.registerHyphenationCallback).toHaveBeenCalledTimes(1)
    expect(Font.registerHyphenationCallback.mock.calls[0][0]('kelime')).toEqual(['kelime'])
  })
})
