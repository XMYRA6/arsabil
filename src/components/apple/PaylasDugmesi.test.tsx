/** @jest-environment jsdom */
import React from 'react'
import { render, screen, fireEvent, act } from '@testing-library/react'
import '@testing-library/jest-dom'
import { PaylasDugmesi } from './PaylasDugmesi'

const nav = navigator as unknown as Record<string, unknown>
afterEach(() => { delete nav.share; delete nav.clipboard })

it('PaylasDugmesi share varsa onu çağırır', async () => {
    const share = jest.fn().mockResolvedValue(undefined)
    nav.share = share
    render(<PaylasDugmesi baslik="X" />)
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Paylaş' })) })
    expect(share).toHaveBeenCalledWith({ title: 'X', url: window.location.href })
})

it('PaylasDugmesi share yoksa panoya yazar ve bildirir', async () => {
    const writeText = jest.fn().mockResolvedValue(undefined)
    nav.clipboard = { writeText }
    render(<PaylasDugmesi baslik="X" />)
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Paylaş' })) })
    expect(writeText).toHaveBeenCalledWith(window.location.href)
    expect(screen.getByRole('status')).toHaveTextContent('Bağlantı kopyalandı')
})

it('PaylasDugmesi hiçbiri yoksa çizilmez', () => {
    const { container } = render(<PaylasDugmesi baslik="X" />)
    expect(container).toBeEmptyDOMElement()
})
