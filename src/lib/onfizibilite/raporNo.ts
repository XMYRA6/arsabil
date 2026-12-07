import type { PrismaClient } from '@prisma/client';

/** Rapor numarası: AB-<yıl>-<en az 5 haneli sıra>. */
export function formatRaporNo(year: number, seq: number): string {
  return `AB-${year}-${String(seq).padStart(5, '0')}`;
}

/**
 * Yılın bir sonraki rapor numarasını tek atomik upsert ile ayırır.
 * Yıl, UTC değil İstanbul saatine göre belirlenir.
 */
export async function allocateRaporNo(
  db: Pick<PrismaClient, '$queryRaw'>,
  now: Date = new Date(),
): Promise<string> {
  const y = Number(new Intl.DateTimeFormat('en', { timeZone: 'Europe/Istanbul', year: 'numeric' }).format(now));
  const rows = await db.$queryRaw<Array<{ last: number | bigint }>>`INSERT INTO "ReportCounter"(year,last) VALUES (${y},1) ON CONFLICT (year) DO UPDATE SET last = "ReportCounter".last + 1 RETURNING last`;
  return formatRaporNo(y, Number(rows[0].last));
}
