/** @jest-environment jsdom */
import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom'
import { AyarlarTelefon } from './AyarlarTelefon'

const signOut = jest.fn()
jest.mock('next-auth/react', () => ({ signOut: (...a: unknown[]) => signOut(...a) }))

let yanit: { ok: boolean; message?: string } = { ok: true }
beforeEach(() => {
    jest.clearAllMocks()
    localStorage.clear()
    yanit = { ok: true }
    window.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
    global.fetch = jest.fn(() => Promise.resolve({ ok: yanit.ok, json: () => Promise.resolve({ message: yanit.message }) })) as unknown as typeof fetch
})

const prefs = { mesaj: true, teklif: false, ilan: true }
const ciz = (ek: Partial<React.ComponentProps<typeof AyarlarTelefon>> = {}) =>
    render(<AyarlarTelefon prefs={prefs} yukleniyor={false} hata={false} onDegistir={jest.fn(() => Promise.resolve(true))} {...ek} />)

it('yalnız üç e-posta seçeneği vardır', () => {
    ciz()
    expect(screen.getAllByRole('switch')).toHaveLength(3)
    expect(screen.getByRole('switch', { name: 'Teklifler' })).toHaveAttribute('aria-checked', 'false')
    expect(screen.queryByText('Fiyat değişimi')).toBeNull()
})

it('anahtar değişince kaydeder; başarısızsa hata gösterir', async () => {
    const onDegistir = jest.fn(() => Promise.resolve(false))
    ciz({ onDegistir })
    await userEvent.click(screen.getByRole('switch', { name: 'Teklifler' }))
    expect(onDegistir).toHaveBeenCalledWith({ mesaj: true, teklif: true, ilan: true })
    expect(await screen.findByRole('alert')).toHaveTextContent('kaydedilemedi')
})

it('tercihler yüklenemediyse anahtarlar pasif ve hata görünür', () => {
    ciz({ hata: true })
    for (const a of screen.getAllByRole('switch')) expect(a).toBeDisabled()
    expect(screen.getByRole('alert')).toHaveTextContent('yüklenemedi')
})

it('Sistem seçimi saklanır', async () => {
    ciz()
    await userEvent.click(screen.getByRole('button', { name: 'Sistem' }))
    expect(localStorage.getItem('arsabil-theme')).toBe('system')
    expect(screen.getByRole('button', { name: 'Sistem' })).toHaveAttribute('aria-pressed', 'true')
})

const sil = () => userEvent.click(screen.getByRole('button', { name: 'Hesabımı kalıcı olarak sil' }))
const ac = () => userEvent.click(screen.getByRole('button', { name: 'Hesabımı sil' }))

it('boş şifreyle silme isteği gitmez', async () => {
    ciz()
    await ac()
    expect(screen.getByText(/varsa ilanların ile mesajların kalıcı olarak silinir/)).toBeInTheDocument()
    await sil()
    expect(screen.getByRole('alert')).toHaveTextContent('Şifreni girmelisin.')
    expect(global.fetch).not.toHaveBeenCalled()
})

it('yanlış şifrede sunucu mesajı görünür ve sayfa açık kalır', async () => {
    yanit = { ok: false, message: 'Şifre yanlış.' }
    ciz()
    await ac()
    await userEvent.type(screen.getByLabelText('Şifre'), 'yanlis')
    await sil()
    expect(await screen.findByRole('alert')).toHaveTextContent('Şifre yanlış.')
    expect(screen.getByLabelText('Şifre')).toBeInTheDocument()
    expect(signOut).not.toHaveBeenCalled()
})

it('başarılı silmede çıkış yapılır', async () => {
    ciz()
    await ac()
    await userEvent.type(screen.getByLabelText('Şifre'), 'dogru123')
    await sil()
    await waitFor(() => expect(signOut).toHaveBeenCalledWith({ callbackUrl: '/' }))
    expect(global.fetch).toHaveBeenCalledWith('/api/user/account', expect.objectContaining({ method: 'DELETE', body: JSON.stringify({ password: 'dogru123' }) }))
})

it('Vazgeç şifreyi ve hatayı temizler', async () => {
    ciz()
    await ac()
    await userEvent.type(screen.getByLabelText('Şifre'), 'abc')
    await userEvent.click(screen.getByRole('button', { name: 'Vazgeç' }))
    await ac()
    expect(screen.getByLabelText('Şifre')).toHaveValue('')
})

it('veri indirme başarısızsa hata görünür', async () => {
    yanit = { ok: false }
    ciz()
    await userEvent.click(screen.getByRole('button', { name: 'Verilerimi indir' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Veri indirme sırasında bir hata oluştu.')
})
