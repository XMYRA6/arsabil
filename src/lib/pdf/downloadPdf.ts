import { pdf } from '@react-pdf/renderer';
import type { DocumentProps } from '@react-pdf/renderer';
import type { ReactElement } from 'react';
import { resetInterFonts } from './fonts';

/**
 * PDF blob'unu uretip tarayicida indirmeyi baslatan ortak adim.
 *
 * Kayitli rapor ozeti (`saved_report_generator.ts`) kendi <Document>
 * agacini kurup burada indirir. (Hesapla ekranindaki on fizibilite raporu
 * artik sunucuda uretiliyor: `src/app/hesapla/raporIndir.ts`.)
 */
export async function downloadPdfBlob(
  element: ReactElement<DocumentProps>,
  filenamePrefix: string,
): Promise<void> {
  // Her indirmede taze Inter kaydi: fontkit glif onbellegi (`_glyphs`) belgeler
  // arasi paylasilirsa ayni oturumdaki 2. PDF'te glifler kayar (bkz. fonts.ts).
  resetInterFonts('/fonts');
  const blob = await pdf(element).toBlob();

  const url = URL.createObjectURL(blob);
  const a   = document.createElement('a');
  a.href     = url;
  a.download = `${filenamePrefix}_${new Date().toISOString().slice(0, 10)}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
