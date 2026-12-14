/** @jest-environment jsdom */
import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import LoginPage from './page'
import RegisterPage from '../register/page'

const push = jest.fn()
jest.mock('next-auth/react', () => ({ signIn: jest.fn() }))
jest.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))
jest.mock('@/components/home/useThemeZaman', () => ({ useThemeZaman: () => 'gunduz' }))

let telefon = false
let yanit = { ok: true, message: 'Sıfırlama talimatları gönderildi.' }

beforeEach(() => {
    jest.clearAllMocks()
    yanit = { ok: true, message: 'Sıfırlama talimatları gönderildi.' }
    window.matchMedia = ((query: string) => ({ matches: telefon && query === '(max-width: 768px)' })) as unknown as typeof window.matchMedia
    global.fetch = jest.fn(() => Promise.resolve({
        ok: yanit.ok,
        json: () => Promise.resolve({ message: yanit.message }),
    })) as unknown as typeof fetch
})

async function sifreIste(eposta: string) {
    render(<LoginPage />)
    await userEvent.click(screen.getByRole('button', { name: 'Şifremi unuttum' }))
    await userEvent.type(screen.getByLabelText('E-posta adresi'), eposta)
    await userEvent.click(screen.getByRole('button', { name: 'Bağlantı gönder' }))
}

async function formuDoldurKaydol(eposta: string) {
    await userEvent.type(screen.getByLabelText('Ad soyad'), 'Ahmet')
    await userEvent.type(screen.getByLabelText('E-posta adresi'), eposta)
    await userEvent.type(screen.getByLabelText('Şifre'), 'gizli123456')
    await userEvent.click(screen.getByRole('button', { name: 'Kayıt ol' }))
}

describe('giriş: e-posta durum ekranları', () => {
    it('telefonda şifre isteği sonrası durum ekranı açılır, tekrar gönderilebilir', async () => {
        telefon = true
        await sifreIste('a@b.com')
        expect(await screen.findByRole('heading', { name: 'E-postanı kontrol et' })).toBeInTheDocument()
        expect(screen.getByText(/a@b\.com adresine kayıtlı bir hesap varsa/)).toBeInTheDocument()
        await userEvent.click(screen.getByRole('button', { name: 'Tekrar gönder' }))
        expect(global.fetch).toHaveBeenCalledTimes(2)
    })

    it('tekrar gönderme başarısızsa hata gösterir', async () => {
        telefon = true
        await sifreIste('a@b.com')
        yanit = { ok: false, message: 'Çok fazla deneme.' }
        await userEvent.click(await screen.findByRole('button', { name: 'Tekrar gönder' }))
        expect(await screen.findByRole('alert')).toHaveTextContent('Çok fazla deneme.')
    })

    it('masaüstünde bugünkü davranış sürer: bant, ekran değişmez', async () => {
        telefon = false
        await sifreIste('a@b.com')
        expect(await screen.findByRole('alert')).toHaveTextContent('gönderildi')
        expect(screen.queryByRole('heading', { name: 'E-postanı kontrol et' })).toBeNull()
    })

    it('masaüstünde bağlantı hatası formda kalır, girişe atlamaz', async () => {
        telefon = false
        global.fetch = jest.fn(() => Promise.reject(new Error('ag yok'))) as unknown as typeof fetch
        // jest.spyOn kullanılmaz: testing-library onu sahte zamanlayıcı sanıyor.
        const sureler: unknown[] = []
        const asil = window.setTimeout
        window.setTimeout = ((is: TimerHandler, ms?: number, ...a: unknown[]) => { sureler.push(ms); return asil(is, ms, ...a) }) as typeof window.setTimeout
        await sifreIste('a@b.com')
        expect(await screen.findByRole('alert')).toHaveTextContent('Bağlantı hatası')
        window.setTimeout = asil
        expect(sureler).not.toContain(4000)
    })

    it('istek başarısızsa (429) durum ekranı açılmaz, mesaj formda kalır', async () => {
        telefon = true
        yanit = { ok: false, message: 'Çok fazla deneme.' }
        await sifreIste('a@b.com')
        expect(await screen.findByRole('alert')).toHaveTextContent('Çok fazla deneme.')
        expect(screen.queryByRole('heading', { name: 'E-postanı kontrol et' })).toBeNull()
    })

    it('telefonda kayıt sonrası doğrulama ekranı açılır, Giriş yap forma döner', async () => {
        telefon = true
        render(<LoginPage />)
        await userEvent.click(screen.getByRole('button', { name: 'Kayıt ol' }))
        await formuDoldurKaydol('a@b.com')
        expect(await screen.findByRole('heading', { name: 'E-postanı doğrula' })).toBeInTheDocument()
        expect(screen.queryByRole('button', { name: 'Tekrar gönder' })).toBeNull()
        await userEvent.click(screen.getByRole('button', { name: 'Giriş yap' }))
        expect(screen.getByRole('heading', { name: 'Tekrar hoş geldin' })).toBeInTheDocument()
    })
})

describe('/register', () => {
    it('telefonda kayıt sonrası doğrulama ekranı, Giriş yap /login’e gider', async () => {
        telefon = true
        render(<RegisterPage />)
        await formuDoldurKaydol('a@b.com')
        expect(await screen.findByRole('heading', { name: 'E-postanı doğrula' })).toBeInTheDocument()
        expect(push).not.toHaveBeenCalled()
        await userEvent.click(screen.getByRole('button', { name: 'Giriş yap' }))
        expect(push).toHaveBeenCalledWith('/login')
    })

    it('masaüstünde doğrudan /login’e gider', async () => {
        telefon = false
        render(<RegisterPage />)
        await formuDoldurKaydol('a@b.com')
        await waitFor(() => expect(push).toHaveBeenCalledWith('/login'))
    })
})
