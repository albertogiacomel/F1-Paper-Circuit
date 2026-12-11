/**
 * WCAG 2.2 relative luminance & contrast utilities and semantic color token registry.
 * Every foreground token is explicitly paired with its background surface token
 * to satisfy WCAG 2.2 SC 1.4.3 (G18 / G145) and avoid Failure F24.
 */

export interface ColorPairToken {
  id: string;
  description: string;
  light: {
    fgHex: string;
    bgHex: string;
    fgClass: string;
    bgClass: string;
  };
  dark: {
    fgHex: string;
    bgHex: string;
    fgClass: string;
    bgClass: string;
  };
  minRatio: number;
}

const normalizeHex = (hex: string): string => {
  const cleaned = hex.trim().replace(/^#/, '');
  if (cleaned.length === 3) {
    return cleaned
      .split('')
      .map((ch) => ch + ch)
      .join('');
  }
  return cleaned;
};

const linearizeChannel = (channel8Bit: number): number => {
  const srgb = channel8Bit / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
};

/**
 * Computes WCAG 2.2 relative luminance for a 3- or 6-digit hex color.
 * https://www.w3.org/TR/WCAG22/#dfn-relative-luminance
 */
export const getRelativeLuminance = (hexColor: string): number => {
  const hex = normalizeHex(hexColor);
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);

  return (
    0.2126 * linearizeChannel(r) +
    0.7152 * linearizeChannel(g) +
    0.0722 * linearizeChannel(b)
  );
};

/**
 * Computes WCAG 2.2 contrast ratio between two hex colors (1 to 21).
 * https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio
 */
