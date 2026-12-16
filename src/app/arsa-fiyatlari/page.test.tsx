/** @jest-environment jsdom */
jest.mock('@/lib/areaSeo/seoAreaDeps', () => ({ getSeoAreas: jest.fn() }))

import { render, screen } from '@testing-library/react'
import { getSeoAreas } from '@/lib/areaSeo/seoAreaDeps'
import ArsaFiyatlariPage, { metadata } from './page'

beforeEach(() => {
  ;(getSeoAreas as jest.Mock).mockReset()
})

describe('ArsaFiyatlariPage', () => {
  it('veri olan illeri listeler', async () => {
    ;(getSeoAreas as jest.Mock).mockResolvedValue([
      { ilSlug: 'trabzon', ilDisplay: 'Trabzon', sampleCount: 100, scope: 'il', ilNorm: 'TRABZON', ilceNorm: null, mahalleNorm: null, ilceSlug: null, mahalleSlug: null, ilceDisplay: null, mahalleDisplay: null },
    ])
    const ui = await ArsaFiyatlariPage()
    render(ui)
    // Masaüstü ve telefon kolu birlikte basılır: her ikisinde de bağlantı var.
    const baglantilar = screen.getAllByRole('link', { name: /Trabzon/ })
    expect(baglantilar.length).toBeGreaterThanOrEqual(2)
    baglantilar.forEach((a) => expect(a).toHaveAttribute('href', '/arsa-fiyatlari/trabzon'))
  })
})

describe('telefon kolu', () => {
  it('masaüstü ve telefon kolu birlikte basılır', async () => {
    ;(getSeoAreas as jest.Mock).mockResolvedValue([
      { ilSlug: 'trabzon', ilDisplay: 'Trabzon', sampleCount: 100, medianPricePerSqm: 1500, scope: 'il', ilNorm: 'TRABZON', ilceNorm: null, mahalleNorm: null, ilceSlug: null, mahalleSlug: null, ilceDisplay: null, mahalleDisplay: null },
    ])
    const { container } = render(await ArsaFiyatlariPage())
    expect(container.querySelector('[data-masaustu]')).not.toBeNull()
    expect(container.querySelector('[data-telefon]')).not.toBeNull()
    expect(container.querySelector('[data-telefon]')).toHaveTextContent('1 ilde m² fiyatı')
  })
})

describe('metadata', () => {
  it('sabit başlık/açıklama taşır', () => {
    expect(metadata.title).toBe('Arsa Fiyatları | ArsaBil')
  })
})
