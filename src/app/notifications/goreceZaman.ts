/** "12 dk önce", "1 sa önce", "Dün", "2 gün önce"; bir haftadan eskiyse tarih. */
export function goreceZaman(iso: string, simdi = Date.now()): string {
    const dk = Math.floor((simdi - new Date(iso).getTime()) / 60000);
    if (dk < 1) return 'Şimdi';
    if (dk < 60) return `${dk} dk önce`;
    const sa = Math.floor(dk / 60);
    if (sa < 24) return `${sa} sa önce`;
    const gun = Math.floor(sa / 24);
    if (gun === 1) return 'Dün';
    if (gun < 7) return `${gun} gün önce`;
    return new Date(iso).toLocaleDateString('tr-TR');
}
