import { allocateRaporNo, formatRaporNo } from '../raporNo';

function mockDb(rows: unknown[]) {
  const $queryRaw = jest.fn().mockResolvedValue(rows);
  return { db: { $queryRaw } as never, $queryRaw };
}

function sqlOf(call: unknown[]): string {
  const strings = call[0] as TemplateStringsArray | { strings?: string[] };
  if (Array.isArray(strings)) return strings.join('?');
  return ((strings as { strings?: string[] }).strings ?? []).join('?');
}

describe('formatRaporNo', () => {
  it('pads sequence to 5 digits', () => {
    expect(formatRaporNo(2026, 1482)).toBe('AB-2026-01482');
  });
  it('does not truncate sequences longer than 5 digits', () => {
    expect(formatRaporNo(2026, 123456)).toBe('AB-2026-123456');
  });
});

describe('allocateRaporNo', () => {
  it('runs a single upsert and formats the returned counter', async () => {
    const { db, $queryRaw } = mockDb([{ last: 7 }]);
    await expect(allocateRaporNo(db, new Date('2026-12-08T10:00:00Z'))).resolves.toBe('AB-2026-00007');
    expect($queryRaw).toHaveBeenCalledTimes(1);
    const call = $queryRaw.mock.calls[0];
    expect(sqlOf(call)).toContain('ON CONFLICT');
    expect(call.slice(1)).toContain(2026);
  });

  it('accepts a BigInt counter from Postgres', async () => {
    const { db } = mockDb([{ last: BigInt(12) }]);
    await expect(allocateRaporNo(db, new Date('2026-06-01T00:00:00Z'))).resolves.toBe('AB-2026-00012');
  });

  it('uses the Istanbul calendar year, not UTC', async () => {
    const { db, $queryRaw } = mockDb([{ last: 1 }]);
    const no = await allocateRaporNo(db, new Date('2026-12-31T22:30:00Z'));
    expect(no).toBe('AB-2027-00001');
    expect($queryRaw.mock.calls[0].slice(1)).toContain(2027);
  });
});
