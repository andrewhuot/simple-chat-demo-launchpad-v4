import { normalizeHexColor } from '@/lib/color';
import type { BrandExtractionResult, BrandProfile, LaunchpadConfig } from '@/lib/types';

const DEFAULT_PRIMARY = '#2563eb';
const DEFAULT_ACCENT = '#7c3aed';
const DEFAULT_FONT = 'Manrope';

/**
 * Why: The UI and export pipeline need one resolved brand object that merges extraction signals
 * with explicit user overrides in a deterministic priority order.
 */
export function buildBrandProfile(
  config: LaunchpadConfig,
  extraction: BrandExtractionResult | null
): BrandProfile {
  const companyName = extraction?.companyName || config.companyName;
  const primaryColor = normalizeHexColor(
    config.overrides.primaryColor || extraction?.colors.primary || DEFAULT_PRIMARY,
    DEFAULT_PRIMARY
  );
  const accentColor = normalizeHexColor(
    config.overrides.accentColor || extraction?.colors.accent || DEFAULT_ACCENT,
    DEFAULT_ACCENT
  );

  const logoUrl =
    config.overrides.logoUrl ||
    extraction?.logoUrl ||
    extraction?.faviconUrl ||
    `${normalizeOrigin(config.companyUrl)}/favicon.ico`;

  return {
    companyName,
    logoUrl,
    primaryColor,
    accentColor,
    fontFamily: extraction?.fontFamily || DEFAULT_FONT,
    tagline: config.overrides.tagline || extraction?.tagline,
    backgroundImage: config.overrides.backgroundImage,
  };
}

function normalizeOrigin(url: string): string {
  try {
    return new URL(url).origin;
  } catch {
    return 'https://example.com';
  }
}
