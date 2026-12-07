import { Font } from '@react-pdf/renderer';

// Yerel Inter TTF'leri (public/fonts, OFL). Türkçe glifleri (İ ı Ş ş Ğ ğ) içerir
// ve CSP'ye takılan harici font isteği yapmaz.
export const INTER_FILES = {
  400: 'Inter-Regular.ttf',
  600: 'Inter-SemiBold.ttf',
  700: 'Inter-Bold.ttf',
} as const;

let registered = false;

/**
 * `base`: tarayıcıda `'/fonts'`, sunucuda `path.join(process.cwd(), 'public', 'fonts')`.
 * İdempotent: yalnız ilk çağrı kaydeder.
 */
export function registerInterFonts(base: string): void {
  if (registered) return;
  registered = true;
  interKaydet(base);
}

/**
 * Sunucu, her render'dan önce: Inter ailesini atıp taze kaynaklarla yeniden kaydeder.
 *
 * Neden: FontSource yüklediği fontkit font nesnesini süreç boyunca saklar; fontkit
 * de glif nesnelerini o nesnede önbellekler (`_glyphs`). PDF sonunda alt küme
 * (subset) yazılırken bileşik glifler (Ö, İ, Ş, ’) bileşenlerini (O, I, S, …)
 * `getGlyph(id)` ile codePoints'siz oluşturur ve önbelleğe koyar. Sonraki belgede
 * textkit aynı glifi önbellekten codePoints = [] ile alır, glif↔karakter eşlemesi
 * kayar: "Orta" → "rta", metin katmanı bozulur. Taze kayıt = taze fontkit nesnesi.
 * Yalnız Inter atılır; standart fontlar (Helvetica yedeği) yerinde kalır.
 */
export function resetInterFonts(base: string): void {
  delete Font.getRegisteredFonts()['Inter'];
  registered = true;
  interKaydet(base);
}

function interKaydet(base: string): void {
  Font.register({
    family: 'Inter',
    fonts: [
      { src: `${base}/${INTER_FILES[400]}`, fontWeight: 400 },
      { src: `${base}/${INTER_FILES[600]}`, fontWeight: 600 },
      { src: `${base}/${INTER_FILES[700]}`, fontWeight: 700 },
    ],
  });
  Font.registerHyphenationCallback((word) => [word]);
}
