import path from 'path'
import { createElement } from 'react'
import { renderToBuffer, type DocumentProps } from '@react-pdf/renderer'
import type { ReactElement } from 'react'
import type { RaporModeli } from '@/lib/onfizibilite/raporModeli'
import { registerInterFonts } from '../fonts'
import { OnFizibiliteDocument } from './OnFizibiliteDocument'

/** Sunucuda PDF üretir; fontlar diskten (public/fonts) okunur. */
export async function renderOnFizibilitePdf(model: RaporModeli): Promise<Buffer> {
  registerInterFonts(path.join(process.cwd(), 'public', 'fonts'))
  const belge = createElement(OnFizibiliteDocument, { model }) as unknown as ReactElement<DocumentProps>
  return renderToBuffer(belge)
}
