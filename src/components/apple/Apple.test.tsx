/** @jest-environment jsdom */
import fs from 'fs'
import path from 'path'
import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import { AppleEkran, AppleGrup, AppleSatir, AppleBos } from './Apple'
import { useTelefon } from './useTelefon'

const css = fs.readFileSync(path.join(__dirname, 'Apple.module.css'), 'utf8')

it('ekran geri bağlantısı, başlık ve data-apple-ekran çizer', () => {
    const { container } = render(<AppleEkran baslik="Raporlarım" geri="/dashboard/profile">x</AppleEkran>)
    expect(screen.getByRole('link', { name: 'Geri' })).toHaveAttribute('href', '/dashboard/profile')
    expect(screen.getByRole('heading', { level: 1, name: 'Raporlarım' })).toBeInTheDocument()
    expect(container.querySelector('[data-apple-ekran]')).not.toBeNull()
})

it('satır türünü verilen özelliğe göre seçer', () => {
    render(
        <AppleGrup baslik="Grup" not="Not">
            <AppleSatir href="/a" baslik="Bağlantı" />
            <AppleSatir onClick={() => {}} baslik="Düğme" />
            <AppleSatir baslik="Yazı" deger="3" />
        </AppleGrup>,
    )
    expect(screen.getByRole('link', { name: 'Bağlantı' })).toHaveAttribute('href', '/a')
    expect(screen.getByRole('button', { name: 'Düğme' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Yazı/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /Yazı/ })).toBeNull()
    expect(screen.getByText('3')).toBeInTheDocument()
})

it('boş durum istenen rolle duyurulur', () => {
    render(<AppleBos baslik="Yüklenemedi" metin="Tekrar dene." rol="alert" />)
    expect(screen.getByRole('alert')).toHaveTextContent('Yüklenemedi')
})

it('CSS: satır en az 52px, geri düğmesi 44px, uzun metin kırılır, alt çubuk boşluğu', () => {
    expect(css).toMatch(/\.satir\s*\{[^}]*min-height:\s*52px/)
    expect(css).toMatch(/\.ekran \.geri\s*\{[^}]*width:\s*44px/)
    expect(css).toContain('overflow-wrap: anywhere')
    expect(css).toContain('var(--mobile-nav-pb')
})

describe('useTelefon', () => {
    function Deneme() { return <p>{String(useTelefon())}</p> }
    const asil = window.matchMedia
    afterEach(() => { window.matchMedia = asil })

    it('matchMedia yoksa false', () => {
        render(<Deneme />)
        expect(screen.getByText('false')).toBeInTheDocument()
    })

    it('768px sorgusunu okur', () => {
        window.matchMedia = ((q: string) => ({ matches: q === '(max-width: 768px)', addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
        render(<Deneme />)
        expect(screen.getByText('true')).toBeInTheDocument()
    })
})
