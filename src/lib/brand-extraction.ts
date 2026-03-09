import type { BrandExtractionResult } from '@/lib/types';

const PRIVATE_IP_PATTERNS = [
  /^127\./,
  /^10\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^192\.168\./,
  /^0\./,
  /^169\.254\./,
  /^::1$/,
  /^fc00:/i,
  /^fe80:/i,
  /^fd/i,
];

const HEX_RE = /#(?:[0-9a-fA-F]{3}){1,2}/g;

/**
 * Why: Brand ingestion fetches external URLs, so we enforce public HTTP(S) URLs to reduce SSRF risk.
 */
export function validatePublicHttpUrl(raw: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error('Invalid URL format');
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('Only HTTP and HTTPS URLs are allowed');
  }

  const normalizedHostname = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (normalizedHostname === 'localhost' || PRIVATE_IP_PATTERNS.some((p) => p.test(normalizedHostname))) {
    throw new Error('URLs pointing to private/internal addresses are not allowed');
  }

  return parsed;
}

/**
 * Why: Site name extraction should prefer explicit metadata but still work when metadata is missing.
 */
export function extractCompanyName(
  html: string,
  url: URL
): { value: string; confidence: number } {
  const ogSiteName = metaContent(html, 'og:site_name');
  if (ogSiteName) return { value: ogSiteName, confidence: 0.9 };

  const title = extractTitle(html);
  if (title) {
    const cleaned = title.replace(/\s*[|\-–—:]\s*(home|welcome|official).*$/i, '').trim();
    return { value: cleaned || title, confidence: 0.7 };
  }

  const domain = url.hostname.replace(/^www\./, '');
  const name = domain.split('.')[0];
  return {
    value: name.charAt(0).toUpperCase() + name.slice(1),
    confidence: 0.3,
  };
}

/**
 * Why: Logos are critical for brand fidelity and must gracefully fall back to favicon signals.
 */
