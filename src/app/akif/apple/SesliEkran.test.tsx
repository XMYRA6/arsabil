/** @jest-environment jsdom */
import { render, screen, fireEvent } from '@testing-library/react'
import { useRealtimeVoice } from '@/components/akif/voice/useRealtimeVoice'
import { SesliEkran } from './SesliEkran'

jest.mock('@/components/akif/voice/useRealtimeVoice', () => ({ useRealtimeVoice: jest.fn() }))

const v = (ek: object = {}) => {
  const hook = {
    status: 'idle', transcript: [], elapsedSec: 0, errorText: null, pendingAction: null, muted: false,
    start: jest.fn(), stop: jest.fn(), toggleMute: jest.fn(),
    confirmPendingAction: jest.fn(), cancelPendingAction: jest.fn(), undoLastAction: jest.fn(),
    ...ek,
  }
  ;(useRealtimeVoice as jest.Mock).mockReturnValue(hook)
  const onCik = jest.fn()
  render(<SesliEkran onCik={onCik} />)
  return { hook, onCik }
}

it('boşta: başlatma düğmesi oturumu başlatır', () => {
  const { hook } = v()
  fireEvent.click(screen.getByRole('button', { name: 'Konuşmaya başla' }))
  expect(hook.start).toHaveBeenCalled()
})

it('dinlerken: durum, son söylenen, mikrofonu kapat ve bitir', () => {
  const { hook, onCik } = v({ status: 'listening', elapsedSec: 65, transcript: [{ id: '1', role: 'user', text: 'arsama ne düşer' }] })
  expect(screen.getByRole('heading', { name: 'Dinliyorum…' })).toBeTruthy()
  expect(screen.getByText('“arsama ne düşer”')).toBeTruthy()
  expect(screen.getByText('1:05')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Mikrofonu kapat' }))
  expect(hook.toggleMute).toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Sesli sohbeti bitir' }))
  expect(hook.stop).toHaveBeenCalledWith('user_ended')
  expect(onCik).toHaveBeenCalled()
})

it('susturulmuşken düğme basılı görünür', () => {
  v({ status: 'listening', muted: true })
  expect(screen.getByRole('button', { name: 'Mikrofonu aç' }).getAttribute('aria-pressed')).toBe('true')
})

it('mikrofon izni hatası: tekrar dene ya da yazıya dön', () => {
  const { hook, onCik } = v({ status: 'error', errorText: 'Sesli sohbet için mikrofon izni lazım.' })
  expect(screen.getByText('Mikrofon izni gerekiyor')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Tekrar dene' }))
  expect(hook.start).toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Yazıya dön' }))
  expect(onCik).toHaveBeenCalled()
})

it('giriş hatası: tekrar dene yerine giriş bağlantısı', () => {
  v({ status: 'error', errorText: 'Sesli sohbet için giriş yapmalısın.' })
  expect(screen.getByRole('link', { name: 'Giriş yap' }).getAttribute('href')).toBe('/login')
  expect(screen.queryByRole('button', { name: 'Tekrar dene' })).toBeNull()
})

const terim = { id: 'k', role: 'akif', text: '', card: { kind: 'term', term: 'Emsal', shortDef: 'a', example: 'b' } }

it('son cevap kartı gösterilir', () => {
  v({ status: 'speaking', transcript: [terim] })
  expect(screen.getByText('Emsal')).toBeTruthy()
})

it('kayıt onayı açıkken yalnız onay kartı görünür', () => {
  v({ status: 'listening', transcript: [terim], pendingAction: { phase: 'saving' } })
  expect(screen.getByText('Kaydediliyor…')).toBeTruthy()
  expect(screen.queryByText('Emsal')).toBeNull()
})
