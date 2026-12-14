/** @jest-environment jsdom */
import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom'
import { ProjelerTelefon } from './ProjelerTelefon'
import type { Project } from './page'

jest.mock('@/components/ScenarioCompare', () => ({ ScenarioCompare: () => <div>ScenarioCompare</div> }))

const senaryo = (id: string, pay: number) => ({ id, name: `Senaryo ${id}`, landShareRatio: pay, fdPerM2: 87000, fdTotal: 12223881 })
const proje = {
    id: 'p1', name: 'Kadıköy', description: 'Köşe parsel', akifMemory: 'Bütçe 5M', updatedAt: new Date().toISOString(),
    _count: { scenarios: 2 }, scenarios: [senaryo('1', 0.33), senaryo('2', 0.4)] as unknown as Project['scenarios'],
}

const temel = () => ({
    projeler: [proje], yukleniyor: false, hata: false, acikId: null as string | null,
    onKarsilastir: jest.fn(), onExcel: jest.fn(), onHafizaTemizle: jest.fn(), onPaylas: jest.fn(),
})

it('senaryo satırları arsa payı ve tutar gösterir', () => {
    render(<ProjelerTelefon {...temel()} />)
    expect(screen.getByText('2 senaryo · güncellendi bugün')).toBeInTheDocument()
    expect(screen.getByText('Arsa payı %33')).toBeInTheDocument()
    expect(screen.getAllByText('12.223.881 ₺')).toHaveLength(2)
    expect(screen.getByRole('link', { name: 'Aç' })).toHaveAttribute('href', '/hesapla')
    expect(screen.getByRole('link', { name: 'Yeni proje' })).toHaveAttribute('href', '/hesapla')
})

it('Karşılaştır yalnız 2+ senaryoda; açıkken karşılaştırma çizilir', () => {
    const p = temel()
    const { rerender } = render(<ProjelerTelefon {...p} />)
    expect(screen.getByRole('button', { name: 'Karşılaştır' })).toBeInTheDocument()
    rerender(<ProjelerTelefon {...p} acikId="p1" />)
    expect(screen.getByRole('button', { name: 'Gizle' })).toBeInTheDocument()
    expect(screen.getByText('ScenarioCompare')).toBeInTheDocument()
    rerender(<ProjelerTelefon {...p} projeler={[{ ...proje, scenarios: [senaryo('1', 0.33)] as unknown as Project['scenarios'] }]} />)
    expect(screen.queryByRole('button', { name: 'Karşılaştır' })).toBeNull()
})

it('Excel ve Temizle ilgili projeyle çağrılır', async () => {
    const p = temel()
    render(<ProjelerTelefon {...p} />)
    await userEvent.click(screen.getByRole('button', { name: 'Excel' }))
    await userEvent.click(screen.getByRole('button', { name: 'Temizle' }))
    expect(p.onExcel).toHaveBeenCalledWith(proje)
    expect(p.onHafizaTemizle).toHaveBeenCalledWith(proje)
})

it('proje yokken boş durum; istek başarısızken alert', () => {
    const { rerender } = render(<ProjelerTelefon {...temel()} projeler={[]} />)
    expect(screen.getByText('Henüz projen yok')).toBeInTheDocument()
    rerender(<ProjelerTelefon {...temel()} projeler={[]} hata />)
    expect(screen.getByRole('alert')).toHaveTextContent('Projeler yüklenemedi')
    expect(screen.queryByText('Henüz projen yok')).toBeNull()
})

it('senaryoda TL/m² değeri de görünür', () => {
    render(<ProjelerTelefon {...temel()} />)
    expect(screen.getByText('Senaryo 1 · 87.000 ₺/m²')).toBeInTheDocument()
})
