/** @jest-environment jsdom */
import React from 'react'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'

const replaceMock = jest.fn()
let sp = new URLSearchParams('')
jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: replaceMock, push: jest.fn() }),
  useSearchParams: () => sp,
}))
jest.mock('@/components/listing-wizard/ManualParcelEntryForm', () => ({
  ManualParcelEntryForm: ({ onLocationFound }: { onLocationFound: (a: number, b: number, r: unknown, e?: unknown) => void }) => (
    <button onClick={() => onLocationFound(41, 39.7, {}, { adaNo: '1' })}>manuel-bul</button>
  ),
}))
jest.mock('@/components/listing-wizard/ParcelPicker', () => ({ ParcelPicker: () => <div>harita-picker</div> }))

import { DegerTelefon } from './DegerTelefon'

const CARD = {
  parcel: { il: 'İzmir', ilce: 'Urla', mahalle: 'Zeytinalanı', ada: '101', parsel: '7', areaSqm: 1250, geometry: { type: 'Polygon', coordinates: [] } },
  risk: { faultDistanceM: 1800, floodQ100: false, status: 'ok' },
  value: { tier: 'free', insufficientData: false, freeRangeLow: 7900000, freeRangeHigh: 9600000, pricePerSqmCoarse: 7000 },
  neighborhood: { geojson: null },
  comparables: { count: 0 },
  demographicsAvailable: false,
}
const yanit = (ok: boolean, status = 200) => jest.fn().mockResolvedValue({ ok, status, json: async () => CARD })

beforeEach(() => { replaceMock.mockReset(); sp = new URLSearchParams('') })

it('?mahalleId&ada&parsel bağlantısı tek istek atar ve sonucu açar', async () => {
  sp = new URLSearchParams('mahalleId=5&ada=101&parsel=7')
  global.fetch = yanit(true) as jest.Mock
  render(<DegerTelefon />)
  await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'Ada 101 · Parsel 7' })).toBeInTheDocument())
  expect(global.fetch).toHaveBeenCalledTimes(1)
  expect((global.fetch as jest.Mock).mock.calls[0][0]).toBe('/api/deger/kart?mahalleId=5&ada=101&parsel=7')
})

it('?lat&lng bağlantısı da tek istek atar', async () => {
  sp = new URLSearchParams('lat=41&lng=39.7')
  global.fetch = yanit(true) as jest.Mock
  render(<DegerTelefon />)
  await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: /Ada 101/ })).toBeInTheDocument())
  expect(global.fetch).toHaveBeenCalledTimes(1)
})

it.each([[404, 'Parsel bulunamadı'], [429, 'Çok fazla sorgu'], [503, 'TKGM servisi'], [500, 'Beklenmeyen bir hata']])(
  '%i hatası role=alert ile gösterilir ve form kalır', async (kod, metin) => {
    global.fetch = yanit(false, kod) as jest.Mock
    render(<DegerTelefon />)
    fireEvent.click(screen.getByText('manuel-bul'))
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(metin))
    expect(screen.getByText('manuel-bul')).toBeInTheDocument()
  })

it('ağ hatası "Bağlantı hatası" yazar', async () => {
  global.fetch = jest.fn().mockRejectedValue(new Error('x')) as jest.Mock
  render(<DegerTelefon />)
  fireEvent.click(screen.getByText('manuel-bul'))
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Bağlantı hatası'))
})

it('istek sürerken "Yükleniyor…" görünür', async () => {
  global.fetch = jest.fn(() => new Promise(() => {})) as jest.Mock
  render(<DegerTelefon />)
  fireEvent.click(screen.getByText('manuel-bul'))
  expect(await screen.findByRole('status')).toHaveTextContent('Yükleniyor…')
})

it('Geri forma döner ve yeni sorgu yapılabilir', async () => {
  global.fetch = yanit(true) as jest.Mock
  render(<DegerTelefon />)
  fireEvent.click(screen.getByText('manuel-bul'))
  await screen.findByRole('heading', { level: 1, name: /Ada 101/ })
  fireEvent.click(screen.getByRole('button', { name: 'Geri' }))
  expect(replaceMock).toHaveBeenLastCalledWith('/deger')
  fireEvent.click(await screen.findByText('manuel-bul'))
  await screen.findByRole('heading', { level: 1, name: /Ada 101/ })
  expect(global.fetch).toHaveBeenCalledTimes(2)
})
