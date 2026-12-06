import { getServerSession } from 'next-auth/next';
import { prisma } from '@/lib/prisma';
import { POST } from './route';

jest.mock('next-auth/next', () => ({ getServerSession: jest.fn() }));
jest.mock('@/lib/auth', () => ({ authOptions: {} }));
jest.mock('@/lib/prisma', () => ({
  prisma: { globalSettings: { upsert: jest.fn(), findUnique: jest.fn() } },
}));

const sess = getServerSession as jest.Mock;
const upsert = prisma.globalSettings.upsert as jest.Mock;

function istek(body: unknown) {
  return new Request('http://x/api/settings', { method: 'POST', body: JSON.stringify(body) });
}

beforeEach(() => {
  jest.clearAllMocks();
  upsert.mockResolvedValue({ id: 'settings' });
});

describe('POST /api/settings hesaplaLimitleri', () => {
  it('admin olmayan 403', async () => {
    sess.mockResolvedValue({ user: { role: 'USER' } });
    const res = await POST(istek({ hesaplaLimitleri: {} }));
    expect(res.status).toBe(403);
    expect(upsert).not.toHaveBeenCalled();
  });

  it('admin: gecersiz aralik varsayilana normalize edilip yazilir', async () => {
    sess.mockResolvedValue({ user: { role: 'ADMIN' } });
    const res = await POST(istek({ hesaplaLimitleri: { daireM2: { min: 300, max: 100 } } }));
    expect(res.status).toBe(200);
    const yazilan = upsert.mock.calls[0][0].update.hesaplaLimitleri;
    expect(yazilan.daireM2).toEqual({ min: 70, max: 250 });
    expect(upsert.mock.calls[0][0].create.hesaplaLimitleri).toEqual(yazilan);
  });

  it.each([['metin'], [5], [[1, 2]], [null]])('nesne olmayan %p 400', async (ham) => {
    sess.mockResolvedValue({ user: { role: 'ADMIN' } });
    const res = await POST(istek({ hesaplaLimitleri: ham }));
    expect(res.status).toBe(400);
    expect(upsert).not.toHaveBeenCalled();
  });

  it('hesaplaLimitleri yoksa dokunmaz', async () => {
    sess.mockResolvedValue({ user: { role: 'ADMIN' } });
    await POST(istek({ qualityLux: 1.5 }));
    expect(upsert.mock.calls[0][0].update).toEqual({ qualityLux: 1.5 });
  });
});
