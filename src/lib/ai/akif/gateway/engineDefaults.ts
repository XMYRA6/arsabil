import { limitleriBirlestir, mobilBaslangicDuragi } from '@/app/hesapla/mobile/hesaplaLimitleri';
import type { QualityTier } from '@/app/hesapla/calculatorUiHelpers';

export interface EngineDefaults {
  K: number;
  /** ₺/m², her şey dahil (L=1). Telefon ekranıyla aynı kaynak: yönetim panelindeki inşaat sınıfları. */
  sinifFiyatlari: Record<QualityTier, number>;
}

export interface EngineDefaultsDb {
  globalSettings: {
    findUnique(a: {
      where: { id: string };
    }): Promise<{ hesaplaLimitleri?: unknown } | null>;
  };
  profitLevel: {
    findFirst(a: { where: { isDefault: boolean } }): Promise<{ value: number } | null>;
  };
}

export async function resolveEngineDefaults(db: EngineDefaultsDb): Promise<EngineDefaults> {
  // Fetch globalSettings singleton (id = 'settings')
  const globalSettingsRow = await db.globalSettings.findUnique({
    where: { id: 'settings' },
  });
  const { siniflar } = limitleriBirlestir(globalSettingsRow?.hesaplaLimitleri);
  const orta = mobilBaslangicDuragi(siniflar)!;
  const fiyat = (tier: QualityTier) => (siniflar.find((s) => s.tier === tier) ?? orta).fiyat;

  // Fetch default profit level
  const profitLevelRow = await db.profitLevel.findFirst({
    where: { isDefault: true },
  });

  // Resolve K (profit coefficient)
  const K = profitLevelRow?.value ?? 1.30;

  return {
    K,
    sinifFiyatlari: { standart: fiyat('standart'), orta: fiyat('orta'), luks: fiyat('luks') },
  };
}

export function sinifFiyati(defaults: EngineDefaults, tier: QualityTier | undefined): number {
  // Savunmacı: geçersiz bir tier sızarsa NaN yerine orta kademeye düş.
  return defaults.sinifFiyatlari[tier ?? 'orta'] ?? defaults.sinifFiyatlari.orta;
}
