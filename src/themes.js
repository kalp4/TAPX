export const THEME_KEY = 'tapx_theme_pref';
export const CUSTOM_THEMES_KEY = 'tapx_custom_themes_v1';
export const THEME_PAINT_CACHE_KEY = 'tapx_theme_paint_v1';

const HEX_RE = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function normalizeHex(value, fallback = '#000000') {
  const raw = String(value || '').trim();
  const match = HEX_RE.exec(raw);
  if (!match) return normalizeHexFallback(fallback);
  const body = match[1];
  const full = body.length === 3 ? body.split('').map((c) => c + c).join('') : body;
  return `#${full.toUpperCase()}`;
}

function normalizeHexFallback(fallback) {
  const match = HEX_RE.exec(String(fallback || '').trim());
  if (!match) return '#000000';
  const body = match[1];
  const full = body.length === 3 ? body.split('').map((c) => c + c).join('') : body;
  return `#${full.toUpperCase()}`;
}

export function isValidHex(value) {
  return HEX_RE.test(String(value || '').trim());
}

export function hexToRgb(hex) {
  const full = normalizeHex(hex).slice(1);
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16)
  };
}

export function hexToRgbTriplet(hex) {
  const { r, g, b } = hexToRgb(hex);
  return `${r}, ${g}, ${b}`;
}

