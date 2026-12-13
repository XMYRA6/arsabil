// Akif telefon ekranlarının çizgi ikonları.
import type { ReactNode } from 'react'

const Ikon = ({ boy = 22, children }: { boy?: number; children: ReactNode }) => (
  <svg width={boy} height={boy} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {children}
  </svg>
)

export const ListeIkonu = () => <Ikon><path d="M5 7h14M5 12h14M5 17h9" /></Ikon>
export const KalemIkonu = () => <Ikon><path d="M4 20h4L19 9l-4-4L4 16z" /></Ikon>
export const KapatIkonu = () => <Ikon><path d="M6 6l12 12M18 6 6 18" /></Ikon>
export const MikIkonu = ({ boy }: { boy?: number }) => (
  <Ikon boy={boy}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></Ikon>
)
export const MikKapaliIkonu = () => (
  <Ikon><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3M4 4l16 16" /></Ikon>
)
export const GonderIkonu = () => <Ikon boy={20}><path d="M12 19V5M5 12l7-7 7 7" /></Ikon>
export const BalonIkonu = () => <Ikon boy={38}><path d="M21 11.500a8.500 8.500 0 0 1-12.400 7.500L3 21l2-5.600A8.500 8.500 0 1 1 21 11.500z" /></Ikon>
export const AraIkonu = () => <Ikon boy={18}><circle cx="11" cy="11" r="6.500" /><path d="m20 20-4-4" /></Ikon>
export const UcNoktaIkonu = () => <Ikon boy={18}><path d="M5 12h.01M12 12h.01M19 12h.01" /></Ikon>
