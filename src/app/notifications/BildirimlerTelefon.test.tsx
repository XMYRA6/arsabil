/** @jest-environment jsdom */
import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom'
import { BildirimlerTelefon } from './BildirimlerTelefon'

const simdi = new Date().toISOString()
const eski = new Date(Date.now() - 3 * 86_400_000).toISOString()
const b = (id: string, ek: object = {}) => ({ id, type: 'MESAJ_VAR', title: `Başlık ${id}`, body: `Metin ${id}`, read: false, entityId: 'e1', createdAt: simdi, ...ek })
const temel = () => ({ yukleniyor: false, hata: false, onOku: jest.fn(), onTumunuOku: jest.fn() })

it('bugünkü ve eski bildirimleri ayrı gruplar; boş grup çizilmez', () => {
    const { rerender } = render(<BildirimlerTelefon {...temel()} bildirimler={[b('1'), b('2', { createdAt: eski })]} />)
    expect(screen.getByRole('heading', { name: 'Bugün' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Daha önce' })).toBeInTheDocument()
    rerender(<BildirimlerTelefon {...temel()} bildirimler={[b('1')]} />)
    expect(screen.queryByRole('heading', { name: 'Daha önce' })).toBeNull()
})

it('satıra dokunmak okundu sayar; bağlantısız satır düğmedir; okunmuş bağlantısız satır düğme değildir', async () => {
    const p = temel()
    render(<BildirimlerTelefon {...p} bildirimler={[b('1'), b('2', { type: 'DIGER', entityId: null }), b('3', { type: 'DIGER', entityId: null, read: true })]} />)
    const bag = screen.getByRole('link', { name: /Başlık 1/ })
    bag.addEventListener('click', (e) => e.preventDefault())
    await userEvent.click(bag)
    await userEvent.click(screen.getByRole('button', { name: /Başlık 2/ }))
    expect(p.onOku.mock.calls).toEqual([['1'], ['2']])
    expect(screen.queryByRole('button', { name: /Başlık 3/ })).toBeNull()
})

it('okunmamış yoksa "Tümünü okundu yap" görünmez', async () => {
    const p = temel()
    const { rerender } = render(<BildirimlerTelefon {...p} bildirimler={[b('1')]} />)
    await userEvent.click(screen.getByRole('button', { name: 'Tümünü okundu yap' }))
    expect(p.onTumunuOku).toHaveBeenCalled()
    rerender(<BildirimlerTelefon {...p} bildirimler={[b('1', { read: true })]} />)
    expect(screen.queryByRole('button', { name: 'Tümünü okundu yap' })).toBeNull()
})

it('boşken "Bildirim yok"; hatada alert', () => {
    const { rerender } = render(<BildirimlerTelefon {...temel()} bildirimler={[]} />)
    expect(screen.getByText('Bildirim yok')).toBeInTheDocument()
    rerender(<BildirimlerTelefon {...temel()} bildirimler={[]} hata />)
    expect(screen.getByRole('alert')).toHaveTextContent('Bildirimler yüklenemedi')
    expect(screen.queryByText('Bildirim yok')).toBeNull()
})

it('her satırda zamanı yazar', () => {
    render(<BildirimlerTelefon {...temel()} bildirimler={[b('1'), b('2', { createdAt: eski })]} />)
    expect(screen.getByText('Şimdi')).toBeInTheDocument()
    expect(screen.getByText('3 gün önce')).toBeInTheDocument()
})

it('okunmamış bildirim açılmadan okundu yapılabilir', async () => {
    const p = temel()
    render(<BildirimlerTelefon {...p} bildirimler={[b('1'), b('2', { read: true })]} />)
    const dugmeler = screen.getAllByRole('button', { name: 'Okundu işaretle' })
    expect(dugmeler).toHaveLength(1)
    await userEvent.click(dugmeler[0])
    expect(p.onOku).toHaveBeenCalledWith('1')
})
