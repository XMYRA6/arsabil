/** @jest-environment jsdom */
import React from 'react'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom'
import { PanelShell } from './PanelShell'

let yol = '/dashboard/reports'
let telefon = true

jest.mock('next/navigation', () => ({ usePathname: () => yol, useRouter: () => ({ push: jest.fn() }) }))
jest.mock('next-auth/react', () => ({
    useSession: () => ({ data: { user: { id: 'u1' } }, status: 'authenticated' }),
    signOut: jest.fn(),
}))

beforeEach(() => {
    window.matchMedia = (() => ({ matches: telefon, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
    global.fetch = jest.fn(() => Promise.resolve({ ok: false })) as unknown as typeof fetch
})

const ciz = () => render(<PanelShell><p>içerik</p></PanelShell>)

it('telefonda Apple yolunda yalnız içerik çizilir', () => {
    yol = '/dashboard/reports'; telefon = true
    ciz()
    expect(screen.getByText('içerik')).toBeInTheDocument()
    expect(screen.queryByLabelText('Panel menüsü')).toBeNull()
    expect(screen.queryByRole('link', { name: /Profil/ })).toBeNull()
})

it('telefonda Apple olmayan yolda kabuk kalır', () => {
    yol = '/dashboard/favorites'; telefon = true
    ciz()
    expect(screen.getByLabelText('Panel menüsü')).toBeInTheDocument()
})

it('masaüstünde Apple yolunda kabuk kalır', () => {
    yol = '/dashboard/reports'; telefon = false
    ciz()
    expect(screen.getByLabelText('Panel menüsü')).toBeInTheDocument()
})

it('768px sınırı geçilince (telefonu yan çevirme) sayfa durumu korunur', async () => {
    yol = '/dashboard/profile/edit'; telefon = true
    const dinleyiciler = new Set<() => void>()
    window.matchMedia = (() => ({
        get matches() { return telefon },
        addEventListener: (_: string, f: () => void) => dinleyiciler.add(f),
        removeEventListener: (_: string, f: () => void) => dinleyiciler.delete(f),
    })) as unknown as typeof window.matchMedia
    function Alan() {
        const [v, set] = React.useState('')
        return <input aria-label="alan" value={v} onChange={(e) => set(e.target.value)} />
    }
    render(<PanelShell><Alan /></PanelShell>)
    await userEvent.type(screen.getByLabelText('alan'), 'yazdım')
    act(() => { telefon = false; dinleyiciler.forEach((f) => f()) })
    expect(screen.getByLabelText('Panel menüsü')).toBeInTheDocument()
    expect(screen.getByLabelText('alan')).toHaveValue('yazdım')
})
