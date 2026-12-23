/** @jest-environment jsdom */
import { render, screen, fireEvent } from '@testing-library/react'
import type { AkifChatEntry } from '@/components/akif/AkifChat'
import { AkifApple, ONAY_ANAHTARI, type AkifAppleProps } from './AkifApple'

jest.mock('./SesliEkran', () => ({ SesliEkran: () => <div>SESLI</div> }))

const turn = (tool_result?: object) => ({
  intent: 'smalltalk', speech: 'Cevap burada.', state: 'NEUTRAL', facts_used: [], assumptions: ['emsal 1,5'],
  missing_fields: [], risk_level: 'low', ...(tool_result ? { tool_result } : {}),
})
const terim = { kind: 'term', term: 'Emsal', shortDef: 'a', example: 'b' }
const senaryo = { kind: 'contractor_offers', rows: [], defaultsUsed: [], assumptions: [], emsalNote: '' }

const ciz = (ek: Partial<AkifAppleProps> = {}) => {
  const p: AkifAppleProps = {
    entries: [], pending: false, onSend: jest.fn(), onRetry: jest.fn(), onNew: jest.fn(), mode: 'text', onMode: jest.fn(),
    conversations: [], q: '', onQ: jest.fn(), onOpen: jest.fn(), onRename: jest.fn(), onDelete: jest.fn(),
    hasMore: false, onLoadMore: jest.fn(), signedIn: true, onReport: jest.fn(), reportDisabled: false,
    closeSignal: 0, onVazgec: jest.fn(), ...ek,
  }
  return { p, ...render(<AkifApple {...p} />) }
}

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem(ONAY_ANAHTARI, '1')
})

it('ilk girişte onay sorulur, kabul hatırlanır', () => {
  localStorage.clear()
  const { unmount } = ciz()
  expect(screen.queryByPlaceholderText('Mesaj yaz…')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Kabul ediyorum' }))
  expect(screen.getByPlaceholderText('Mesaj yaz…')).toBeTruthy()
  unmount()
  ciz()
  expect(screen.queryByRole('button', { name: 'Kabul ediyorum' })).toBeNull()
})

it('"Şimdi değil" Akif’i açmaz', () => {
  localStorage.clear()
  const { p } = ciz()
  fireEvent.click(screen.getByRole('button', { name: 'Şimdi değil' }))
  expect(p.onVazgec).toHaveBeenCalled()
  expect(localStorage.getItem(ONAY_ANAHTARI)).toBeNull()
})

it('boş sohbette örnek soru gönderilir', () => {
  const { p } = ciz()
  fireEvent.click(screen.getByRole('button', { name: /İki parseli karşılaştır/ }))
  expect(p.onSend).toHaveBeenCalledWith('İki parseli karşılaştır')
})

it('yazılan mesaj gönderilir', () => {
  const { p } = ciz()
  fireEvent.change(screen.getByPlaceholderText('Mesaj yaz…'), { target: { value: ' merhaba ' } })
  fireEvent.click(screen.getByRole('button', { name: 'Gönder' }))
  expect(p.onSend).toHaveBeenCalledWith('merhaba')
})

it('cevap, varsayım ve kart; "Hesapla’da aç" yalnız hesap kartında', () => {
  const entries: AkifChatEntry[] = [
    { id: '1', role: 'user', content: 'soru' },
    { id: '2', role: 'akif', turn: turn(senaryo) as never },
    { id: '3', role: 'akif', turn: turn(terim) as never },
  ]
  const { p } = ciz({ entries })
  expect(screen.getAllByText('emsal 1,5')).toHaveLength(2)
  expect(screen.getByText('Emsal')).toBeTruthy()
  const dugmeler = screen.getAllByRole('button', { name: 'Hesapla’da aç' })
  expect(dugmeler).toHaveLength(1)
  fireEvent.click(dugmeler[0])
  expect(p.onReport).toHaveBeenCalled()
})

it('hata son satırdaysa "Tekrar dene" çıkar', () => {
  const { p } = ciz({
    entries: [
      { id: '1', role: 'user', content: 'soru' },
      { id: '2', role: 'error', content: 'Bağlantı hatası, tekrar dene.' },
    ],
  })
  fireEvent.click(screen.getByRole('button', { name: 'Tekrar dene' }))
  expect(p.onRetry).toHaveBeenCalled()
})

it('mod değiştirme ve sesli görünüm', () => {
  const { p } = ciz()
  fireEvent.click(screen.getByRole('button', { name: 'Sesli' }))
  expect(p.onMode).toHaveBeenCalledWith('voice')
  ciz({ mode: 'voice' })
  expect(screen.getByText('SESLI')).toBeTruthy()
})

it('sohbet listesi açılır ve seçimle kapanır', () => {
  const conversations = [{ id: 'c1', title: 'Eski sohbet', projectId: null, lastMessageAt: new Date().toISOString() }]
  const { p } = ciz({ conversations })
  fireEvent.click(screen.getByRole('button', { name: 'Sohbetleri aç' }))
  fireEvent.click(screen.getByRole('button', { name: 'Eski sohbet' }))
  expect(p.onOpen).toHaveBeenCalledWith('c1')
  expect(screen.queryByRole('dialog', { name: 'Sohbetler' })).toBeNull()
})

it('hazır gelen soru kutuda bekler, kendiliğinden gönderilmez', () => {
  const { p } = ciz({ ilkTaslak: '%33 arsa payı mantıklı mı?' })
  expect((screen.getByPlaceholderText('Mesaj yaz…') as HTMLTextAreaElement).value).toBe('%33 arsa payı mantıklı mı?')
  expect(p.onSend).not.toHaveBeenCalled()
})
