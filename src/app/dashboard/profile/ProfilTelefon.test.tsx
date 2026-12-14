/** @jest-environment jsdom */
import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom'
import { ProfilTelefon } from './ProfilTelefon'

const signOut = jest.fn()
jest.mock('next-auth/react', () => ({ signOut: (...a: unknown[]) => signOut(...a) }))

let hata = false
beforeEach(() => {
    hata = false
    jest.clearAllMocks()
    global.fetch = jest.fn((url: string) => {
        if (hata) return Promise.resolve({ ok: false, json: () => Promise.resolve({}) })
        const veri = url.includes('dashboard') ? { stats: { reportCount: 3, unreadMessageCount: 0 } }
            : url.includes('projects') ? { projects: [{}, {}] }
                : { notifications: [{ read: false }, { read: true }] }
        return Promise.resolve({ ok: true, json: () => Promise.resolve(veri) })
    }) as unknown as typeof fetch
})

const props = { ad: 'Ahmet Yılmaz', eposta: 'ornek@mail.com', dogrulandi: true, avatarUrl: null, basHarfler: 'AY', yuzde: 100, yonetici: false }
const satir = (ad: string) => screen.getByRole('link', { name: new RegExp('^' + ad) })

it('gerçek sayaçları satırlara yazar', async () => {
    render(<ProfilTelefon {...props} />)
    expect(await screen.findByText('3')).toBeInTheDocument()
    expect(satir('Raporlarım')).toHaveTextContent('3')
    expect(satir('Projelerim')).toHaveTextContent('2')
    expect(satir('Bildirimler')).toHaveTextContent('1')
    expect(satir('Mesajlar')).not.toHaveTextContent('0')
    expect(screen.getByText('ornek@mail.com · doğrulandı')).toBeInTheDocument()
})

it('istek başarısızsa sayı yazmaz, satırlar durur', async () => {
    hata = true
    render(<ProfilTelefon {...props} />)
    await Promise.resolve()
    expect(satir('Raporlarım')).toHaveTextContent(/^Raporlarım$/)
    expect(satir('Projelerim')).toHaveTextContent(/^Projelerim$/)
})

it('bugünkü telefon menüsündeki tüm hedefler bağlantı olarak durur', () => {
    const { container } = render(<ProfilTelefon {...props} />)
    const hrefler = Array.from(container.querySelectorAll('a')).map((a) => a.getAttribute('href'))
    for (const h of ['/dashboard/reports', '/dashboard/projects', '/dashboard/favorites', '/dashboard/listings', '/dashboard/akif-projeler', '/inbox', '/notifications', '/dashboard/profile/edit', '/dashboard/settings', '/privacy', '/terms', '/contact']) {
        expect(hrefler).toContain(h)
    }
})

it('yönetici değilse Yönetim paneli yok, yöneticide var', () => {
    const { unmount } = render(<ProfilTelefon {...props} />)
    expect(screen.queryByRole('link', { name: /Yönetim paneli/ })).toBeNull()
    unmount()
    render(<ProfilTelefon {...props} yonetici />)
    expect(screen.getByRole('link', { name: /Yönetim paneli/ })).toHaveAttribute('href', '/admin')
})

it('%100 altında "Profili tamamla · %50", Çıkış yap çalışır', async () => {
    render(<ProfilTelefon {...props} yuzde={50} dogrulandi={false} />)
    expect(screen.getByRole('link', { name: 'Profili tamamla · %50' })).toHaveAttribute('href', '/dashboard/profile/edit')
    expect(screen.getByText('ornek@mail.com')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Çıkış yap' }))
    expect(signOut).toHaveBeenCalled()
})
