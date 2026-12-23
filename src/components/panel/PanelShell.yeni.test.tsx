/** @jest-environment jsdom */
import fs from 'fs'
import path from 'path'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'

let yol = '/dashboard/favorites'
jest.mock('next/navigation', () => ({ usePathname: () => yol, useRouter: () => ({ push: jest.fn() }) }))
jest.mock('next-auth/react', () => ({ useSession: () => ({ data: { user: {} }, status: 'authenticated' }), signOut: jest.fn() }))
jest.mock('@/components/apple/useTelefon', () => ({ useTelefon: () => false }))

import { PanelShell } from './PanelShell'

beforeEach(() => { global.fetch = jest.fn(() => Promise.resolve({ ok: false })) as unknown as typeof fetch })

const kabuk = () => screen.getByText('icerik').parentElement!.parentElement!

it.each(['/dashboard', '/dashboard/favorites', '/dashboard/listings', '/dashboard/akif-projeler', '/inbox'])('%s telefonda yeni dili alır', p => {
    yol = p
    render(<PanelShell><p>icerik</p></PanelShell>)
    expect(kabuk().className).toContain('yeni')
})

it('kendi telefon ekranı olan sayfaya dokunmaz', () => {
    yol = '/dashboard/reports'
    render(<PanelShell><p>icerik</p></PanelShell>)
    expect(kabuk().className).not.toContain('yeni')
})

it('yeni dil yalnız telefon genişliğinde ve iki temada tanımlı', () => {
    const css = fs.readFileSync(path.join(__dirname, '../apple/yeniDil.module.css'), 'utf8')
    const tel = css.slice(css.indexOf('@media (max-width: 768px)'))
    expect(tel).toMatch(/\.yeni\s*\{[^}]*--line:\s*#d5d8de/)
    expect(tel).toMatch(/data-theme='dark'\]\)\s*\.yeni\s*\{[^}]*#05070d/)
    expect(css.slice(0, css.indexOf('@media'))).not.toContain('.yeni')
})
