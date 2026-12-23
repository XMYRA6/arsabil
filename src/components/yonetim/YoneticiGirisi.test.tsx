/** @jest-environment jsdom */
import { render } from '@testing-library/react'

const replace = jest.fn()
let yol = '/'
let rol: string | undefined = 'ADMIN'
let telefon: boolean | null = true
jest.mock('next/navigation', () => ({ usePathname: () => yol, useRouter: () => ({ replace }) }))
jest.mock('next-auth/react', () => ({ useSession: () => ({ data: rol ? { user: { role: rol } } : null }) }))
jest.mock('@/components/apple/useTelefon', () => ({ useTelefon: () => telefon }))

import { YoneticiGirisi, musteriGorunumunuSec } from './YoneticiGirisi'

beforeEach(() => { replace.mockClear(); sessionStorage.clear(); yol = '/'; rol = 'ADMIN'; telefon = true })

it('telefonda admin ana sayfaya gelince panele yönlenir', () => {
    render(<YoneticiGirisi />)
    expect(replace).toHaveBeenCalledWith('/admin')
})

it.each([
    ['normal kullanıcı', () => { rol = 'USER' }],
    ['oturum yok', () => { rol = undefined }],
    ['masaüstü', () => { telefon = false }],
    ['başka sayfa', () => { yol = '/hesapla' }],
    ['müşteri görünümü seçilmiş', () => { musteriGorunumunuSec() }],
])('%s: yönlendirmez', (_ad, kur) => {
    kur()
    render(<YoneticiGirisi />)
    expect(replace).not.toHaveBeenCalled()
})
