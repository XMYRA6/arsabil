/** @jest-environment jsdom */
import fs from 'fs'
import path from 'path'
import React from 'react'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom'
import { useTema, useTemaSecimi } from './useTema'
import { TemaKoru } from './TemaKoru'

let cihazKoyu = false
const dinleyiciler = new Set<() => void>()

beforeEach(() => {
    cihazKoyu = false
    dinleyiciler.clear()
    localStorage.clear()
    document.documentElement.setAttribute('data-theme', 'light')
    window.matchMedia = (() => ({
        get matches() { return cihazKoyu },
        addEventListener: (_: string, f: () => void) => dinleyiciler.add(f),
        removeEventListener: (_: string, f: () => void) => dinleyiciler.delete(f),
    })) as unknown as typeof window.matchMedia
})

const cihazDegistir = (koyu: boolean) => act(() => { cihazKoyu = koyu; dinleyiciler.forEach((f) => f()) })
const tema = () => document.documentElement.getAttribute('data-theme')

function Deneme() {
    const [secim, sec] = useTemaSecimi()
    const [cozulmus] = useTema()
    return (
        <>
            <TemaKoru />
            <p>{secim}/{cozulmus}</p>
            <button type="button" onClick={() => sec('system')}>sistem</button>
            <button type="button" onClick={() => sec('light')}>açık</button>
        </>
    )
}

it('system seçilince cihaz temasını uygular ve "system" saklar', async () => {
    cihazKoyu = true
    render(<Deneme />)
    await userEvent.click(screen.getByRole('button', { name: 'sistem' }))
    expect(tema()).toBe('dark')
    expect(localStorage.getItem('arsabil-theme')).toBe('system')
    expect(screen.getByText('system/dark')).toBeInTheDocument()
})

it('cihaz teması değişince system seçimi izler', async () => {
    cihazKoyu = true
    render(<Deneme />)
    await userEvent.click(screen.getByRole('button', { name: 'sistem' }))
    cihazDegistir(false)
    expect(tema()).toBe('light')
    expect(screen.getByText('system/light')).toBeInTheDocument()
})

it('light seçiliyken cihaz değişimi etkilemez', async () => {
    render(<Deneme />)
    await userEvent.click(screen.getByRole('button', { name: 'açık' }))
    cihazDegistir(true)
    expect(tema()).toBe('light')
})

it('kayıt yoksa ya da bozuksa light', () => {
    cihazKoyu = true
    localStorage.setItem('arsabil-theme', 'mint')
    render(<Deneme />)
    expect(screen.getByText('light/light')).toBeInTheDocument()
})

it('TemaKoru system kaydını cihaz temasına çevirir', () => {
    cihazKoyu = true
    localStorage.setItem('arsabil-theme', 'system')
    render(<TemaKoru />)
    expect(tema()).toBe('dark')
})

it('açılış betiği system değerini tanır', () => {
    const layout = fs.readFileSync(path.join(process.cwd(), 'src/app/layout.tsx'), 'utf8')
    expect(layout).toContain("t==='system'")
    expect(layout).toContain('prefers-color-scheme: dark')
})
