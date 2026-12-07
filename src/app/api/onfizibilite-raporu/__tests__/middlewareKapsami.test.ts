jest.mock('next-auth/middleware', () => ({ withAuth: () => () => null }))

import { config } from '@/middleware'

/** Next'in bu basit matcher kalıplarını eşleme biçimi: ":path*" → isteğe bağlı alt yol, aksi tam eşleşme. */
function matcherRegex(kalip: string): RegExp {
  const kacisli = kalip.replace(/\/:path\*$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const sonek = kalip.endsWith('/:path*') ? '(?:/.*)?' : ''
  return new RegExp(`^${kacisli}${sonek}$`)
}

const kapsar = (yol: string) => config.matcher.some((k) => matcherRegex(k).test(yol))

describe('auth middleware kapsamı', () => {
  it('ön fizibilite raporu ucu oturum gerektirmez (middleware dışında)', () => {
    expect(kapsar('/api/onfizibilite-raporu')).toBe(false)
  })

  it('dönüşüm çalışıyor: korunan /api/reports altı hâlâ eşleşir', () => {
    expect(kapsar('/api/reports/abc')).toBe(true)
    expect(kapsar('/admin')).toBe(true)
  })
})
