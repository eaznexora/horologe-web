export interface HighlightBadgeConfig {
  enabled: boolean;
  text: string;
  bgColor: string;
  textColor: string;
}

export const HIGHLIGHT_BADGE_PRESETS: string[] = [
  'STEAL DEAL',
  'BEST DEAL',
  'RARE FIND',
  'JUST ARRIVED',
];

export const HIGHLIGHT_BADGE_SWATCHES: Array<{ name: string; hex: string }> = [
  { name: 'Champagne Bronze', hex: '#765733' },
  { name: 'Deep Espresso', hex: '#2A211B' },
  { name: 'Emerald Green', hex: '#1B4D3E' },
  { name: 'Crimson Ruby', hex: '#7F1D1D' },
  { name: 'Royal Navy', hex: '#1E3A5F' },
  { name: 'Warm Gold', hex: '#B8860B' },
];

export const DEFAULT_HIGHLIGHT_BADGE: HighlightBadgeConfig = {
  enabled: false,
  text: 'STEAL DEAL',
  bgColor: '#765733',
  textColor: '#FFFFFF',
};

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function isValidHexColor(val: unknown): val is string {
  return typeof val === 'string' && HEX_COLOR_RE.test(val.trim());
}

/**
 * Automatically chooses crisp dark or white text ink based on perceived luminance
 * of the chosen badge background hex color.
 */
export function getContrastTextColor(hexColor: string): string {
  const clean = (isValidHexColor(hexColor) ? hexColor.trim() : '#765733').replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean;

  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);

  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#1C1A17' : '#FFFFFF';
}

export function normalizeHighlightBadge(raw: any): HighlightBadgeConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_HIGHLIGHT_BADGE };
  }

  const bgColor = isValidHexColor(raw.bgColor) ? raw.bgColor.trim().toUpperCase() : '#765733';
  const textColor = isValidHexColor(raw.textColor)
    ? raw.textColor.trim().toUpperCase()
    : getContrastTextColor(bgColor);
  const trimmedText = String(raw.text ?? 'STEAL DEAL')
    .trim()
    .slice(0, 28);

  return {
    enabled: Boolean(raw.enabled),
    text: trimmedText || 'STEAL DEAL',
    bgColor,
    textColor,
  };
}
