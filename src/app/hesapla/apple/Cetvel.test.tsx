/** @jest-environment jsdom */
import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { Cetvel, cetvelDegeri } from './Cetvel'

it('sürükleme mesafesini değere çevirir ve sınırda durur', () => {
  expect(cetvelDegeri(33, -56, { min: 1, max: 99 })).toBe(40)
  expect(cetvelDegeri(98, -80, { min: 1, max: 99 })).toBe(99)
  expect(cetvelDegeri(2, 80, { min: 1, max: 99 })).toBe(1)
})

it('sürgü rolü, metni ve ok tuşları', () => {
  const onDegis = jest.fn()
  render(<Cetvel deger={33} aralik={{ min: 1, max: 99 }} etiketAdimi={5} bicim={(n) => `%${n}`} ariaLabel="Arsa payı" onDegis={onDegis} />)
  const s = screen.getByRole('slider', { name: 'Arsa payı' })
  expect(s.getAttribute('aria-valuetext')).toBe('%33')
  fireEvent.keyDown(s, { key: 'ArrowRight' })
  expect(onDegis).toHaveBeenLastCalledWith(34)
  fireEvent.keyDown(s, { key: 'ArrowLeft' })
  expect(onDegis).toHaveBeenLastCalledWith(32)
})
