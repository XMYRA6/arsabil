/** @jest-environment jsdom */
import fs from 'fs'
import path from 'path'
import React from 'react'
import { render, screen, fireEvent, within } from '@testing-library/react'
import '@testing-library/jest-dom'
import { IllerTelefon } from './IllerTelefon'
import type { IlKarti } from './IllerListesi'

const iller: IlKarti[] = [
    { slug: 'konya', ad: 'Konya', medyan: 2700, emsal: 50 },
    { slug: 'izmir', ad: 'İzmir', medyan: 11200, emsal: 320 },
    { slug: 'sinop', ad: 'Sinop', medyan: 900, emsal: 3 },
    { slug: 'istanbul', ad: 'İstanbul', medyan: 18400, emsal: 900 },
]

it('başlık il sayısını yazar', () => {
    render(<IllerTelefon iller={iller} />)
    expect(screen.getByRole('heading', { level: 2, name: '4 ilde m² fiyatı' })).toBeInTheDocument()
})

it('yeterli illeri fiyata göre, yetersizleri sona sıralar', () => {
    render(<IllerTelefon iller={iller} />)
    const adlar = screen.getAllByRole('link').filter((a) => a.getAttribute('href')?.startsWith('/arsa-fiyatlari/')).map((a) => a.textContent ?? '')
    expect(adlar[0]).toContain('İstanbul')
    expect(adlar[1]).toContain('İzmir')
    expect(adlar[2]).toContain('Konya')
    expect(adlar[3]).toContain('Sinop')
    expect(adlar[3]).toContain('Yeterli emsal yok')
    expect(adlar[3]).not.toContain('900')
})

it('satır adı, ₺/m² fiyatı ve emsal sayısını gösterir', () => {
    render(<IllerTelefon iller={iller} />)
    const satir = screen.getByRole('link', { name: /İzmir/ })
    expect(satir).toHaveTextContent('11.200 ₺')
    expect(satir).toHaveTextContent('320 emsal')
    expect(satir.textContent).not.toContain('%')
})

it('arama Türkçe-duyarlı süzer', () => {
    render(<IllerTelefon iller={iller} />)
    const alan = screen.getByRole('searchbox', { name: 'İl ara' })
    fireEvent.change(alan, { target: { value: 'izmir' } })
    expect(screen.getByRole('link', { name: /İzmir/ })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Konya/ })).toBeNull()
    fireEvent.change(alan, { target: { value: 'zzz' } })
    expect(screen.getByText('Sonuç yok')).toBeInTheDocument()
})

it('satır /arsa-fiyatlari/<slug> bağlantısıdır', () => {
    render(<IllerTelefon iller={iller} />)
    expect(screen.getByRole('link', { name: /İzmir/ })).toHaveAttribute('href', '/arsa-fiyatlari/izmir')
})

it('liste boşsa "Henüz fiyat verisi yok" gösterir', () => {
    render(<IllerTelefon iller={[]} />)
    expect(screen.getByText('Henüz fiyat verisi yok')).toBeInTheDocument()
    expect(screen.queryByRole('searchbox')).toBeNull()
})

it('CSS: arama alanı ≥44px, uzun ad kırılır', () => {
    const css = fs.readFileSync(path.join(__dirname, 'illerTelefon.module.css'), 'utf8')
    expect(css).toMatch(/\.arama[^{]*\{[^}]*min-height:\s*(4[4-9]|[5-9]\d)px/)
    expect(css).toMatch(/\.baslik[^{]*\{[^}]*!important/)
})
