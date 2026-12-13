/** @jest-environment jsdom */
import { render, screen, fireEvent, act } from '@testing-library/react'
import type { PendingAction } from '@/components/akif/voice/useRealtimeVoice'
import { KayitKarti } from './KayitKarti'

const oneri = (projectRef: object, candidates?: { id: string; name: string }[]): PendingAction => ({
  phase: 'proposal',
  candidates,
  confirmCard: {
    projectRef,
    scenarioName: 'Arsa payı %40',
    display: { arsaPayiPct: 40, sahibineDaire: 4, sahibineTL: 12000000, toplamMaliyet: 98400000, satisFiyati: 13650000 },
  },
})

const ciz = (pending: PendingAction) => {
  const h = { onConfirm: jest.fn(), onCancel: jest.fn(), onUndo: jest.fn() }
  render(<KayitKarti pending={pending} {...h} />)
  return h
}

it('öneri: özet, "Hesap adı" ve yeni proje adıyla kaydeder', () => {
  const h = ciz(oneri({ newName: 'Urla Kalabak' }))
  for (const t of ['%40', '4 daire', '98.400.000 ₺', '13.650.000 ₺']) expect(screen.getByText(t)).toBeTruthy()
  fireEvent.change(screen.getByLabelText('Hesap adı'), { target: { value: 'İlk hesap' } })
  fireEvent.click(screen.getByRole('button', { name: 'Kaydet' }))
  expect(h.onConfirm).toHaveBeenCalledWith({ scenarioName: 'İlk hesap', projectName: 'Urla Kalabak' })
})

it('öneri: proje adı boşken Kaydet kapalı; Vazgeç çalışır', () => {
  const h = ciz(oneri({ newName: null }))
  expect((screen.getByRole('button', { name: 'Kaydet' }) as HTMLButtonElement).disabled).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Vazgeç' }))
  expect(h.onCancel).toHaveBeenCalled()
})

it('öneri: aday projelerden biri seçilir', () => {
  const h = ciz(oneri({ newName: null }, [{ id: 'p1', name: 'Urla' }, { id: 'p2', name: 'Menderes' }]))
  fireEvent.click(screen.getByRole('radio', { name: 'Menderes' }))
  fireEvent.click(screen.getByRole('button', { name: 'Kaydet' }))
  expect(h.onConfirm).toHaveBeenCalledWith({ scenarioName: 'Arsa payı %40', projectId: 'p2' })
})

it('kaydedildi: Geri al süresi geçmemişse çalışır', () => {
  const h = ciz({ phase: 'saved', saved: { projectName: 'Urla', undoToken: 't', undoUntil: new Date(Date.now() + 60000).toISOString() } })
  expect(screen.getByText('Urla projesine kaydedildi.')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Geri al' }))
  expect(h.onUndo).toHaveBeenCalled()
})

it('kaydediliyor ve hata durumları', () => {
  ciz({ phase: 'saving' })
  expect(screen.getByText('Kaydediliyor…')).toBeTruthy()
  const h = ciz({ phase: 'error', errorMessage: 'Kaydedilemedi.' })
  expect(screen.getByText('Kaydedilemedi.')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Kapat' }))
  expect(h.onCancel).toHaveBeenCalled()
})

it('süre dolunca Geri al kapanır', () => {
  jest.useFakeTimers()
  ciz({ phase: 'saved', saved: { projectName: 'Urla', undoToken: 't', undoUntil: new Date(Date.now() + 5000).toISOString() } })
  const dugme = screen.getByRole('button', { name: 'Geri al' }) as HTMLButtonElement
  expect(dugme.disabled).toBe(false)
  act(() => jest.advanceTimersByTime(5001))
  expect(dugme.disabled).toBe(true)
  jest.useRealTimers()
})
