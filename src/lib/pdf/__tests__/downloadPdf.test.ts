/** @jest-environment jsdom */
// Tarayıcı indirmesi de sunucu gibi her PDF'ten önce taze Inter kaydı almalı:
// paylaşılan fontkit glif önbelleği aynı oturumdaki 2. PDF'te glifleri bozar.
const sira: string[] = []
const toBlobMock = jest.fn(async () => {
  sira.push('toBlob')
  return new Blob(['%PDF'], { type: 'application/pdf' })
})
jest.mock('@react-pdf/renderer', () => ({
  pdf: jest.fn(() => ({ toBlob: toBlobMock })),
}))
const resetMock = jest.fn((base: string) => {
  sira.push('reset:' + base)
})
jest.mock('../fonts', () => ({
  resetInterFonts: (base: string) => resetMock(base),
}))

import React from 'react'
import { downloadPdfBlob } from '../downloadPdf'

beforeAll(() => {
  URL.createObjectURL = jest.fn(() => 'blob:x')
  URL.revokeObjectURL = jest.fn()
  jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
})

it('her indirmede resetInterFonts toBlob\'dan hemen önce çalışır', async () => {
  const el = React.createElement('div') as never
  await downloadPdfBlob(el, 'A')
  await downloadPdfBlob(el, 'B')
  expect(sira).toEqual(['reset:/fonts', 'toBlob', 'reset:/fonts', 'toBlob'])
})
