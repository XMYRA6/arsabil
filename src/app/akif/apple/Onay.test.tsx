/** @jest-environment jsdom */
import { render, screen, fireEvent } from '@testing-library/react'
import { Onay } from './Onay'

it('kabul, vazgeçme ve gizlilik bağlantısı', () => {
  const onKabul = jest.fn(), onSonra = jest.fn()
  render(<Onay onKabul={onKabul} onSonra={onSonra} />)
  expect(screen.getByRole('heading', { name: 'Akif’i kullanmadan önce' })).toBeTruthy()
  expect(screen.getByRole('link', { name: /Gizlilik metnini oku/ }).getAttribute('href')).toBe('/privacy')
  fireEvent.click(screen.getByRole('button', { name: 'Kabul ediyorum' }))
  fireEvent.click(screen.getByRole('button', { name: 'Şimdi değil' }))
  expect(onKabul).toHaveBeenCalled()
  expect(onSonra).toHaveBeenCalled()
})
