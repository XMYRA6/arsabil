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
