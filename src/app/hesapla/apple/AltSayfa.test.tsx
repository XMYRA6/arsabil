/** @jest-environment jsdom */
import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BottomSheet } from '@/components/mobile/BottomSheet'
import { AltSayfa } from './AltSayfa'

function kur(props: Partial<React.ComponentProps<typeof AltSayfa>> = {}) {
  const onOnayla = jest.fn()
  const onVazgec = jest.fn()
  render(
    <AltSayfa acik baslik="Arsa payı" ust={334} onOnayla={onOnayla} onVazgec={onVazgec} {...props}>
      içerik
    </AltSayfa>,
  )
  return { onOnayla, onVazgec }
}

it('✓ onOnayla, ✕ onVazgec çağırır', async () => {
  const { onOnayla, onVazgec } = kur()
  await userEvent.click(screen.getByRole('button', { name: 'Uygula' }))
  expect(onOnayla).toHaveBeenCalledTimes(1)
  await userEvent.click(screen.getByRole('button', { name: 'Vazgeç' }))
  expect(onVazgec).toHaveBeenCalledTimes(1)
})

it('dışarı dokunma ve Escape onaylar', async () => {
  const { onOnayla, onVazgec } = kur()
  await userEvent.click(screen.getByTestId('bottomsheet-backdrop'))
  await userEvent.keyboard('{Escape}')
  expect(onOnayla).toHaveBeenCalledTimes(2)
  expect(onVazgec).not.toHaveBeenCalled()
})

it('geri=true iken sol düğme "Geri" adını taşır', () => {
  kur({ geri: true })
  expect(screen.getByRole('button', { name: 'Geri' })).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Vazgeç' })).toBeNull()
})

it('yüksekliği ust değerinden türer ve perde karartmaz', () => {
  kur()
  expect(screen.getByRole('dialog', { name: 'Arsa payı' }).getAttribute('style')).toContain('calc(100dvh - 334px - var(--keyboard-inset, 0px))')
  expect(screen.getByTestId('bottomsheet-backdrop').className).toContain('backdropSeffaf')
})

it('BottomSheet varsayılanda karartır', () => {
  render(<BottomSheet open onClose={() => {}} title="x">y</BottomSheet>)
  expect(screen.getByTestId('bottomsheet-backdrop').className).not.toContain('backdropSeffaf')
  expect(screen.getByText('x')).toBeTruthy()
})