export function extractLogo(
  html: string,
  url: URL
): { logoUrl: string; faviconUrl: string; confidence: number } {
  let logoUrl = '';
  let faviconUrl = '';
  let confidence = 0;

  const appleIcon = html.match(
    /<link[^>]*rel=["']apple-touch-icon["'][^>]*href=["']([^"']+)["']/i
  );
  if (appleIcon?.[1]) {
    logoUrl = resolveUrl(appleIcon[1], url);
    confidence = 0.85;
  }

  if (!logoUrl) {
    const ogImage = metaContent(html, 'og:image');
    if (ogImage) {
      logoUrl = resolveUrl(ogImage, url);
      confidence = 0.7;
    }
  }

  const faviconPatterns = [
    /<link[^>]*rel=["'](?:shortcut )?icon["'][^>]*href=["']([^"']+)["']/i,
    /<link[^>]*href=["']([^"']+)["'][^>]*rel=["'](?:shortcut )?icon["']/i,
  ];

  for (const pattern of faviconPatterns) {
    const match = html.match(pattern);
    if (match?.[1]) {
      faviconUrl = resolveUrl(match[1], url);
      if (!logoUrl) {
        logoUrl = faviconUrl;
        confidence = 0.5;
      }
      break;
    }
  }

  if (!faviconUrl) {
    faviconUrl = `${url.origin}/favicon.ico`;
  }

  if (!logoUrl) {
    logoUrl = faviconUrl;
    confidence = 0.3;
  }

  return { logoUrl, faviconUrl, confidence };
}

/**
 * Why: We derive consistent demo styling by finding high-signal non-neutral brand colors.
 */
export function extractColors(
  html: string
): { colors: { primary: string; secondary: string; accent: string }; confidence: number } {
  const foundColors: string[] = [];

  const themeColor = metaContent(html, 'theme-color');
  if (themeColor && /^#[0-9a-fA-F]{3,6}$/.test(themeColor)) {
    foundColors.push(themeColor);
  }

  const cssVarRe =
    /--(?:primary|brand|accent|color-primary|color-brand|main|secondary|theme)[^:]*:\s*(#[0-9a-fA-F]{3,6})/gi;
  let match: RegExpExecArray | null;
  while ((match = cssVarRe.exec(html)) !== null) {
    if (match[1]) foundColors.push(match[1]);
  }

  const styleBlocks = html.match(/<style[^>]*>([\s\S]*?)<\/style>/gi) || [];
  for (const block of styleBlocks) {
    const hexes = block.match(HEX_RE) || [];
    foundColors.push(...hexes);
  }

  const rgbRe = /rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/g;
  for (const block of styleBlocks) {
    let rgbMatch: RegExpExecArray | null;
    while ((rgbMatch = rgbRe.exec(block)) !== null) {
      const hex =
        '#' +
        [rgbMatch[1], rgbMatch[2], rgbMatch[3]]
          .map((v) => Number.parseInt(v, 10).toString(16).padStart(2, '0'))
          .join('');
      foundColors.push(hex);
    }
  }

  const unique = Array.from(new Set(foundColors.map(normalizeHex))).filter(
    (color) => /^#[0-9a-fA-F]{6}$/.test(color) && !isNeutralColor(color)
  );

  if (unique.length === 0) {
    return {
      colors: { primary: '#2563eb', secondary: '#7c3aed', accent: '#06b6d4' },
      confidence: 0.1,
    };
  }

  return {
    colors: {
      primary: unique[0],
      secondary: unique[1] || unique[0],
      accent: unique[2] || unique[1] || unique[0],
    },
    confidence: themeColor ? 0.85 : unique.length >= 2 ? 0.6 : 0.4,
  };
}

/**
 * Why: Matching typography makes generated demos feel closer to the target company's style.
 */
export function extractFontFamily(html: string): { fontFamily: string; confidence: number } {
  const googleFonts = html.match(
    /href=["']https?:\/\/fonts\.googleapis\.com\/css2?\?family=([^"'&]+)/i
  );
  if (googleFonts?.[1]) {
    const family = decodeURIComponent(googleFonts[1])
      .replace(/\+/g, ' ')
      .split(':')[0]
      .split('|')[0]
      .trim();

    return { fontFamily: family, confidence: 0.9 };
  }

  const bodyFont = html.match(/(?:body|html)\s*\{[^}]*font-family:\s*["']?([^;"'}\n]+)/i);
  if (bodyFont?.[1]) {
    return {
      fontFamily: bodyFont[1].split(',')[0].replace(/["']/g, '').trim(),
      confidence: 0.7,
    };
  }

  const anyFont = html.match(/font-family:\s*["']?([^;"'}\n]+)/i);
  if (anyFont?.[1]) {
    return {
      fontFamily: anyFont[1].split(',')[0].replace(/["']/g, '').trim(),
      confidence: 0.4,
    };
  }

  return { fontFamily: 'Inter', confidence: 0.1 };
}

/**
 * Why: Short taglines help generated pages feel purposeful and sales-ready out of the box.
 */
export function extractTagline(html: string): string | undefined {
  const ogDescription = metaContent(html, 'og:description');
  if (ogDescription && ogDescription.length <= 120) return ogDescription;

  const metaDescription = metaContent(html, 'description');
  if (metaDescription && metaDescription.length <= 120) return metaDescription;

  return undefined;
}

// ---------------------------------------------------------------------------
// Industry detection (merged from Claude Code build)
// ---------------------------------------------------------------------------

export const INDUSTRY_KEYWORDS: Record<string, string[]> = {
  Healthcare: ['health', 'medical', 'doctor', 'patient', 'hospital', 'clinic', 'pharmacy', 'wellness'],
  Banking: ['bank', 'finance', 'loan', 'mortgage', 'savings', 'credit', 'investment', 'wealth'],
  Insurance: ['insurance', 'policy', 'claim', 'coverage', 'premium', 'underwriting'],
  Retail: ['shop', 'store', 'cart', 'product', 'buy', 'price', 'sale', 'retail', 'ecommerce'],
  Technology: ['software', 'platform', 'api', 'developer', 'cloud', 'saas', 'app', 'tech', 'digital'],
  Airlines: ['flight', 'airline', 'travel', 'booking', 'airport', 'passenger', 'destination'],
  Telecom: ['mobile', 'wireless', 'network', 'broadband', 'telecom', '5g', 'connectivity', 'plan'],
  Education: ['learn', 'course', 'student', 'university', 'education', 'training', 'school'],
  'Real Estate': ['property', 'real estate', 'rent', 'lease', 'apartment', 'home', 'housing'],
  Automotive: ['car', 'vehicle', 'auto', 'drive', 'motor', 'dealer'],
  'Food & Beverage': ['restaurant', 'food', 'menu', 'order', 'delivery', 'dining', 'cuisine'],
  Media: ['news', 'media', 'content', 'publish', 'article', 'stream', 'video'],
};

/**
 * Why: Industry signals help SEs tailor demo messaging and trigger prompts.
 * Merged from Claude Code build.
 */
export function detectIndustry(html: string): { industry: string; confidence: number } {
  const text = html.replace(/<[^>]+>/g, ' ').toLowerCase();

  let bestIndustry = 'Technology';
  let bestCount = 0;

  for (const [industry, keywords] of Object.entries(INDUSTRY_KEYWORDS)) {
    let count = 0;
    for (const kw of keywords) {
      const matches = text.match(new RegExp(`\\b${kw}\\b`, 'gi'));
      if (matches) count += matches.length;
    }
    if (count > bestCount) {
      bestCount = count;
      bestIndustry = industry;
    }
  }

  const confidence = bestCount >= 10 ? 0.8 : bestCount >= 5 ? 0.6 : bestCount >= 2 ? 0.4 : 0.2;
  return { industry: bestIndustry, confidence };
}

/**
 * Why: API routes and previews need one normalized extraction payload from raw HTML.
 */
export function extractBrandFromHtml(html: string, url: URL): BrandExtractionResult {
  const company = extractCompanyName(html, url);
  const logo = extractLogo(html, url);
  const colors = extractColors(html);
  const font = extractFontFamily(html);
  const tagline = extractTagline(html);
  const industryResult = detectIndustry(html);

  return {
    companyName: company.value,
    logoUrl: logo.logoUrl,
    faviconUrl: logo.faviconUrl,
    colors: colors.colors,
    fontFamily: font.fontFamily,
    tagline,
    industry: industryResult.industry,
    confidence: {
      companyName: company.confidence,
      logoUrl: logo.confidence,
      faviconUrl: logo.faviconUrl ? 0.6 : 0.3,
      'colors.primary': colors.confidence,
      'colors.secondary': colors.confidence,
      'colors.accent': colors.confidence,
      fontFamily: font.confidence,
      tagline: tagline ? 0.7 : 0.1,
      industry: industryResult.confidence,
    },
  };
}

function resolveUrl(relative: string, base: URL): string {
  try {
    return new URL(relative, base.origin).href;
  } catch {
    return relative;
  }
}

function normalizeHex(color: string): string {
  const normalized = color.replace('#', '').toLowerCase();
  if (normalized.length === 3) {
    return `#${normalized[0]}${normalized[0]}${normalized[1]}${normalized[1]}${normalized[2]}${normalized[2]}`;
  }
  return `#${normalized}`;
}

function isNeutralColor(hex: string): boolean {
  const value = hex.replace('#', '').toLowerCase();
  if (value.length !== 6) return true;

  const r = Number.parseInt(value.slice(0, 2), 16);
  const g = Number.parseInt(value.slice(2, 4), 16);
  const b = Number.parseInt(value.slice(4, 6), 16);

  const maxDiff = Math.max(Math.abs(r - g), Math.abs(g - b), Math.abs(r - b));

  if (maxDiff < 20 && (r < 30 || r > 225)) return true;
  if (maxDiff < 10) return true;

  return false;
}

function extractTitle(html: string): string | null {
  const match = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  return match?.[1]?.trim() ?? null;
}

function metaContent(html: string, nameOrProperty: string): string | null {
  const patterns = [
    new RegExp(
      `<meta[^>]*(?:name|property)=["']${nameOrProperty}["'][^>]*content=["']([^"']*)["']`,
      'i'
    ),
    new RegExp(
      `<meta[^>]*content=["']([^"']*)["'][^>]*(?:name|property)=["']${nameOrProperty}["']`,
      'i'
    ),
  ];

  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) return match[1].trim();
  }

  return null;
}
