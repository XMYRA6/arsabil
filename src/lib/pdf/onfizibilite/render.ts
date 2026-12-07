import path from 'path'
import { createElement } from 'react'
import { renderToBuffer, type DocumentProps } from '@react-pdf/renderer'
import type { ReactElement } from 'react'
import type { RaporModeli } from '@/lib/onfizibilite/raporModeli'
import { resetInterFonts } from '../fonts'
import { OnFizibiliteDocument } from './OnFizibiliteDocument'

// Font kaydı süreç genelinde (global) olduğundan render'lar sıraya alınır: bir
// isteğin font sıfırlaması, devam eden başka bir render'ın fontunu değiştirmesin.
let kuyruk: Promise<unknown> = Promise.resolve()

/** Sunucuda PDF üretir; fontlar diskten (public/fonts) her render için taze okunur. */
export function renderOnFizibilitePdf(model: RaporModeli): Promise<Buffer> {
  const is = kuyruk.then(() => {
    resetInterFonts(path.join(process.cwd(), 'public', 'fonts'))
    const belge = createElement(OnFizibiliteDocument, { model }) as unknown as ReactElement<DocumentProps>
    return renderToBuffer(belge)
  })
  kuyruk = is.catch(() => undefined)
  return is
}
