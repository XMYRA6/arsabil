'use client';

import { useEffect, useState } from 'react';
import { VARSAYILAN_LIMITLER, limitleriBirlestir, type HesaplaLimitleri } from './hesaplaLimitleri';

/** /api/settings'ten admin sinirlarini ceker; hata veya eksik alanda varsayilan doner. */
export function useHesaplaLimitleri(): HesaplaLimitleri {
  const [limitler, setLimitler] = useState<HesaplaLimitleri>(VARSAYILAN_LIMITLER);

  useEffect(() => {
    let iptal = false;
    fetch('/api/settings')
      .then((r) => r.json())
      .then((veri: { hesaplaLimitleri?: unknown } | null) => {
        if (!iptal) setLimitler(limitleriBirlestir(veri?.hesaplaLimitleri));
      })
      .catch(() => {});
    return () => {
      iptal = true;
    };
  }, []);

  return limitler;
}
