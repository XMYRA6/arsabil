/** @jest-environment jsdom */
import React from 'react'
import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'

let telefon: boolean | null = true
jest.mock('@/components/apple/useTelefon', () => ({ useTelefon: () => telefon }))
jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: jest.fn(), push: jest.fn() }),
  useSearchParams: () => new URLSearchParams('lat=41&lng=39.7'),
}))
jest.mock('@/components/listing-wizard/ManualParcelEntryForm', () => ({ ManualParcelEntryForm: () => <div>manuel-form</div> }))
jest.mock('@/components/listing-wizard/ParcelPicker', () => ({ ParcelPicker: () => <div>harita-picker</div> }))

import DegerPage from './page'

beforeEach(() => { global.fetch = jest.fn(() => new Promise(() => {})) as jest.Mock })

it('telefonda masaüstü başlığı çizilmez, telefon girişi çizilir; tek istek', () => {
  telefon = true
  render(<DegerPage />)
  expect(screen.queryByText('Arsa değerleme')).toBeNull()
  expect(screen.getByRole('tab', { name: 'Ada / Parsel' })).toBeInTheDocument()
  expect(global.fetch).toHaveBeenCalledTimes(1)
})

it('masaüstünde telefon ekranı çizilmez', () => {
  telefon = false
  render(<DegerPage />)
  expect(screen.getByText('Arsa değerleme')).toBeInTheDocument()
  expect(screen.queryByRole('tab', { name: 'Ada / Parsel' })).toBeNull()
})

it('useTelefon null iken içerik bağlanmaz (istek atılmaz)', () => {
  telefon = null
  render(<DegerPage />)
  expect(screen.getByText('Arsa değerleme')).toBeInTheDocument()
  expect(global.fetch).not.toHaveBeenCalled()
})