export const getContrastRatio = (foregroundHex: string, backgroundHex: string): number => {
  const l1 = getRelativeLuminance(foregroundHex);
  const l2 = getRelativeLuminance(backgroundHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
};

/**
 * Selects the higher-contrast foreground color (light or dark) against the given background hex
 * using WCAG 2.2 relative luminance to satisfy Technique G18 (>= 4.5:1) and G145 (>= 3:1).
 */
export const getAccessibleForeground = (
  backgroundHex: string,
  lightForeground = '#FFFFFF',
  darkForeground = '#0F172A'
): string => {
  const lightRatio = getContrastRatio(lightForeground, backgroundHex);
  const darkRatio = getContrastRatio(darkForeground, backgroundHex);
  const best = lightRatio >= darkRatio
    ? { hex: lightForeground, ratio: lightRatio }
    : { hex: darkForeground, ratio: darkRatio };

  if (best.ratio < 4.5) {
    const blackRatio = getContrastRatio('#000000', backgroundHex);
    if (blackRatio > best.ratio) {
      return '#000000';
    }
  }

  return best.hex;
};

export const LIGHT_LOG_SURFACES = ['#FFFFFF', '#F8FAFC', '#F1F5F9'] as const;
export const DARK_LOG_SURFACES = ['#0F172A', '#1E293B'] as const;

export const SEMANTIC_COLOR_TOKENS = {
  turnBadge: {
    id: 'turnBadge',
    description: 'PlayerCard active turn corner badge',
    light: {
      fgHex: '#FFFFFF',
      bgHex: '#047857',
      fgClass: 'text-white',
      bgClass: 'bg-emerald-700',
    },
    dark: {
      fgHex: '#FFFFFF',
      bgHex: '#047857',
      fgClass: 'text-white',
      bgClass: 'bg-emerald-700',
    },
    minRatio: 4.5,
  },
  playerCardLabelActive: {
    id: 'playerCardLabelActive',
    description: 'PlayerCard active LAPS/POS/DADO labels on tinted stat surface',
    light: {
      fgHex: '#475569',
      bgHex: '#ECFDF5',
      fgClass: 'text-slate-600',
      bgClass: 'bg-emerald-50',
    },
    dark: {
      fgHex: '#CBD5E1',
      bgHex: '#022C22',
      fgClass: 'text-slate-300',
      bgClass: 'bg-emerald-950',
    },
    minRatio: 4.5,
  },
  playerCardLabelInactive: {
    id: 'playerCardLabelInactive',
    description: 'PlayerCard inactive LAPS/POS/DADO labels on solid neutral surface',
    light: {
      fgHex: '#475569',
      bgHex: '#F8FAFC',
      fgClass: 'text-slate-600',
      bgClass: 'bg-slate-50',
    },
    dark: {
      fgHex: '#CBD5E1',
      bgHex: '#0F172A',
      fgClass: 'text-slate-300',
      bgClass: 'bg-slate-900',
    },
    minRatio: 4.5,
  },
  playerCardStatInactive: {
    id: 'playerCardStatInactive',
    description: 'PlayerCard inactive inner stat box labels',
    light: {
      fgHex: '#475569',
      bgHex: '#FFFFFF',
      fgClass: 'text-slate-600',
      bgClass: 'bg-white',
    },
    dark: {
      fgHex: '#CBD5E1',
      bgHex: '#1E293B',
      fgClass: 'text-slate-300',
      bgClass: 'bg-slate-800',
    },
    minRatio: 4.5,
  },
  gameLogNeutral: {
    id: 'gameLogNeutral',
    description: 'GameLogs neutral body copy for all telemetry rows',
    light: {
      fgHex: '#0F172A',
      bgHex: '#F8FAFC',
      fgClass: 'text-slate-900',
      bgClass: 'bg-slate-50',
    },
    dark: {
      fgHex: '#F1F5F9',
      bgHex: '#1E293B',
      fgClass: 'text-slate-100',
      bgClass: 'bg-slate-800',
    },
    minRatio: 4.5,
  },
  gameLogHeading: {
    id: 'gameLogHeading',
    description: 'GameLogs telemetry panel header',
    light: {
      fgHex: '#334155',
      bgHex: '#FFFFFF',
      fgClass: 'text-slate-700',
      bgClass: 'bg-white',
    },
    dark: {
      fgHex: '#CBD5E1',
      bgHex: '#0F172A',
      fgClass: 'text-slate-300',
      bgClass: 'bg-slate-900',
    },
    minRatio: 4.5,
  },
  settingsSwitchLink: {
    id: 'settingsSwitchLink',
    description: 'SettingsModal mode switch action label',
    light: {
      fgHex: '#1D4ED8',
      bgHex: '#F1F5F9',
      fgClass: 'text-blue-700',
      bgClass: 'bg-slate-100',
    },
    dark: {
      fgHex: '#93C5FD',
      bgHex: '#334155',
      fgClass: 'text-blue-300',
      bgClass: 'bg-slate-700',
    },
    minRatio: 4.5,
  },
  settingsHelperText: {
    id: 'settingsHelperText',
    description: 'SettingsModal manual dice helper description',
    light: {
      fgHex: '#475569',
      bgHex: '#FFFFFF',
      fgClass: 'text-slate-600',
      bgClass: 'bg-white',
    },
    dark: {
      fgHex: '#CBD5E1',
      bgHex: '#1E293B',
      fgClass: 'text-slate-300',
      bgClass: 'bg-slate-800',
    },
    minRatio: 4.5,
  },
  settingsToggleOff: {
    id: 'settingsToggleOff',
    description: 'SettingsModal manual dice OFF state label',
    light: {
      fgHex: '#334155',
      bgHex: '#F1F5F9',
      fgClass: 'text-slate-700',
      bgClass: 'bg-slate-100',
    },
    dark: {
      fgHex: '#E2E8F0',
      bgHex: '#334155',
      fgClass: 'text-slate-200',
      bgClass: 'bg-slate-700',
    },
    minRatio: 4.5,
  },
  settingsToggleOn: {
    id: 'settingsToggleOn',
    description: 'SettingsModal manual dice ON state label',
    light: {
      fgHex: '#065F46',
      bgHex: '#ECFDF5',
      fgClass: 'text-emerald-800',
      bgClass: 'bg-emerald-50',
    },
    dark: {
      fgHex: '#6EE7B7',
      bgHex: '#022C22',
      fgClass: 'text-emerald-300',
      bgClass: 'bg-emerald-950',
    },
    minRatio: 4.5,
  },
  eventModalHint: {
    id: 'eventModalHint',
    description: 'EventModal manual dice instruction prompt',
    light: {
      fgHex: '#475569',
      bgHex: '#FFFFFF',
      fgClass: 'text-slate-600',
      bgClass: 'bg-white',
    },
    dark: {
      fgHex: '#CBD5E1',
      bgHex: '#1E293B',
      fgClass: 'text-slate-300',
      bgClass: 'bg-slate-800',
    },
    minRatio: 4.5,
  },
} as const satisfies Record<string, ColorPairToken>;