export function rgbToHex(r, g, b) {
  const toByte = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0').toUpperCase();
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

export function mixHex(hexA, hexB, weightB = 0.5) {
  const w = Math.max(0, Math.min(1, Number(weightB) || 0));
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex(
    a.r + (b.r - a.r) * w,
    a.g + (b.g - a.g) * w,
    a.b + (b.b - a.b) * w
  );
}

export function getRelativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c) => {
    const norm = c / 255;
    return norm <= 0.03928 ? norm / 12.92 : ((norm + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function getContrastRatio(hexA, hexB) {
  const l1 = getRelativeLuminance(hexA);
  const l2 = getRelativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function isColorDark(hex) {
  return getRelativeLuminance(hex) < 0.32;
}

export function getContrastInkColor(hex, isDark = true) {
  const clean = String(hex || '').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return isDark ? '#0E0F13' : '#111318';
  const lum = getRelativeLuminance(`#${full}`);
  return lum > 0.179 ? (isDark ? '#0E0F13' : '#111318') : '#F7F8FA';
}

export function pickBestContrastInk(bgHex, darkCandidate = '#0E0F13', lightCandidate = '#FFFFFF') {
  const darkHex = normalizeHex(darkCandidate);
  const lightHex = normalizeHex(lightCandidate);
  const darkRatio = getContrastRatio(bgHex, darkHex);
  const lightRatio = getContrastRatio(bgHex, lightHex);
  const bestCandidate = darkRatio >= lightRatio ? darkHex : lightHex;
  if (Math.max(darkRatio, lightRatio) >= 4.5) return bestCandidate;
  const pureBlackRatio = getContrastRatio(bgHex, '#000000');
  const pureWhiteRatio = getContrastRatio(bgHex, '#FFFFFF');
  return pureBlackRatio >= pureWhiteRatio ? '#000000' : '#FFFFFF';
}

export function ensureAccessibleColor(fgHex, bgHex, minRatio = 4.5, darkTarget = '#111318', lightTarget = '#F7F8FA') {
  const fg = normalizeHex(fgHex);
  const bg = normalizeHex(bgHex);
  if (getContrastRatio(fg, bg) >= minRatio) return fg;

  const target = isColorDark(bg) ? normalizeHex(lightTarget) : normalizeHex(darkTarget);
  let low = 0;
  let high = 1;
  let best = target;

  for (let i = 0; i < 14; i++) {
    const mid = (low + high) / 2;
    const candidate = mixHex(fg, target, mid);
    if (getContrastRatio(candidate, bg) >= minRatio) {
      best = candidate;
      high = mid;
    } else {
      low = mid;
    }
  }
  return getContrastRatio(best, bg) >= minRatio ? best : target;
}

export function hslToHex(hue, saturation, lightness) {
  const h = ((Number(hue) % 360) + 360) % 360;
  const s = Math.max(0, Math.min(100, Number(saturation))) / 100;
  const l = Math.max(0, Math.min(100, Number(lightness))) / 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbToHex(255 * f(0), 255 * f(8), 255 * f(4));
}

export const OBSIDIAN_PALETTE = {
  canvas: '#0E0F13',
  surface: '#171920',
  elevated: '#20242F',
  well: '#12141A',
  accent: '#C8FF2E',
  textPrimary: '#F7F8FA',
  textSecondary: '#A8B0C2',
  textMuted: '#8B93A7',
  outline: '#07080B',
  border: '#262A36',
  borderStrong: '#32384A',
  income: '#22D38A',
  expense: '#FF5470',
  transfer: '#FFB800',
  info: '#38BDF8',
  dockBg: '#1E212B',
  activeSurface: '#C8FF2E',
  activeInk: '#0E0F13',
  textAccent: '#C8FF2E',
  focus: '#C8FF2E',
  isSignatureLight: false
};

export const PORCELAIN_PALETTE = {
  canvas: '#F3F5F8',
  surface: '#FFFFFF',
  elevated: '#FFFFFF',
  well: '#E8ECF2',
  accent: '#C8FF2E',
  textPrimary: '#111318',
  textSecondary: '#4B5263',
  textMuted: '#5B6375',
  outline: '#111318',
  border: '#DFE2E8',
  borderStrong: '#AEB3BC',
  income: '#10B981',
  expense: '#F43F5E',
  transfer: '#F59E0B',
  info: '#0EA5E9',
  dockBg: '#FFFFFF',
  activeSurface: '#111318',
  activeInk: '#C8FF2E',
  textAccent: '#111318',
  focus: '#111318',
  isSignatureLight: true
};

export const BUILT_IN_THEMES = [
  {
    id: 'dark',
    pref: 'dark',
    name: 'Obsidian Lime',
    tagline: 'Signature dark · Electric lime',
    category: 'dark',
    isSignature: true,
    palette: OBSIDIAN_PALETTE
  },
  {
    id: 'light',
    pref: 'light',
    name: 'Porcelain Lime',
    tagline: 'Signature light · Crisp ink',
    category: 'light',
    isSignature: true,
    palette: PORCELAIN_PALETTE
  },
  {
    id: 'midnight-indigo',
    pref: 'preset:midnight-indigo',
    name: 'Midnight Indigo',
    tagline: 'Deep slate · Sky cobalt',
    category: 'dark',
    palette: {
      canvas: '#0B1020',
      surface: '#131A31',
      well: '#0E1427',
      accent: '#60A5FA',
      textPrimary: '#F1F5FF',
      outline: '#050811'
    }
  },
  {
    id: 'amoled-oled',
    pref: 'preset:amoled-oled',
    name: 'Pitch OLED',
    tagline: 'True black · Neon mint',
    category: 'dark',
    palette: {
      canvas: '#000000',
      surface: '#0C0E12',
      well: '#07080B',
      accent: '#00FFA3',
      textPrimary: '#FFFFFF',
      outline: '#000000',
      border: '#1F242D'
    }
  },
  {
    id: 'cyber-cherry',
    pref: 'preset:cyber-cherry',
    name: 'Tokyo Neon',
    tagline: 'Dark plum · Sakura pink',
    category: 'dark',
    palette: {
      canvas: '#110B14',
      surface: '#1B1220',
      well: '#140D18',
      accent: '#FF4D8D',
      textPrimary: '#FFF5FA',
      outline: '#08040A'
    }
  },
  {
    id: 'espresso-amber',
    pref: 'preset:espresso-amber',
    name: 'Warm Espresso',
    tagline: 'Roasted cocoa · Amber gold',
    category: 'dark',
    palette: {
      canvas: '#14100E',
      surface: '#1F1815',
      well: '#17120F',
      accent: '#F59E0B',
      textPrimary: '#FAF3EB',
      outline: '#0A0706'
    }
  },
  {
    id: 'nordic-pine',
    pref: 'preset:nordic-pine',
    name: 'Pine Forest',
    tagline: 'Deep moss · Emerald glow',
    category: 'dark',
    palette: {
      canvas: '#0B1412',
      surface: '#12201C',
      well: '#0D1815',
      accent: '#34D399',
      textPrimary: '#ECFDF5',
      outline: '#050A09'
    }
  },
  {
    id: 'dracula-violet',
    pref: 'preset:dracula-violet',
    name: 'Velvet Violet',
    tagline: 'Twilight slate · Lavender',
    category: 'dark',
    palette: {
      canvas: '#13111C',
      surface: '#1D192B',
      well: '#161321',
      accent: '#A78BFA',
      textPrimary: '#F5F3FF',
      outline: '#090710'
    }
  },
  {
    id: 'warm-sand',
    pref: 'preset:warm-sand',
    name: 'Desert Sand',
    tagline: 'Warm paper · Terracotta',
    category: 'light',
    palette: {
      canvas: '#F5EFE6',
      surface: '#FFFDF9',
      well: '#EAE1D3',
      accent: '#EA580C',
      textPrimary: '#1F1812',
      outline: '#1F1812'
    }
  },
  {
    id: 'matcha-cream',
    pref: 'preset:matcha-cream',
    name: 'Matcha Studio',
    tagline: 'Sage oat · Botanical green',
    category: 'light',
    palette: {
      canvas: '#EEF4EE',
      surface: '#FCFDFC',
      well: '#DFEBDF',
      accent: '#16A34A',
      textPrimary: '#112216',
      outline: '#112216'
    }
  },
  {
    id: 'lavender-cloud',
    pref: 'preset:lavender-cloud',
    name: 'Soft Lavender',
    tagline: 'Lilac mist · Royal violet',
    category: 'light',
    palette: {
      canvas: '#F3F0FA',
      surface: '#FFFFFF',
      well: '#E6E0F4',
      accent: '#7C3AED',
      textPrimary: '#18122B',
      outline: '#18122B'
    }
  },
  {
    id: 'ocean-breeze',
    pref: 'preset:ocean-breeze',
    name: 'Coastal Mist',
    tagline: 'Sky wash · Ocean cyan',
    category: 'light',
    palette: {
      canvas: '#EDF6FA',
      surface: '#FFFFFF',
      well: '#DCECF3',
      accent: '#0369A1',
      textPrimary: '#0C1E2C',
      outline: '#0C1E2C'
    }
  }
];

export const CURATED_THEMES = BUILT_IN_THEMES.filter((item) => !item.isSignature);

export function createStarterPalette(mode = 'dark') {
  const base = mode === 'light' ? PORCELAIN_PALETTE : OBSIDIAN_PALETTE;
  return {
    canvas: base.canvas,
    surface: base.surface,
    well: base.well,
    accent: mode === 'light' ? '#2563EB' : '#C8FF2E',
    textPrimary: base.textPrimary,
    outline: base.outline,
    textMuted: null,
    border: null,
    income: null,
    expense: null,
    transfer: null,
    info: null
  };
}

export function generateHarmoniousPalette(mode = 'random') {
  const dark = mode === 'dark' ? true : mode === 'light' ? false : Math.random() > 0.4;
  const baseHue = Math.floor(Math.random() * 360);
  const accentHue = (baseHue + [0, 35, 145, 210][Math.floor(Math.random() * 4)]) % 360;

  if (dark) {
    const canvas = hslToHex(baseHue, 26, 7);
    const surface = hslToHex(baseHue, 24, 12);
    const well = hslToHex(baseHue, 26, 9);
    const accent = hslToHex(accentHue, 88, 62);
    const textPrimary = hslToHex(baseHue, 20, 97);
    const outline = hslToHex(baseHue, 32, 3);
    return {
      canvas,
      surface,
      well,
      accent,
      textPrimary,
      outline,
      textMuted: null,
      border: null,
      income: null,
      expense: null,
      transfer: null,
      info: null
    };
  }

  const canvas = hslToHex(baseHue, 35, 95);
  const surface = '#FFFFFF';
  const well = hslToHex(baseHue, 28, 90);
  const accent = hslToHex(accentHue, 82, 46);
  const textPrimary = hslToHex(baseHue, 35, 11);
  const outline = textPrimary;
  return {
    canvas,
    surface,
    well,
    accent,
    textPrimary,
    outline,
    textMuted: null,
    border: null,
    income: null,
    expense: null,
    transfer: null,
    info: null
  };
}

export function sanitizeCustomTheme(raw, fallbackIndex = 1) {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw.palette && typeof raw.palette === 'object' ? raw.palette : raw;
  const canvas = normalizeHex(p.canvas, OBSIDIAN_PALETTE.canvas);
  const dark = isColorDark(canvas);
  const fallback = dark ? OBSIDIAN_PALETTE : PORCELAIN_PALETTE;

  const sanitizeOptional = (val) => (val && isValidHex(val) ? normalizeHex(val) : null);

  return {
    id: String(raw.id || `custom-${Date.now()}-${fallbackIndex}`).replace(/[^a-zA-Z0-9_-]/g, ''),
    name: String(raw.name || `Custom Theme ${fallbackIndex}`).trim().slice(0, 32) || `Custom Theme ${fallbackIndex}`,
    updatedAt: raw.updatedAt || new Date().toISOString(),
    palette: {
      canvas,
      surface: normalizeHex(p.surface, fallback.surface),
      well: normalizeHex(p.well, fallback.well),
      accent: normalizeHex(p.accent, dark ? '#C8FF2E' : '#2563EB'),
      textPrimary: normalizeHex(p.textPrimary, fallback.textPrimary),
      outline: normalizeHex(p.outline, fallback.outline),
      textMuted: sanitizeOptional(p.textMuted),
      border: sanitizeOptional(p.border),
      income: sanitizeOptional(p.income),
      expense: sanitizeOptional(p.expense),
      transfer: sanitizeOptional(p.transfer),
      info: sanitizeOptional(p.info)
    }
  };
}

export function loadCustomThemes() {
  try {
    const raw = JSON.parse(localStorage.getItem(CUSTOM_THEMES_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw.map((item, idx) => sanitizeCustomTheme(item, idx + 1)).filter(Boolean);
  } catch {
    return [];
  }
}

export function saveCustomThemes(themes) {
  const cleaned = Array.isArray(themes)
    ? themes.map((item, idx) => sanitizeCustomTheme(item, idx + 1)).filter(Boolean)
    : [];
  try {
    localStorage.setItem(CUSTOM_THEMES_KEY, JSON.stringify(cleaned));
  } catch {}
  return cleaned;
}

export function synthesizeFullPalette(rawPalette, { isSignatureLight = false, isSignatureDark = false } = {}) {
  if (isSignatureDark) return { ...OBSIDIAN_PALETTE, isDark: true };
  if (isSignatureLight) return { ...PORCELAIN_PALETTE, isDark: false };

  const canvas = normalizeHex(rawPalette?.canvas, OBSIDIAN_PALETTE.canvas);
  const isDark = isColorDark(canvas);
  const baseDefaults = isDark ? OBSIDIAN_PALETTE : PORCELAIN_PALETTE;

  const surface = normalizeHex(rawPalette?.surface, baseDefaults.surface);
  const well = normalizeHex(rawPalette?.well, mixHex(canvas, surface, isDark ? 0.35 : 0.42));
  const accent = normalizeHex(rawPalette?.accent, baseDefaults.accent);
  const outline = normalizeHex(rawPalette?.outline, isDark ? mixHex(canvas, '#000000', 0.65) : baseDefaults.outline);

  const rawTextPrimary = normalizeHex(rawPalette?.textPrimary, baseDefaults.textPrimary);
  const primaryOnSurface = ensureAccessibleColor(rawTextPrimary, surface, 4.5, '#111318', '#F7F8FA');
  const textPrimary =
    getContrastRatio(primaryOnSurface, canvas) >= 4.5
      ? primaryOnSurface
      : ensureAccessibleColor(primaryOnSurface, canvas, 4.5, '#111318', '#F7F8FA');

  const elevated = normalizeHex(
    rawPalette?.elevated,
    isDark ? mixHex(surface, textPrimary, 0.065) : mixHex(surface, '#FFFFFF', 0.5)
  );

  const rawTextSecondary = rawPalette?.textSecondary
    ? normalizeHex(rawPalette.textSecondary)
    : mixHex(textPrimary, surface, isDark ? 0.31 : 0.28);
  const secOnSurface = ensureAccessibleColor(rawTextSecondary, surface, 4.2, '#111318', '#F7F8FA');
  const textSecondary =
    getContrastRatio(secOnSurface, well) >= 4.2
      ? secOnSurface
      : ensureAccessibleColor(secOnSurface, well, 4.2, '#111318', '#F7F8FA');

  const rawTextMuted = rawPalette?.textMuted
    ? normalizeHex(rawPalette.textMuted)
    : mixHex(textPrimary, surface, isDark ? 0.44 : 0.42);
  const mutedOnSurface = ensureAccessibleColor(rawTextMuted, surface, 3.6, '#111318', '#F7F8FA');
  const textMuted =
    getContrastRatio(mutedOnSurface, well) >= 3.5
      ? mutedOnSurface
      : ensureAccessibleColor(mutedOnSurface, well, 3.5, '#111318', '#F7F8FA');

  const border = rawPalette?.border
    ? normalizeHex(rawPalette.border)
    : isDark
    ? mixHex(surface, textPrimary, 0.14)
    : mixHex(surface, outline, 0.14);

  const borderStrong = rawPalette?.borderStrong
    ? normalizeHex(rawPalette.borderStrong)
    : isDark
    ? mixHex(surface, textPrimary, 0.24)
    : mixHex(surface, outline, 0.35);

  const income = normalizeHex(rawPalette?.income, baseDefaults.income);
  const expense = normalizeHex(rawPalette?.expense, baseDefaults.expense);
  const transfer = normalizeHex(rawPalette?.transfer, baseDefaults.transfer);
  const info = normalizeHex(rawPalette?.info, baseDefaults.info);

  const incomeText = ensureAccessibleColor(income, surface, 4.5, '#065F46', '#6EE7B7');
  const expenseText = ensureAccessibleColor(expense, surface, 4.5, '#9F1239', '#FDA4AF');
  const transferText = ensureAccessibleColor(transfer, surface, 4.5, '#92400E', '#FCD34D');
  const infoText = ensureAccessibleColor(info, surface, 4.5, '#075985', '#7DD3FC');

  const activeSurface = accent;
  const activeInk = pickBestContrastInk(activeSurface, outline, '#FFFFFF');
  const accentOnSurface = ensureAccessibleColor(accent, surface, 4.5, outline, '#F7F8FA');
  const textAccent =
    getContrastRatio(accentOnSurface, well) >= 4.5
      ? accentOnSurface
      : ensureAccessibleColor(accentOnSurface, well, 4.5, outline, '#F7F8FA');
  const focus = getContrastRatio(accent, canvas) >= 2.2 ? accent : outline;
  const dockBg = isDark ? mixHex(surface, elevated, 0.65) : surface;

  return {
    isDark,
    isSignatureLight: false,
    canvas,
    surface,
    elevated,
    well,
    accent,
    textPrimary,
    textSecondary,
    textMuted,
    outline,
    border,
    borderStrong,
    income,
    expense,
    transfer,
    info,
    incomeText,
    expenseText,
    transferText,
    infoText,
    dockBg,
    activeSurface,
    activeInk,
    textAccent,
    focus
  };
}

export function resolveThemeDefinition(themePref = 'dark', systemPrefersDark = true, customThemes = []) {
  const pref = String(themePref || 'dark');

  if (pref === 'system') {
    const targetId = systemPrefersDark ? 'dark' : 'light';
    const def = BUILT_IN_THEMES.find((t) => t.id === targetId);
    return {
      id: def.id,
      pref: 'system',
      name: `Auto · ${def.name}`,
      shortName: def.name,
      isCustom: false,
      palette: synthesizeFullPalette(def.palette, {
        isSignatureDark: def.id === 'dark',
        isSignatureLight: def.id === 'light'
      })
    };
  }

  if (pref === 'dark' || pref === 'light') {
    const def = BUILT_IN_THEMES.find((t) => t.id === pref);
    return {
      id: def.id,
      pref: def.pref,
      name: def.name,
      shortName: def.name,
      isCustom: false,
      palette: synthesizeFullPalette(def.palette, {
        isSignatureDark: def.id === 'dark',
        isSignatureLight: def.id === 'light'
      })
    };
  }

  if (pref.startsWith('preset:')) {
    const presetId = pref.slice('preset:'.length);
    const def = BUILT_IN_THEMES.find((t) => t.id === presetId);
    if (def) {
      return {
        id: def.id,
        pref: def.pref,
        name: def.name,
        shortName: def.name,
        isCustom: false,
        palette: synthesizeFullPalette(def.palette, {
          isSignatureDark: def.id === 'dark',
          isSignatureLight: def.id === 'light'
        })
      };
    }
  }

  if (pref.startsWith('custom:')) {
    const customId = pref.slice('custom:'.length);
    const custom = Array.isArray(customThemes) ? customThemes.find((t) => t.id === customId) : null;
    if (custom) {
      return {
        id: custom.id,
        pref,
        name: custom.name,
        shortName: custom.name,
        isCustom: true,
        palette: synthesizeFullPalette(custom.palette)
      };
    }
  }

  const fallback = BUILT_IN_THEMES[0];
  return {
    id: fallback.id,
    pref: fallback.pref,
    name: fallback.name,
    shortName: fallback.name,
    isCustom: false,
    palette: synthesizeFullPalette(fallback.palette, { isSignatureDark: true })
  };
}

export function buildCssVarsForPalette(palette) {
  const p = palette;
  const isDark = Boolean(p.isDark);
  const outlineRgb = hexToRgbTriplet(p.outline);
  const surfaceRgb = hexToRgbTriplet(p.surface);
  const accentRgb = hexToRgbTriplet(p.accent);
  const incomeRgb = hexToRgbTriplet(p.income);
  const expenseRgb = hexToRgbTriplet(p.expense);
  const transferRgb = hexToRgbTriplet(p.transfer);
  const infoRgb = hexToRgbTriplet(p.info);
  const textPrimaryRgb = hexToRgbTriplet(p.textPrimary);
  const canvasRgb = hexToRgbTriplet(p.canvas);

  const onIncome = pickBestContrastInk(p.income, p.outline, '#FFFFFF');
  const onExpense = pickBestContrastInk(p.expense, p.outline, '#FFFFFF');
  const onTransfer = pickBestContrastInk(p.transfer, p.outline, '#FFFFFF');
  const onInfo = pickBestContrastInk(p.info, p.outline, '#FFFFFF');

  const sheen = isDark
    ? 'linear-gradient(180deg, rgba(247, 248, 250, 0.05) 0%, rgba(247, 248, 250, 0) 48%)'
    : 'linear-gradient(180deg, rgba(255, 255, 255, 0.85) 0%, rgba(255, 255, 255, 0) 55%)';

  const cardShadow = isDark
    ? `inset 0 1px 0 rgba(247, 248, 250, 0.04), 0 2px 0 ${p.outline}`
    : `inset 0 1px 0 rgba(255, 255, 255, 0.9), 0 2px 0 rgba(${outlineRgb}, 0.08)`;

  const elevatedShadow = isDark
    ? `inset 0 1px 0 rgba(247, 248, 250, 0.06), 0 3px 0 ${p.outline}`
    : `0 3px 0 rgba(${outlineRgb}, 0.14)`;

  const elevatedShadowActive = isDark
    ? `0 1px 0 ${p.outline}`
    : `0 1px 0 rgba(${outlineRgb}, 0.14)`;

  const heroShadow = isDark
    ? `inset 0 1px 0 rgba(247, 248, 250, 0.06), 0 5px 0 ${p.outline}`
    : `inset 0 1.5px 0 rgba(255, 255, 255, 0.95), 0 5px 0 ${p.outline}`;

  const pillIdleShadow = isDark
    ? `inset 0 1px 0 rgba(247, 248, 250, 0.04), 0 2px 0 ${p.outline}`
    : `inset 0 1px 0 rgba(255, 255, 255, 0.95), 0 2px 0 rgba(${outlineRgb}, 0.09)`;

  const pillActiveShadow = isDark
    ? `inset 0 1.5px 0 rgba(255, 255, 255, 0.45), 0 3px 0 ${p.outline}`
    : p.isSignatureLight
    ? `0 3px 0 rgba(${outlineRgb}, 0.28)`
    : `inset 0 1.5px 0 rgba(255, 255, 255, 0.35), 0 3px 0 rgba(${outlineRgb}, 0.26)`;

  const pillActiveShadowPressed = isDark
    ? `0 1px 0 ${p.outline}`
    : `0 1px 0 rgba(${outlineRgb}, 0.26)`;

  const numpadShadow = isDark
    ? `inset 0 1px 0 rgba(247, 248, 250, 0.08), 0 3px 0 ${p.outline}`
    : `inset 0 1.5px 0 rgba(255, 255, 255, 0.95), 0 3px 0 ${p.outline}`;

  const primaryBtnShadow = isDark
    ? `inset 0 1.5px 0 rgba(255, 255, 255, 0.48), 0 4px 0 ${p.outline}`
    : p.isSignatureLight
    ? `inset 0 1.5px 0 rgba(255, 255, 255, 0.16), 0 4px 0 rgba(${outlineRgb}, 0.28)`
    : `inset 0 1.5px 0 rgba(255, 255, 255, 0.35), 0 4px 0 ${p.outline}`;

  const primaryBtnShadowActive = isDark
    ? `0 2px 0 ${p.outline}`
    : p.isSignatureLight
    ? `0 2px 0 rgba(${outlineRgb}, 0.28)`
    : `0 2px 0 ${p.outline}`;

  const dockShadow = isDark
    ? `inset 0 1.5px 0 rgba(247, 248, 250, 0.1), 0 4px 0 ${p.outline}, 0 14px 32px rgba(0, 0, 0, 0.62)`
    : `inset 0 1.5px 0 rgba(255, 255, 255, 0.95), 0 4px 0 ${p.outline}, 0 12px 28px rgba(${outlineRgb}, 0.18)`;

  const lensShadow = isDark
    ? `inset 0 2px 0 rgba(255, 255, 255, 0.45), 0 3px 0 ${p.outline}`
    : `inset 0 1.5px 0 rgba(255, 255, 255, 0.25), 0 3px 0 rgba(${outlineRgb}, 0.3)`;

  const sheetShadow = isDark
    ? `0 8px 0 ${p.outline}`
    : `0 8px 0 rgba(${outlineRgb}, 0.18)`;

  return {
    '--v-canvas': p.canvas,
    '--v-canvas-rgb': canvasRgb,
    '--v-surface': p.surface,
    '--v-surface-rgb': surfaceRgb,
    '--v-elevated': p.elevated,
    '--v-well': p.well,
    '--v-accent': p.accent,
    '--v-accent-rgb': accentRgb,
    '--v-text-primary': p.textPrimary,
    '--v-text-primary-rgb': textPrimaryRgb,
    '--v-text-secondary': p.textSecondary,
    '--v-text-muted': p.textMuted,
    '--v-text-accent': p.textAccent,
    '--v-outline': p.outline,
    '--v-outline-rgb': outlineRgb,
    '--v-border': p.border,
    '--v-border-strong': p.borderStrong,
    '--v-active-surface': p.activeSurface,
    '--v-active-ink': p.activeInk,
    '--v-focus': p.focus,
    '--v-dock-bg': p.dockBg,
    '--v-lens-bg': p.activeSurface,
    '--v-lens-ink': p.activeInk,
    '--v-income': p.income,
    '--v-income-rgb': incomeRgb,
    '--v-income-text': p.incomeText,
    '--v-on-income': onIncome,
    '--v-expense': p.expense,
    '--v-expense-rgb': expenseRgb,
    '--v-expense-text': p.expenseText,
    '--v-on-expense': onExpense,
    '--v-transfer': p.transfer,
    '--v-transfer-rgb': transferRgb,
    '--v-transfer-text': p.transferText,
    '--v-on-transfer': onTransfer,
    '--v-info': p.info,
    '--v-info-rgb': infoRgb,
    '--v-info-text': p.infoText,
    '--v-on-info': onInfo,
    '--v-on-accent': pickBestContrastInk(p.accent, p.outline, '#FFFFFF'),
    '--v-sheen': sheen,
    '--v-card-shadow': cardShadow,
    '--v-elevated-shadow': elevatedShadow,
    '--v-elevated-shadow-active': elevatedShadowActive,
    '--v-hero-shadow': heroShadow,
    '--v-pill-idle-shadow': pillIdleShadow,
    '--v-pill-active-shadow': pillActiveShadow,
    '--v-pill-active-shadow-pressed': pillActiveShadowPressed,
    '--v-numpad-shadow': numpadShadow,
    '--v-primary-btn-shadow': primaryBtnShadow,
    '--v-primary-btn-shadow-active': primaryBtnShadowActive,
    '--v-dock-shadow': dockShadow,
    '--v-lens-shadow': lensShadow,
    '--v-sheet-shadow': sheetShadow,
    '--v-app-frame-shadow': isDark
      ? '0 12px 48px rgba(0, 0, 0, 0.65)'
      : `0 12px 48px rgba(${outlineRgb}, 0.1)`,
    '--v-input-shadow': isDark
      ? 'inset 0 2px 0 rgba(0, 0, 0, 0.4)'
      : 'none',
    '--v-seg-shadow': isDark
      ? 'inset 0 2px 0 rgba(0, 0, 0, 0.45)'
      : `inset 0 1px 2px rgba(${outlineRgb}, 0.08)`,
    '--v-auth-frame-shadow': isDark
      ? `0 14px 48px rgba(0, 0, 0, 0.55), 0 6px 0 ${p.outline}`
      : `0 14px 44px rgba(${outlineRgb}, 0.12), 0 6px 0 ${p.outline}`,
    '--v-list-hover': isDark ? p.elevated : mixHex(p.surface, p.well, 0.45),
    '--v-numpad-special-text': isDark ? p.textAccent : p.textPrimary,
    '--v-numpad-special-bg': isDark ? p.elevated : p.well,
    '--v-numpad-special-hover': isDark ? mixHex(p.elevated, p.textPrimary, 0.06) : mixHex(p.well, p.outline, 0.07),
    '--v-numpad-border': isDark ? p.outline : `rgba(${outlineRgb}, 0.85)`,
    '--v-card-border': isDark ? p.border : `rgba(${outlineRgb}, 0.14)`,
    '--v-elevated-border': isDark ? p.borderStrong : `rgba(${outlineRgb}, 0.35)`,
    '--v-input-border': isDark ? p.border : `rgba(${outlineRgb}, 0.22)`,
    '--v-subtle-border': isDark ? p.border : `rgba(${outlineRgb}, 0.1)`,
    '--v-dash-border': isDark ? p.borderStrong : `rgba(${outlineRgb}, 0.28)`,
    '--v-divider': isDark ? p.border : `rgba(${outlineRgb}, 0.14)`,
    '--v-cta-idle-bg': isDark ? p.surface : p.well,
    '--v-cta-idle-border': isDark ? p.border : `rgba(${outlineRgb}, 0.22)`,
    '--v-halo-accent-alpha': isDark ? '0.12' : '0.24',
    '--v-halo-info-alpha': isDark ? '0.05' : '0.09',
    '--v-handle-color': isDark ? `rgba(${hexToRgbTriplet(p.textMuted)}, 0.45)` : `rgba(${outlineRgb}, 0.25)`,
    '--v-nav-lens-border': p.outline,
    '--v-badge-on-outline': ensureAccessibleColor(p.accent, p.outline, 4.5, '#111318', '#FFFFFF'),
    '--v-edit-idle-bg': isDark ? p.elevated : p.well,
    '--v-edit-idle-hover': p.isSignatureLight ? p.textPrimary : p.textAccent
  };
}

export function applyThemeToDocument(themeDef) {
  if (typeof document === 'undefined' || !themeDef?.palette) return;
  const p = themeDef.palette;
  const isDark = Boolean(p.isDark);
  const vars = buildCssVarsForPalette(p);
  const root = document.documentElement;

  Object.entries(vars).forEach(([key, val]) => {
    root.style.setProperty(key, val);
  });

  root.style.backgroundColor = p.canvas;
  root.style.colorScheme = isDark ? 'dark' : 'light';
  root.dataset.theme = isDark ? 'dark' : 'light';
  root.dataset.themeId = themeDef.id || (isDark ? 'dark' : 'light');

  if (document.body) document.body.style.backgroundColor = p.canvas;
  const rootNode = document.getElementById('root');
  if (rootNode) rootNode.style.backgroundColor = p.canvas;

  document.querySelectorAll('meta[name="theme-color"]').forEach((node) => node.remove());
  const meta = document.createElement('meta');
  meta.id = 'theme-color-meta';
  meta.name = 'theme-color';
  meta.content = p.canvas;
  document.head.appendChild(meta);

  const statusBarMeta = document.getElementById('apple-status-bar-meta');
  if (statusBarMeta) {
    statusBarMeta.setAttribute('content', isDark ? 'black-translucent' : 'default');
  }

  try {
    if (themeDef.pref && themeDef.pref !== 'preview') {
      localStorage.setItem(
        THEME_PAINT_CACHE_KEY,
        JSON.stringify({
          pref: themeDef.pref,
          isDark,
          canvasHex: p.canvas,
          vars
        })
      );
    }
  } catch {}
}

export function getThemeTokens(themeInput) {
  let resolved;
  if (typeof themeInput === 'boolean') {
    resolved = resolveThemeDefinition(themeInput ? 'dark' : 'light', themeInput, []);
  } else if (themeInput && typeof themeInput === 'object' && themeInput.palette) {
    resolved = {
      ...themeInput,
      palette: themeInput.palette.textSecondary ? themeInput.palette : synthesizeFullPalette(themeInput.palette)
    };
  } else if (typeof themeInput === 'string') {
    resolved = resolveThemeDefinition(themeInput, true, []);
  } else {
    resolved = resolveThemeDefinition('dark', true, []);
  }

  const p = resolved.palette;
  const isDark = Boolean(p.isDark);

  return {
    id: resolved.id,
    pref: resolved.pref,
    name: resolved.name,
    shortName: resolved.shortName,
    isCustom: Boolean(resolved.isCustom),
    isDark,
    palette: p,
    bg: 'v-bg',
    appFrame: 'v-app-frame',
    surfaceHalo: 'v-surface-halo',
    dockScrim: 'v-dock-scrim',
    sheetBg: 'v-sheet-bg',
    sheetHandle: 'v-sheet-handle',
    heroCard: 'v-hero-card',
    heroCardIncome: 'v-hero-card-income',
    heroCardTransfer: 'v-hero-card-transfer',
    heroCardWarning: 'v-hero-card-warning',
    accountCardHero: 'account-sheen v-account-card-hero',
    card: 'v-card',
    cardElevated: 'v-card-elevated',
    cardSubtle: 'v-card-subtle',
    well: 'v-well',
    listRow: 'v-list-row',
    notePill: 'v-note-pill',
    input: 'v-input',
    pillIdle: 'v-pill-idle',
    pillActive: 'v-pill-active',
    pillSelectedBorder: 'v-pill-selected-border',
    chipSoft: 'v-chip-soft',
    numpadKey: 'v-numpad-key',
    numpadKeySpecial: 'v-numpad-key-special',
    numpadKeyDelete: 'v-numpad-key-delete',
    ctaIdle: 'v-cta-idle',
    segmentedBg: 'v-segmented-bg',
    segmentedThumb: 'v-segmented-thumb',
    segmentedTextActive: 'v-segmented-text-active',
    outline: 'v-outline-border',
    badgeBorder: 'v-badge-border',
    iconBadge: 'v-icon-badge',
    trackBg: 'v-track-bg',
    dashBorder: 'v-dash-border',
    toastBg: 'v-toast-bg',
    toastUndoBtn: 'v-toast-undo-btn',
    dangerBtn: 'v-danger-btn',
    dangerSoftBtn: 'v-danger-soft-btn',
    warningBanner: 'v-warning-banner',
    textPrimary: 'v-text-primary',
    textAccent: 'v-text-accent',
    textSecondary: 'v-text-secondary',
    textMuted: 'v-text-muted',
    incomeText: 'v-income-text',
    expenseText: 'v-expense-text',
    transferText: 'v-transfer-text',
    infoText: 'v-info-text',
    expenseHoverText: 'v-expense-hover-text',
    incomeBadge: 'v-income-badge',
    incomeSoft: 'v-income-soft',
    incomeSoftBorder: 'v-income-soft-border',
    expenseBadge: 'v-expense-badge',
    expenseSoft: 'v-expense-soft',
    transferBadge: 'v-transfer-badge',
    transferSoft: 'v-transfer-soft',
    transferSoftBorder: 'v-transfer-soft-border',
    infoBadge: 'v-info-badge',
    infoSoft: 'v-info-soft',
    infoSoftBorder: 'v-info-soft-border',
    accentBadge: 'v-accent-badge',
    incomeBar: 'v-income-bar',
    expenseBar: 'v-expense-bar',
    transferBar: 'v-transfer-bar',
    infoBar: 'v-info-bar',
    swatchRing: 'v-swatch-ring',
    incomeHex: p.income,
    expenseHex: p.expense,
    transferHex: p.transfer,
    infoHex: p.info,
    accentHex: p.accent,
    inkHex: p.outline,
    outlineHex: p.outline,
    surfaceHex: p.surface,
    elevatedHex: p.elevated,
    wellHex: p.well,
    canvasHex: p.canvas,
    lensBgHex: p.activeSurface,
    lensInkHex: p.activeInk,
    textPrimaryHex: p.textPrimary,
    textAccentHex: p.textAccent,
    textMutedHex: p.textMuted,
    mutedStrokeHex: isDark ? p.textMuted : mixHex(p.textMuted, p.surface, 0.35),
    paceLineHex: isDark ? p.textAccent : p.textPrimary,
    paceDotHex: p.textPrimary,
    accentRgb: hexToRgbTriplet(p.accent),
    incomeRgb: hexToRgbTriplet(p.income),
    transferRgb: hexToRgbTriplet(p.transfer),
    expenseRgb: hexToRgbTriplet(p.expense),
    dockBar: 'v-nav-dock',
    dockLens: 'v-nav-lens',
    dockTextActive: 'v-dock-text-active',
    dockTextIdle: 'v-dock-text-idle',
    primaryBtnExpense: 'v-primary-btn-expense',
    primaryBtnIncome: 'v-primary-btn-income',
    primaryBtnTransfer: 'v-primary-btn-transfer',
    divider: 'v-divider',
    stickyHeader: 'v-sticky-header',
    spinnerBorder: 'v-spinner-border',
    sidebarTabHover: 'v-sidebar-tab-hover',
    authFrame: 'v-auth-frame',
    authLogoBox: 'v-auth-logo-box',
    authBadgeShadow: 'v-auth-badge-shadow',
    activeBadgeOnCard: 'v-active-badge-on-card',
    accountEditBtnActive: 'v-account-edit-active',
    accountEditBtnIdle: 'v-account-edit-idle',
    cardSelectedBorder: 'v-card-selected-border',
    barSelected: 'v-bar-selected',
    barEmptySelected: 'v-bar-empty-selected',
    barEmptyIdle: 'v-bar-empty-idle',
    accentDot: 'v-accent-dot',
    eqTrackSelected: 'v-eq-track-selected',
    eqBarSelected: 'v-eq-bar-selected',
    eqBarNormal: 'v-eq-bar-normal',
    heatmapLevel1: 'v-heatmap-1',
    heatmapLevel2: 'v-heatmap-2',
    heatmapLevel3: 'v-heatmap-3',
    heatmapLevel4: 'v-heatmap-4',
    heatmapLegend1: 'v-heatmap-legend-1',
    heatmapLegend2: 'v-heatmap-legend-2',
    heatmapLegend3: 'v-heatmap-legend-3',
    heatmapLegend4: 'v-heatmap-legend-4',
    heatmapHighText: 'v-heatmap-high-text'
  };
}
