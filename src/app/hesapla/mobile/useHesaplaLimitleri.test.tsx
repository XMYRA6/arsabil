/** @jest-environment jsdom */
import { renderHook, waitFor } from '@testing-library/react';
import { VARSAYILAN_LIMITLER } from './hesaplaLimitleri';
import { useHesaplaLimitleri } from './useHesaplaLimitleri';

const fetchMock = jest.fn();
beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});

describe('useHesaplaLimitleri', () => {
  it('null alan icin varsayilan', async () => {
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ hesaplaLimitleri: null }) });
    const { result } = renderHook(() => useHesaplaLimitleri());
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/settings'));
    expect(result.current).toEqual(VARSAYILAN_LIMITLER);
  });

  it('fetch reddedilince varsayilan', async () => {
    fetchMock.mockRejectedValue(new Error('ag'));
    const { result } = renderHook(() => useHesaplaLimitleri());
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(result.current).toEqual(VARSAYILAN_LIMITLER);
  });

  it('gecerli birimFiyat uygulanir', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ hesaplaLimitleri: { birimFiyat: { min: 20000, max: 80000 } } }),
    });
    const { result } = renderHook(() => useHesaplaLimitleri());
    await waitFor(() => expect(result.current.birimFiyat).toEqual({ min: 20000, max: 80000 }));
  });
});
