/** @jest-environment jsdom */
import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom'
import { DuzenleTelefon } from './DuzenleTelefon'

const temel = () => ({
    ad: 'Ahmet Yılmaz', basHarfler: 'AY', bio: 'merhaba', linkedin: '', website: '',
    onBio: jest.fn(), onLinkedin: jest.fn(), onWebsite: jest.fn(), onKaydet: jest.fn(),
    yukleniyor: false, kaydediliyor: false, kaydedildi: false, hata: false,
    avatarUrl: null, onFoto: jest.fn(() => Promise.resolve(true)),
})

it('Ad soyad düzenlenemez', () => {
    render(<DuzenleTelefon {...temel()} />)
    expect(screen.getByText('Ahmet Yılmaz')).toBeInTheDocument()
    expect(screen.queryByDisplayValue('Ahmet Yılmaz')).toBeNull()
})

it('Kaydet onKaydet çağırır; kaydedildi ve hata görünür', async () => {
    const p = temel()
    const { rerender } = render(<DuzenleTelefon {...p} />)
    await userEvent.click(screen.getByRole('button', { name: 'Kaydet' }))
    expect(p.onKaydet).toHaveBeenCalled()
    rerender(<DuzenleTelefon {...p} kaydedildi />)
    expect(screen.getByRole('status')).toHaveTextContent('Profil kaydedildi.')
    rerender(<DuzenleTelefon {...p} hata />)
    expect(screen.getByRole('alert')).toHaveTextContent('İşlem tamamlanamadı')
})

it('profil yüklenirken Kaydet pasif', () => {
    render(<DuzenleTelefon {...temel()} yukleniyor />)
    expect(screen.getByRole('button', { name: 'Kaydet' })).toBeDisabled()
})

it('fotoğraf seçilince onFoto dosyayla çağrılır; başarısızsa uyarı', async () => {
    const onFoto = jest.fn(() => Promise.resolve(false))
    render(<DuzenleTelefon {...temel()} onFoto={onFoto} />)
    const dosya = new File(['x'], 'a.png', { type: 'image/png' })
    await userEvent.upload(screen.getByLabelText('Fotoğrafı değiştir'), dosya)
    expect(onFoto).toHaveBeenCalledWith(dosya)
    expect(await screen.findByRole('alert')).toHaveTextContent('Fotoğraf yüklenemedi')
})

it('sayaç 300 sınırını gösterir', () => {
    render(<DuzenleTelefon {...temel()} />)
    expect(screen.getByText('7 / 300')).toBeInTheDocument()
    expect(screen.getByLabelText('Hakkımda')).toHaveAttribute('maxLength', '300')
})
