import path from 'path'
import maxmind, { type AsnResponse, type CountryResponse, type Reader } from 'maxmind'

export type IpBilgi = { isp?: string; asn?: number; ulke?: string }

// IP'ler dışarı gönderilmez: DB-IP "lite" veritabanları build sırasında geo/ klasörüne iner.
let okuyucular: Promise<[Reader<AsnResponse> | null, Reader<CountryResponse> | null]> | null = null

const ac = <T extends AsnResponse | CountryResponse>(ad: string) =>
    maxmind.open<T>(path.join(process.cwd(), 'geo', ad)).catch(() => null)

export async function ipBilgi(ip: string): Promise<IpBilgi> {
    okuyucular ??= Promise.all([ac<AsnResponse>('asn.mmdb'), ac<CountryResponse>('country.mmdb')])
    const [asnDb, ulkeDb] = await okuyucular
    if (!maxmind.validate(ip)) return {}
    const a = asnDb?.get(ip)
    return {
        isp: a?.autonomous_system_organization,
        asn: a?.autonomous_system_number,
        ulke: ulkeDb?.get(ip)?.country?.iso_code,
    }
}
