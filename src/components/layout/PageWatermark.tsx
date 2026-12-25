/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 21/12/2026
 * @description Tiled company logo and name watermark for page backgrounds.
 */
import { useEffect, useState } from 'react';
import { generalSettingsApi } from '../../services/generalSettingsService';
import { resolveUploadUrl } from '../../services/groupSubscriberService';

/**
 * @description Watermark brand type
 */
type WatermarkBrand = { companyName: string; logoUrl: string };

const FALLBACK_NAME = 'Chit Solution';
const TILE_COUNT = 12;

/**
 * @description Brand cache
 */
let brandCache: WatermarkBrand | null = null;

/**
 * @description Page watermark component
 */
export default function PageWatermark({
  companyName,
  tone = 'dark',
}: {
  companyName?: string;
  tone?: 'dark' | 'light';
}) {
  /**
   * @description Brand state
   */
  const [brand, setBrand] = useState<WatermarkBrand>(
    brandCache ?? { companyName: companyName ?? FALLBACK_NAME, logoUrl: '' }
  );

  /**
   * @description Company name effect
   */
  useEffect(() => {
    if (!companyName) return;
    setBrand((current) => ({ ...current, companyName }));
  }, [companyName]);

  /**
   * @description General settings effect
   */
  useEffect(() => {
    if (!localStorage.getItem('chit-token')) return;

    let cancelled = false;
    void generalSettingsApi
      .get()
      .then((settings) => {
        if (cancelled) return;
        const next = {
          companyName: settings.company.companyName || companyName || FALLBACK_NAME,
          logoUrl: resolveUploadUrl(settings.company.companyLogo) || '',
        };
        brandCache = next;
        setBrand(next);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [companyName]);

  /**
   * @description Label and logo source
   */
  const label = brand.companyName || companyName || FALLBACK_NAME;
  const logoSrc = brand.logoUrl || '/brand/chit-solution-logo.png';

  return (
    <div className={`page-watermark page-watermark--${tone}`} aria-hidden="true">
      <div className="page-watermark-sheet">
        {Array.from({ length: TILE_COUNT }, (_, index) => (
          <div key={index} className="page-watermark-mark">
            <img src={logoSrc} alt="" />
            <strong>{label}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}
