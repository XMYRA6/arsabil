/** @jest-environment jsdom */
import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { VARSAYILAN_LIMITLER } from '../../mobile/hesaplaLimitleri'
import { DigerSayfasi } from './DigerSayfasi'
import { IksaSayfasi } from './IksaSayfasi'
import { KonumSayfasi } from './KonumSayfasi'
import { RiskSayfasi } from './RiskSayfasi'

const base = { x: 0.33, L: 1, Ad: 140, P: 45000, K: 1.3, isRiskEnabled: false, isExcavationEnabled: false }
const RISKLER = [
  { id: '0', label: 'Risksiz', value: 0, sortOrder: 0, isDefault: true },
  { id: '5', label: 'Düşük', value: 5, sortOrder: 1, isDefault: false },
]

it('diğer ayarlar: üç satır ilgili sayfayı açar', async () => {
  const onSec = jest.fn()
  render(<DigerSayfasi riskMetni="%0" riskKaynagi={{ tur: 'varsayilan' }} iksaMetni="Yok" konumMetni="Parsel seçilmedi" onSec={onSec} />)
  for (const [ad, id] of [[/Risk payı/, 'risk'], [/İksa/, 'iksa'], [/Konum/, 'konum']] as const) {
    await userEvent.click(screen.getByRole('button', { name: ad }))
    expect(onSec).toHaveBeenLastCalledWith(id)
  }
})

it('diğer ayarlar: parselden gelen riskin kaynağı satırda yazar, varsayılanda yazmaz', () => {
  const ortak = { riskMetni: '%10', iksaMetni: 'Yok', konumMetni: 'Boztepe', onSec: () => {} }
  const { rerender } = render(<DigerSayfasi {...ortak} riskKaynagi={{ tur: 'tkgm' }} />)
  expect(screen.getByRole('button', { name: /Risk payı/ }).textContent).toContain('TKGM Onaylı')
  rerender(<DigerSayfasi {...ortak} riskKaynagi={{ tur: 'varsayilan' }} />)
  expect(screen.getByRole('button', { name: /Risk payı/ }).textContent).not.toContain('Varsayılan')
})

it('risk: fiyatlı satırlar ve kaynak', async () => {
  const onRisk = jest.fn()
  render(<RiskSayfasi risk={0} seviyeler={RISKLER} kaynak={{ tur: 'tkgm' }} base={base} onRisk={onRisk} />)
  expect(screen.getByText(/TKGM Onaylı/)).toBeTruthy()
  const dusuk = screen.getByRole('button', { name: /Düşük.*%5/ })
  expect(dusuk.textContent).toContain('12.835.075 ₺')
  await userEvent.click(dusuk)
  expect(onRisk).toHaveBeenCalledWith(5)
})

it('iksa: sekme ve sabit tutar', async () => {
  const onMod = jest.fn()
  const onSabit = jest.fn()
  const ortak = { yuzde: 5, sabitTL: 0, limitler: VARSAYILAN_LIMITLER, onMod, onYuzde: () => {}, onSabit }
  const { rerender } = render(<IksaSayfasi {...ortak} mod="off" />)
  await userEvent.click(screen.getByRole('button', { name: 'Sabit tutar' }))
  expect(onMod).toHaveBeenCalledWith('manual')
  // Gerçek sayfada olduğu gibi: değer üstten geri beslenir.
  function Sabit() {
    const [v, setV] = React.useState(0)
    return <IksaSayfasi {...ortak} mod="manual" sabitTL={v} onSabit={(n) => { onSabit(n); setV(n) }} />
  }
  rerender(<Sabit />)
  await userEvent.type(screen.getByRole('textbox', { name: 'İksa tutarı' }), '250000')
  expect(onSabit).toHaveBeenLastCalledWith(250000)
})

function konum(ek: Partial<React.ComponentProps<typeof KonumSayfasi>> = {}) {
  const p = {
    parcelContext: null, arsaAlani: 0, onArsaAlani: jest.fn(), onParselSec: jest.fn(),
    referans: null, elleGirildi: false, onReferansFiyat: jest.fn(), ...ek,
  }
  function Kutu() {
    const [arsa, setArsa] = React.useState(p.arsaAlani)
    return <KonumSayfasi {...p} arsaAlani={arsa} onArsaAlani={(v) => { p.onArsaAlani(v); setArsa(v) }} />
  }
  render(<Kutu />)
  return p
}

it('konum: parsel seç, arsa alanı, piyasa fiyatı', async () => {
  const p = konum()
  expect(screen.getByText('Parsel seçilmedi')).toBeTruthy()
  await userEvent.click(screen.getByRole('button', { name: 'Haritadan parsel seç' }))
  expect(p.onParselSec).toHaveBeenCalled()
  await userEvent.type(screen.getByRole('textbox', { name: 'Arsa alanı (m²)' }), '360')
  expect(p.onArsaAlani).toHaveBeenLastCalledWith(360)
  await userEvent.type(screen.getByRole('textbox', { name: 'Piyasa fiyatı (isteğe bağlı)' }), '8000000{Enter}')
  expect(p.onReferansFiyat).toHaveBeenLastCalledWith(8000000)
})

it('konum: girilmiş piyasa fiyatı kaldırılır', async () => {
  const p = konum({ referans: { fiyat: 8000000, etiket: 'Piyasa fiyatı' }, elleGirildi: true })
  await userEvent.click(screen.getByRole('button', { name: 'Fiyatı kaldır' }))
  expect(p.onReferansFiyat).toHaveBeenCalledWith(null)
})
