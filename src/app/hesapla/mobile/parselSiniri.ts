type Geometri = { type?: string; coordinates?: unknown } | null | undefined

/** İlk poligonun dış halkası ([lng, lat] çiftleri). */
function disHalka(g: Geometri): [number, number][] | null {
    const c = g?.coordinates as unknown[] | undefined
    const halka = (g?.type === 'Polygon' ? c?.[0] : g?.type === 'MultiPolygon' ? (c?.[0] as unknown[])?.[0] : null) as
        | [number, number][]
        | null
        | undefined
    if (!Array.isArray(halka) || halka.length < 3) return null
    return halka.every(n => Number.isFinite(n?.[0]) && Number.isFinite(n?.[1])) ? halka : null
}

/**
 * Parselin gerçek sınırını verilen kutuya sığdıran SVG yolu. Boylam, enlemin
 * kosinüsüyle daraltılır ki şekil haritadakiyle aynı oranda görünsün; kuzey üsttedir.
 */
export function parselYolu(geometry: Geometri, genislik: number, yukseklik: number, bosluk = 3): string | null {
    let halka = disHalka(geometry)
    if (!halka) return null
    const [ilk, son] = [halka[0], halka[halka.length - 1]]
    if (ilk[0] === son[0] && ilk[1] === son[1]) halka = halka.slice(0, -1)

    const ortaEnlem = halka.reduce((t, n) => t + n[1], 0) / halka.length
    const k = Math.cos((ortaEnlem * Math.PI) / 180)
    const x = halka.map(n => n[0] * k)
    const y = halka.map(n => -n[1])
    const [minX, minY] = [Math.min(...x), Math.min(...y)]
    const gen = Math.max(...x) - minX
    const yuk = Math.max(...y) - minY
    if (!(gen > 0) || !(yuk > 0)) return null

    const olcek = Math.min((genislik - 2 * bosluk) / gen, (yukseklik - 2 * bosluk) / yuk)
    const kaydirX = (genislik - gen * olcek) / 2
    const kaydirY = (yukseklik - yuk * olcek) / 2
    return halka
        .map((_, i) => `${i === 0 ? 'M' : 'L'}${((x[i] - minX) * olcek + kaydirX).toFixed(1)} ${((y[i] - minY) * olcek + kaydirY).toFixed(1)}`)
        .join('') + 'Z'
}
