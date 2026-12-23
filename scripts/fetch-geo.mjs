// DB-IP "lite" veritabanlarını (CC BY 4.0) geo/ klasörüne indirir. İnmezse build sürer,
// yalnız sağlayıcı/ülke bilgisi boş kalır.
import fs from 'node:fs'
import zlib from 'node:zlib'

const aylar = [0, 1].map(geri => {
    const d = new Date()
    d.setUTCDate(1)
    d.setUTCMonth(d.getUTCMonth() - geri)
    return d.toISOString().slice(0, 7)
})

fs.mkdirSync('geo', { recursive: true })
for (const tur of ['asn', 'country']) {
    let indi = false
    for (const ay of aylar) {
        try {
            const r = await fetch(`https://download.db-ip.com/free/dbip-${tur}-lite-${ay}.mmdb.gz`)
            if (!r.ok) continue
            fs.writeFileSync(`geo/${tur}.mmdb`, zlib.gunzipSync(Buffer.from(await r.arrayBuffer())))
            indi = true
            break
        } catch { /* sonraki ay */ }
    }
    console.log(`geo/${tur}: ${indi ? 'indirildi' : 'İNDİRİLEMEDİ'}`)
}
