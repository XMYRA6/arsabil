/** @jest-environment jsdom */
import fs from 'fs'
import path from 'path'
import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import { IlTelefon, type IlTelefonVeri } from './IlTelefon'

const veri: IlTelefonVeri = {
    ad: 'İzmir', medyan: 11200, emsal: 320, degisim3a: 6.2,
    noktalar: [{ ay: '2026-05', deger: 9000 }, { ay: '2026-06', deger: 10000 }, { ay: '2026-07', deger: 11200 }],
    ilceler: [
        { ad: 'Çeşme', href: '/arsa-fiyatlari/izmir/cesme', medyan: 24500, emsal: 40 },
        { ad: 'Torbalı', href: '/arsa-fiyatlari/izmir/torbali', medyan: null, emsal: 2 },
    ],
}

it('il adı başlıkta, ortalama m² fiyatı büyük yazılır', () => {
    render(<IlTelefon veri={veri} />)
    expect(screen.getByRole('heading', { level: 1, name: 'İzmir' })).toBeInTheDocument()
    expect(screen.getByText('11.200 ₺')).toBeInTheDocument()
    expect(screen.getByText(/Ortalama m² fiyatı/)).toBeInTheDocument()
})

it('değişim varsa "Son 3 ayda +%6,2" yazar; null ise satır yok', () => {
    const { rerender } = render(<IlTelefon veri={veri} />)
    expect(screen.getByText('Son 3 ayda +%6,2')).toBeInTheDocument()
    rerender(<IlTelefon veri={{ ...veri, degisim3a: null }} />)
    expect(screen.queryByText(/Son 3 ayda/)).toBeNull()
})

it('noktalar varsa çubuk çizer, son çubuk vurgulu; yoksa çubuk grubu yok', () => {
    const { rerender } = render(<IlTelefon veri={veri} />)
    const grup = screen.getByRole('img', { name: /fiyat/i })
    const cubuklar = grup.querySelectorAll('[data-cubuk]')
    expect(cubuklar).toHaveLength(3)
    expect(cubuklar[2]).toHaveAttribute('data-son', 'true')
    expect(cubuklar[0]).not.toHaveAttribute('data-son')
    rerender(<IlTelefon veri={{ ...veri, noktalar: [] }} />)
    expect(screen.queryByRole('img')).toBeNull()
})

it('çubuk yüksekliği orantılı ve en az görünür yükseklikte', () => {
    render(<IlTelefon veri={veri} />)
    const c = [...screen.getByRole('img', { name: /fiyat/i }).querySelectorAll<HTMLElement>('[data-cubuk]')]
    const h = c.map((e) => parseFloat(e.style.height))
    expect(h[2]).toBe(100)
    expect(h[0]).toBeLessThan(h[1])
    expect(Math.min(...h)).toBeGreaterThanOrEqual(8)
})

it('ilçeler fiyatı ve emsal sayısıyla listelenir, bağlantı ilçe sayfasına gider', () => {
    render(<IlTelefon veri={veri} />)
    const cesme = screen.getByRole('link', { name: /Çeşme/ })
    expect(cesme).toHaveAttribute('href', '/arsa-fiyatlari/izmir/cesme')
    expect(cesme).toHaveTextContent('24.500 ₺')
    expect(cesme).toHaveTextContent('40 emsal')
    expect(screen.getByRole('link', { name: /Torbalı/ })).not.toHaveTextContent('₺')
})

it('ilçe yoksa boş durum', () => {
    render(<IlTelefon veri={{ ...veri, ilceler: [] }} />)
    expect(screen.getByText('Bu il için henüz yeterli ilçe verisi yok')).toBeInTheDocument()
})

it('CSS: uzun ad kırılır, başlık genel kurala ezilmez', () => {
    const css = fs.readFileSync(path.join(__dirname, 'ilTelefon.module.css'), 'utf8')
    expect(css).toContain('overflow-wrap: anywhere')
    expect(css).toMatch(/\.fiyat[^{]*\{[^}]*!important/)
})
