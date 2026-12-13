/** @jest-environment jsdom */
import React from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { AcilisAnimasyonu, acilisGoster } from './AcilisAnimasyonu'

function ortam(standalone: boolean, azHareket = false) {
  window.matchMedia = ((q: string) => ({
    matches: q.includes('standalone') ? standalone : q.includes('reduce') ? azHareket : false,
  })) as unknown as typeof window.matchMedia
}

beforeEach(() => { jest.useFakeTimers(); sessionStorage.clear() })
afterEach(() => { jest.useRealTimers() })

it.each([
  [{ standalone: true, azHareket: false, goruldu: false }, true],
  [{ standalone: false, azHareket: false, goruldu: false }, false],
  [{ standalone: true, azHareket: true, goruldu: false }, false],
  [{ standalone: true, azHareket: false, goruldu: true }, false],
])('acilisGoster %o → %s', (o, beklenen) => {
  expect(acilisGoster(o)).toBe(beklenen)
})

it('tarayıcıda hemen kalkar', () => {
  ortam(false)
  const { container } = render(<AcilisAnimasyonu />)
  act(() => { jest.advanceTimersByTime(0) })
  expect(container.innerHTML).toBe('')
})

it('ana ekran uygulamasında 1500 ms sonra kalkar, oturumda bir kez oynar', () => {
  ortam(true)
  const ilk = render(<AcilisAnimasyonu />)
  act(() => { jest.advanceTimersByTime(1499) })
  expect(screen.getByTestId('acilis')).toBeTruthy()
  act(() => { jest.advanceTimersByTime(1) })
  expect(ilk.container.innerHTML).toBe('')
  ilk.unmount()

  const ikinci = render(<AcilisAnimasyonu />)
  act(() => { jest.advanceTimersByTime(0) })
  expect(ikinci.container.innerHTML).toBe('')
})

it('dokununca atlanır', () => {
  ortam(true)
  const { container } = render(<AcilisAnimasyonu />)
  fireEvent.click(screen.getByTestId('acilis'))
  expect(container.innerHTML).toBe('')
})
