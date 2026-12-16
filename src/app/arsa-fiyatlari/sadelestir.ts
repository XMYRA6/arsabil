/** Türkçe-duyarlı sadeleştirme: "İ/ı/Ş…" ile yazılmış aramalar ASCII karşılıklarıyla da bulunur. */
export function sadelestir(s: string): string {
  return s
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g')
    .replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c')
}
