/** @jest-environment jsdom */
import fs from 'fs'
import path from 'path'
import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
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

it('onGeri verilince Geri düğmesi çağrılır', () => {
    const onGeri = jest.fn()
    render(<AppleEkran baslik="Sonuç" onGeri={onGeri}>x</AppleEkran>)
    const dugme = screen.getByRole('button', { name: 'Geri' })
    fireEvent.click(dugme)
    expect(onGeri).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('link', { name: 'Geri' })).toBeNull()
})

it('sag içeriği başlık satırında çizer', () => {
    render(<AppleEkran baslik="Sonuç" sag={<span>SAG</span>}>x</AppleEkran>)
    expect(screen.getByText('SAG')).toBeInTheDocument()
})

it('harici satır yeni sekmede ve nofollow açılır', () => {
    render(<AppleGrup><AppleSatir href="https://x.test/a" harici baslik="İlan" /></AppleGrup>)
    const a = screen.getByRole('link', { name: /İlan/ })
    expect(a).toHaveAttribute('target', '_blank')
    expect(a.getAttribute('rel')).toContain('noopener')
    expect(a.getAttribute('rel')).toContain('nofollow')
})
