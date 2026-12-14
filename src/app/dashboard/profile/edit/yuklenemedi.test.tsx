/** @jest-environment jsdom */
import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import EditProfilePage from './page'

jest.mock('next-auth/react', () => ({
    useSession: () => ({ data: { user: { id: 'u1', name: 'Ahmet Yılmaz' } }, status: 'authenticated', update: jest.fn() }),
}))

it('profil yüklenemediyse Kaydet pasif kalır (kayıtlı alanlar silinmesin)', async () => {
    window.matchMedia = (() => ({ matches: true, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
    global.fetch = jest.fn(() => Promise.resolve({ ok: false, json: () => Promise.resolve({}) })) as unknown as typeof fetch
    render(<EditProfilePage />)
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Kaydet' })).toBeDisabled()
})
