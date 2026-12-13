/** @jest-environment jsdom */
import { render, screen, fireEvent } from '@testing-library/react'
import { Sohbetler, type SohbetlerProps } from './Sohbetler'

const ciz = (ek: Partial<SohbetlerProps> = {}) => {
  const p: SohbetlerProps = {
    conversations: [{ id: 'c1', title: 'Arsa payı %40 olursa', projectId: null, lastMessageAt: new Date().toISOString(), preview: '13.650.000 ₺ olur' }],
    q: '', onQ: jest.fn(), onKapat: jest.fn(), onYeni: jest.fn(), onAc: jest.fn(),
    onAdlandir: jest.fn(), onSil: jest.fn(), hasMore: false, onDaha: jest.fn(), signedIn: true,
    ...ek,
  }
  render(<Sohbetler {...p} />)
  return p
}

it('gün başlığı, başlık ve özet; satır sohbeti açar', () => {
  const p = ciz()
  expect(screen.getByRole('heading', { name: 'Bugün' })).toBeTruthy()
  expect(screen.getByText('13.650.000 ₺ olur')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: /^Arsa payı %40 olursa/ }))
  expect(p.onAc).toHaveBeenCalledWith('c1')
})

it('arama, kapat ve yeni sohbet', () => {
  const p = ciz()
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'urla' } })
  expect(p.onQ).toHaveBeenCalledWith('urla')
  fireEvent.click(screen.getByRole('button', { name: 'Kapat' }))
  fireEvent.click(screen.getByRole('button', { name: 'Yeni sohbet' }))
  expect(p.onKapat).toHaveBeenCalled()
  expect(p.onYeni).toHaveBeenCalled()
})

it('yeniden adlandırma', () => {
  const p = ciz()
  fireEvent.click(screen.getByRole('button', { name: 'Sohbet işlemleri: Arsa payı %40 olursa' }))
  fireEvent.click(screen.getByRole('button', { name: 'Yeniden adlandır' }))
  const g = screen.getByRole('textbox', { name: 'Sohbet adı' })
  fireEvent.change(g, { target: { value: 'Urla' } })
  fireEvent.keyDown(g, { key: 'Enter' })
  expect(p.onAdlandir).toHaveBeenCalledWith('c1', 'Urla')
})

it('silme onay ister', () => {
  const p = ciz()
  fireEvent.click(screen.getByRole('button', { name: 'Sohbet işlemleri: Arsa payı %40 olursa' }))
  fireEvent.click(screen.getByRole('button', { name: 'Sil' }))
  expect(p.onSil).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Evet, sil' }))
  expect(p.onSil).toHaveBeenCalledWith('c1')
})

it('misafir giriş bağlantısı görür; boş arama sonucu', () => {
  ciz({ signedIn: false, conversations: [] })
  expect(screen.getByRole('link', { name: /giriş yap/ })).toBeTruthy()
})
