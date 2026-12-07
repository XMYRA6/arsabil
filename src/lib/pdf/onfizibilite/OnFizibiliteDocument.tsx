import { Document } from '@react-pdf/renderer'
import type { RaporModeli } from '@/lib/onfizibilite/raporModeli'
import { BolgeKaniti } from './sayfalar/BolgeKaniti'
import { HesapDokumu } from './sayfalar/HesapDokumu'
import { Kapak } from './sayfalar/Kapak'
import { Senaryolar } from './sayfalar/Senaryolar'
import { Yontem } from './sayfalar/Yontem'

/** 5 sayfalık Ön Fizibilite Raporu; yalnız çizer, veri `buildReportModel`'den gelir. */
export function OnFizibiliteDocument({ model }: { model: RaporModeli }) {
  return (
    <Document title={`ArsaBil Ön Fizibilite Raporu ${model.raporNo}`} author="ArsaBil" language="tr">
      <Kapak m={model} />
      <BolgeKaniti m={model} />
      <HesapDokumu m={model} />
      <Senaryolar m={model} />
      <Yontem m={model} />
    </Document>
  )
}
