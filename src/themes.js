export const THEME_KEY = 'tapx_theme_pref';
export const THEME_MODE_KEY = 'tapx_theme_mode';
export const CUSTOM_THEMES_KEY = 'tapx_custom_themes_v1';
export const THEME_PAINT_CACHE_KEY = 'tapx_theme_paint_v1';
export const SURFACE_STYLE_KEY = 'tapx_surface_style_v1';
export const THEME_UPDATED_AT_KEY = 'tapx_theme_updated_at_v1';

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

export function hexToHsl(hex) {
  const { r: r255, g: g255, b: b255 } = hexToRgb(hex);
  const r = r255 / 255;
  const g = g255 / 255;
  const b = b255 / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }

  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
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
  expense: '#FF453A',
  transfer: '#FFB800',
  info: '#38BDF8',
  incomeText: '#22D38A',
  expenseText: '#FF453A',
  transferText: '#FFB800',
  infoText: '#38BDF8',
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
  expense: '#EF4444',
  transfer: '#F59E0B',
  info: '#0EA5E9',
  incomeText: '#059669',
  expenseText: '#DC2626',
  transferText: '#D97706',
  infoText: '#0284C7',
  dockBg: '#FFFFFF',
  activeSurface: '#111318',
  activeInk: '#C8FF2E',
  textAccent: '#111318',
  focus: '#111318',
  isSignatureLight: true
};

export const BUILT_IN_THEME_FAMILIES = [
  {
    id: 'default',
    family: 'default',
    name: 'Velo Lime',
    tagline: 'Signature Obsidian & Porcelain',
    nativeMode: 'dark',
    isSignature: true,
    dark: OBSIDIAN_PALETTE,
    light: PORCELAIN_PALETTE
  },
  {
    id: 'midnight-indigo',
    family: 'preset:midnight-indigo',
    name: 'Midnight Indigo',
    tagline: 'Slate indigo & sky cobalt',
    nativeMode: 'dark',
    dark: {
      canvas: '#0B1020',
      surface: '#131A31',
      well: '#0E1427',
      accent: '#60A5FA',
      textPrimary: '#F1F5FF',
      outline: '#050811'
    },
    light: {
      canvas: '#EEF4FF',
      surface: '#FFFFFF',
      well: '#DCE7FE',
      accent: '#2563EB',
      textPrimary: '#0F172A',
      outline: '#0F172A'
    }
  },
  {
    id: 'amoled-oled',
    family: 'preset:amoled-oled',
    name: 'Pitch Mint',
    tagline: 'Pure contrast & neon mint',
    nativeMode: 'dark',
    dark: {
      canvas: '#000000',
      surface: '#0C0E12',
      well: '#07080B',
      accent: '#00FFA3',
      textPrimary: '#FFFFFF',
      outline: '#000000',
      border: '#1F242D'
    },
    light: {
      canvas: '#F5FBF8',
      surface: '#FFFFFF',
      well: '#E3F5EC',
      accent: '#047857',
      textPrimary: '#051A13',
      outline: '#051A13'
    }
  },
  {
    id: 'cyber-cherry',
    family: 'preset:cyber-cherry',
    name: 'Tokyo Neon',
    tagline: 'Plum twilight & sakura pink',
    nativeMode: 'dark',
    dark: {
      canvas: '#110B14',
      surface: '#1B1220',
      well: '#140D18',
      accent: '#FF4D8D',
      textPrimary: '#FFF5FA',
      outline: '#08040A'
    },
    light: {
      canvas: '#FFF2F7',
      surface: '#FFFFFF',
      well: '#FCE0EC',
      accent: '#D91660',
      textPrimary: '#240B16',
      outline: '#240B16'
    }
  },
  {
    id: 'espresso-amber',
    family: 'preset:espresso-amber',
    name: 'Warm Espresso',
    tagline: 'Roasted cocoa & amber gold',
    nativeMode: 'dark',
    dark: {
      canvas: '#14100E',
      surface: '#1F1815',
      well: '#17120F',
      accent: '#F59E0B',
      textPrimary: '#FAF3EB',
      outline: '#0A0706'
    },
    light: {
      canvas: '#FBF5EC',
      surface: '#FFFDF9',
      well: '#F2E6D5',
      accent: '#B45309',
      textPrimary: '#23170E',
      outline: '#23170E'
    }
  },
  {
    id: 'nordic-pine',
    family: 'preset:nordic-pine',
    name: 'Pine Forest',
    tagline: 'Nordic moss & emerald',
    nativeMode: 'dark',
    dark: {
      canvas: '#0B1412',
      surface: '#12201C',
      well: '#0D1815',
      accent: '#34D399',
      textPrimary: '#ECFDF5',
      outline: '#050A09'
    },
    light: {
      canvas: '#ECF6F2',
      surface: '#FCFDFC',
      well: '#D7EBE2',
      accent: '#047857',
      textPrimary: '#0B241B',
      outline: '#0B241B'
    }
  },
  {
    id: 'dracula-violet',
    family: 'preset:dracula-violet',
    name: 'Velvet Violet',
    tagline: 'Twilight slate & amethyst',
    nativeMode: 'dark',
    dark: {
      canvas: '#13111C',
      surface: '#1D192B',
      well: '#161321',
      accent: '#A78BFA',
      textPrimary: '#F5F3FF',
      outline: '#090710'
    },
    light: {
      canvas: '#F5F2FF',
      surface: '#FFFFFF',
      well: '#E8E2FC',
      accent: '#6D28D9',
      textPrimary: '#1A1230',
      outline: '#1A1230'
    }
  },
  {
    id: 'warm-sand',
    family: 'preset:warm-sand',
    name: 'Desert Sand',
    tagline: 'Tactile clay & terracotta',
    nativeMode: 'light',
    dark: {
      canvas: '#17120E',
      surface: '#231B15',
      well: '#1B1410',
      accent: '#FB923C',
      textPrimary: '#FFF6ED',
      outline: '#0B0806'
    },
    light: {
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
    family: 'preset:matcha-cream',
    name: 'Matcha Studio',
    tagline: 'Botanical sage & green tea',
    nativeMode: 'light',
    dark: {
      canvas: '#0E1510',
      surface: '#162119',
      well: '#111A14',
      accent: '#4ADE80',
      textPrimary: '#F0FDF4',
      outline: '#060A07'
    },
    light: {
      canvas: '#EEF4EE',
      surface: '#FCFDFC',
      well: '#DFEBDF',
      accent: '#15803D',
      textPrimary: '#112216',
      outline: '#112216'
    }
  },
  {
    id: 'lavender-cloud',
    family: 'preset:lavender-cloud',
    name: 'Soft Lavender',
    tagline: 'Orchid mist & deep plum',
    nativeMode: 'light',
    dark: {
      canvas: '#161021',
      surface: '#211832',
      well: '#1A1327',
      accent: '#C084FC',
      textPrimary: '#FAF5FF',
      outline: '#0A0611'
    },
    light: {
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
    family: 'preset:ocean-breeze',
    name: 'Coastal Mist',
    tagline: 'Deep tide & sea glass',
    nativeMode: 'light',
    dark: {
      canvas: '#08161E',
      surface: '#0F232F',
      well: '#0B1A24',
      accent: '#38BDF8',
      textPrimary: '#F0F9FF',
      outline: '#040B10'
    },
    light: {
      canvas: '#EDF6FA',
      surface: '#FFFFFF',
      well: '#DCECF3',
      accent: '#0369A1',
      textPrimary: '#0C1E2C',
      outline: '#0C1E2C'
    }
  },
  {
    id: 'crimson-noir',
    family: 'preset:crimson-noir',
    name: 'Swiss Studio',
    tagline: 'Bauhaus vermilion & ink',
    nativeMode: 'light',
    dark: {
      canvas: '#120D0E',
      surface: '#1D1517',
      well: '#150F11',
      accent: '#FF4D5A',
      textPrimary: '#FFF5F6',
      outline: '#070405'
    },
    light: {
      canvas: '#F7F5F4',
      surface: '#FFFFFF',
      well: '#ECE8E6',
      accent: '#DC2626',
      textPrimary: '#181112',
      outline: '#181112'
    }
  }
];

export const BUILT_IN_THEMES = BUILT_IN_THEME_FAMILIES;
export const CURATED_THEMES = BUILT_IN_THEME_FAMILIES.filter((item) => !item.isSignature);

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

export function deriveOppositePalette(sourcePalette, targetMode = 'light') {
  const src = sourcePalette || OBSIDIAN_PALETTE;
  const accentHsl = hexToHsl(src.accent || '#38BDF8');
  const canvasHsl = hexToHsl(src.canvas || '#0E0F13');
  const baseHue = canvasHsl.s > 8 ? canvasHsl.h : accentHsl.h;

  const preserveOptionals = {
    textMuted: null,
    border: null,
    income: src.income && isValidHex(src.income) ? normalizeHex(src.income) : null,
    expense: src.expense && isValidHex(src.expense) ? normalizeHex(src.expense) : null,
    transfer: src.transfer && isValidHex(src.transfer) ? normalizeHex(src.transfer) : null,
    info: src.info && isValidHex(src.info) ? normalizeHex(src.info) : null
  };

  if (targetMode === 'light') {
    const canvas = hslToHex(baseHue, Math.min(36, Math.max(18, canvasHsl.s || 22)), 95);
    const surface = '#FFFFFF';
    const well = hslToHex(baseHue, Math.min(30, Math.max(14, canvasHsl.s || 18)), 90);
    const textPrimary = hslToHex(baseHue, Math.min(38, Math.max(18, canvasHsl.s || 24)), 11);
    const rawAccent = hslToHex(accentHsl.h, Math.max(68, accentHsl.s), Math.min(46, Math.max(36, accentHsl.l)));
    const accent = ensureAccessibleColor(rawAccent, surface, 4.5, textPrimary, '#FFFFFF');

    return {
      canvas,
      surface,
      well,
      accent,
      textPrimary,
      outline: textPrimary,
      ...preserveOptionals
    };
  }

  const canvas = hslToHex(baseHue, Math.min(28, Math.max(14, canvasHsl.s || 20)), 7);
  const surface = hslToHex(baseHue, Math.min(26, Math.max(12, canvasHsl.s || 18)), 12);
  const well = hslToHex(baseHue, Math.min(26, Math.max(14, canvasHsl.s || 19)), 9);
  const textPrimary = hslToHex(baseHue, 18, 97);
  const outline = hslToHex(baseHue, 30, 3);
  const rawAccent = hslToHex(accentHsl.h, Math.max(76, accentHsl.s), Math.max(60, Math.min(72, accentHsl.l + 18)));
  const accent = ensureAccessibleColor(rawAccent, surface, 4.5, outline, '#FFFFFF');

  return {
    canvas,
    surface,
    well,
    accent,
    textPrimary,
    outline,
    ...preserveOptionals
  };
}

const HARMONY_MODES = ['monochrome', 'analogous', 'triadic', 'split', 'complement', 'duotone'];
const DARK_SURPRISE_STYLES = ['amoled', 'jewel', 'slate', 'duotone', 'velvet'];
const LIGHT_SURPRISE_STYLES = ['tintedPaper', 'pastelCards', 'crispStudio', 'editorialWarm', 'colorblock'];
const LIGHT_ACCENT_MOODS = ['deepJewel', 'brightPop', 'balanced'];
let lastSurpriseSignature = null;

function randomUnit() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      return buf[0] / 4294967296;
    }
  } catch {}
  return Math.random();
}

function randomInt(min, max) {
  const lo = Math.ceil(min);
  const hi = Math.floor(max);
  return Math.floor(randomUnit() * (hi - lo + 1)) + lo;
}

function pickRandom(items) {
  return items[Math.floor(randomUnit() * items.length)];
}

function wrapHue(hue) {
  return ((Math.round(hue) % 360) + 360) % 360;
}

function hueDistance(a, b) {
  const diff = Math.abs(wrapHue(a) - wrapHue(b));
  return diff > 180 ? 360 - diff : diff;
}

function pickHarmonizedHue(baseHue, mode) {
  const dir = randomUnit() < 0.5 ? -1 : 1;
  switch (mode) {
    case 'monochrome':
      return wrapHue(baseHue + randomInt(-14, 14));
    case 'analogous':
      return wrapHue(baseHue + dir * randomInt(25, 55));
    case 'triadic':
      return wrapHue(baseHue + dir * randomInt(108, 134));
    case 'split':
      return wrapHue(baseHue + dir * randomInt(140, 166));
    case 'complement':
      return wrapHue(baseHue + randomInt(168, 195));
    case 'duotone':
    default:
      return wrapHue(baseHue + randomInt(55, 305));
  }
}

function ensureDarkLuminance(hex, maxLum = 0.14) {
  let candidate = normalizeHex(hex);
  if (getRelativeLuminance(candidate) <= maxLum) return candidate;
  const { h, s, l } = hexToHsl(candidate);
  for (let nextL = Math.min(l, 22); nextL >= 0; nextL -= 2) {
    candidate = hslToHex(h, s, nextL);
    if (getRelativeLuminance(candidate) <= maxLum) return candidate;
  }
  return '#0A0B0F';
}

function ensureLightLuminance(hex, minLum = 0.48) {
  let candidate = normalizeHex(hex);
  if (getRelativeLuminance(candidate) >= minLum) return candidate;
  const { h, s, l } = hexToHsl(candidate);
  for (let nextL = Math.max(l, 78); nextL <= 100; nextL += 2) {
    candidate = hslToHex(h, s, nextL);
    if (getRelativeLuminance(candidate) >= minLum) return candidate;
  }
  return '#F8FAFC';
}

function ensureTextContrastOnPair(rawText, surface, canvas, minRatio = 5.2) {
  let text = ensureAccessibleColor(rawText, surface, minRatio, '#111318', '#F7F8FA');
  if (getContrastRatio(text, canvas) < minRatio) {
    text = ensureAccessibleColor(text, canvas, minRatio, '#111318', '#F7F8FA');
  }
  if (getContrastRatio(text, surface) < minRatio || getContrastRatio(text, canvas) < minRatio) {
    const darkTry = '#0E0F13';
    const lightTry = '#F7F8FA';
    const darkMin = Math.min(getContrastRatio(darkTry, surface), getContrastRatio(darkTry, canvas));
    const lightMin = Math.min(getContrastRatio(lightTry, surface), getContrastRatio(lightTry, canvas));
    return lightMin >= darkMin ? lightTry : darkTry;
  }
  return text;
}

function buildRandomDarkPalette(baseHue, accentHue, style) {
  let canvas;
  let surface;
  let well;
  let outline;
  let border = null;

  if (style === 'amoled') {
    const canvasL = randomInt(0, 3);
    canvas = hslToHex(baseHue, randomInt(0, 18), canvasL);
    surface = hslToHex(baseHue, randomInt(10, 34), canvasL + randomInt(7, 10));
    well = hslToHex(accentHue, randomInt(14, 34), canvasL + randomInt(4, 6));
    outline = hslToHex(baseHue, randomInt(0, 20), randomInt(0, 2));
    border = hslToHex(accentHue, randomInt(26, 62), randomInt(20, 29));
  } else if (style === 'jewel') {
    const canvasL = randomInt(6, 11);
    canvas = hslToHex(baseHue, randomInt(42, 76), canvasL);
    surface = hslToHex(baseHue, randomInt(36, 68), canvasL + randomInt(6, 9));
    well = hslToHex(wrapHue(baseHue + randomInt(-22, 22)), randomInt(34, 62), canvasL + randomInt(2, 4));
    outline = hslToHex(baseHue, randomInt(40, 72), randomInt(2, 5));
    if (randomUnit() < 0.65) {
      border = hslToHex(baseHue, randomInt(30, 56), randomInt(22, 30));
    }
  } else if (style === 'slate') {
    const canvasL = randomInt(9, 13);
    canvas = hslToHex(baseHue, randomInt(6, 22), canvasL);
    surface = hslToHex(baseHue, randomInt(10, 28), canvasL + randomInt(6, 9));
    well = hslToHex(baseHue, randomInt(10, 24), canvasL + randomInt(2, 4));
    outline = hslToHex(baseHue, randomInt(12, 28), randomInt(3, 6));
  } else if (style === 'duotone') {
    const canvasL = randomInt(7, 12);
    canvas = hslToHex(baseHue, randomInt(24, 54), canvasL);
    surface = hslToHex(wrapHue(baseHue + randomInt(-20, 20)), randomInt(22, 48), canvasL + randomInt(6, 9));
    well = hslToHex(accentHue, randomInt(26, 54), canvasL + randomInt(3, 6));
    outline = hslToHex(baseHue, randomInt(28, 52), randomInt(2, 5));
    border = hslToHex(accentHue, randomInt(26, 50), randomInt(22, 30));
  } else {
    const canvasL = randomInt(6, 11);
    canvas = hslToHex(baseHue, randomInt(28, 56), canvasL);
    surface = hslToHex(baseHue, randomInt(24, 48), canvasL + randomInt(6, 8));
    well = hslToHex(baseHue, randomInt(28, 52), canvasL + randomInt(2, 4));
    outline = hslToHex(accentHue, randomInt(22, 48), randomInt(3, 7));
  }

  canvas = ensureDarkLuminance(canvas, 0.14);
  surface = ensureDarkLuminance(surface, 0.22);
  well = ensureDarkLuminance(well, 0.18);

  const rawAccent = hslToHex(accentHue, randomInt(60, 96), randomInt(56, 76));
  const accent = ensureAccessibleColor(rawAccent, surface, 4.5, '#111318', '#F7F8FA');
  const rawText = hslToHex(randomUnit() < 0.5 ? baseHue : accentHue, randomInt(10, 52), randomInt(91, 98));
  const textPrimary = ensureTextContrastOnPair(rawText, surface, canvas, 5.2);

  return {
    canvas,
    surface,
    well,
    accent,
    textPrimary,
    outline,
    textMuted: null,
    border,
    income: null,
    expense: null,
    transfer: null,
    info: null
  };
}

function buildRandomLightPalette(lightBaseHue, lightAccentHue, style, accentMood) {
  let canvas;
  let surface;
  let well;
  let border = null;

  if (style === 'tintedPaper') {
    const canvasL = randomInt(85, 91);
    canvas = hslToHex(lightBaseHue, randomInt(26, 56), canvasL);
    surface = hslToHex(lightBaseHue, randomInt(14, 38), Math.min(98, canvasL + randomInt(7, 10)));
    well = hslToHex(lightAccentHue, randomInt(22, 48), Math.max(78, canvasL - randomInt(4, 7)));
  } else if (style === 'pastelCards') {
    const surfaceHue = randomUnit() < 0.55 ? lightBaseHue : lightAccentHue;
    canvas = hslToHex(lightBaseHue, randomInt(12, 30), randomInt(94, 98));
    surface = hslToHex(surfaceHue, randomInt(28, 56), randomInt(85, 90));
    well = hslToHex(lightBaseHue, randomInt(24, 46), randomInt(78, 84));
    border = hslToHex(surfaceHue, randomInt(26, 50), randomInt(70, 79));
  } else if (style === 'crispStudio') {
    canvas = hslToHex(lightBaseHue, randomInt(26, 62), randomInt(86, 93));
    surface = '#FFFFFF';
    well = hslToHex(lightAccentHue, randomInt(26, 56), randomInt(83, 90));
  } else if (style === 'editorialWarm') {
    const canvasL = randomInt(86, 91);
    canvas = hslToHex(lightBaseHue, randomInt(18, 42), canvasL);
    surface = hslToHex(lightBaseHue, randomInt(14, 38), Math.min(97, canvasL + randomInt(6, 9)));
    well = hslToHex(lightBaseHue, randomInt(22, 46), Math.max(79, canvasL - randomInt(4, 7)));
  } else {
    const canvasL = randomInt(83, 89);
    canvas = hslToHex(lightBaseHue, randomInt(34, 66), canvasL);
    surface = hslToHex(wrapHue(lightBaseHue + randomInt(-28, 28)), randomInt(18, 44), Math.min(98, canvasL + randomInt(7, 11)));
    well = hslToHex(lightAccentHue, randomInt(32, 60), Math.max(78, canvasL - randomInt(3, 6)));
    if (randomUnit() < 0.65) {
      border = hslToHex(lightAccentHue, randomInt(24, 52), randomInt(70, 80));
    }
  }

  canvas = ensureLightLuminance(canvas, 0.48);
  surface = ensureLightLuminance(surface, 0.48);
  well = ensureLightLuminance(well, 0.42);

  let accent;
  if (accentMood === 'brightPop') {
    accent = hslToHex(lightAccentHue, randomInt(72, 98), randomInt(54, 72));
  } else if (accentMood === 'deepJewel') {
    const raw = hslToHex(lightAccentHue, randomInt(62, 94), randomInt(32, 46));
    accent = ensureAccessibleColor(raw, surface, 4.5, '#111318', '#FFFFFF');
  } else {
    accent = hslToHex(lightAccentHue, randomInt(58, 92), randomInt(38, 56));
  }

  const rawText = hslToHex(lightBaseHue, randomInt(16, 52), randomInt(8, 17));
  const textPrimary = ensureTextContrastOnPair(rawText, surface, canvas, 5.2);
  const outline =
    randomUnit() < 0.5
      ? textPrimary
      : hslToHex(lightAccentHue, randomInt(35, 76), randomInt(10, 20));

  return {
    canvas,
    surface,
    well,
    accent,
    textPrimary,
    outline,
    textMuted: null,
    border,
    income: null,
    expense: null,
    transfer: null,
    info: null
  };
}

export function generateHarmoniousPalettePair() {
  let chosen = null;

  for (let attempt = 0; attempt < 10; attempt++) {
    const baseHue = randomInt(0, 359);
    const darkHarmony = pickRandom(HARMONY_MODES);
    const accentHue = pickHarmonizedHue(baseHue, darkHarmony);
    const darkStyle = pickRandom(DARK_SURPRISE_STYLES);
    const lightStyle = pickRandom(LIGHT_SURPRISE_STYLES);
    const lightAccentMood = pickRandom(LIGHT_ACCENT_MOODS);

    const lightHueRoll = randomUnit();
    let lightBaseHue = baseHue;
    let lightAccentHue = accentHue;
    if (lightHueRoll < 0.3) {
      lightBaseHue = accentHue;
      lightAccentHue = baseHue;
    } else if (lightHueRoll < 0.55) {
      lightBaseHue = wrapHue(baseHue + randomInt(35, 325));
      lightAccentHue = pickHarmonizedHue(lightBaseHue, pickRandom(HARMONY_MODES));
    }

    const repeatsPrevious =
      lastSurpriseSignature &&
      (hueDistance(baseHue, lastSurpriseSignature.darkHue) < 35 ||
        hueDistance(lightBaseHue, lastSurpriseSignature.lightHue) < 35 ||
        darkStyle === lastSurpriseSignature.darkStyle ||
        lightStyle === lastSurpriseSignature.lightStyle);

    chosen = {
      baseHue,
      accentHue,
      lightBaseHue,
      lightAccentHue,
      darkStyle,
      lightStyle,
      lightAccentMood
    };

    if (!repeatsPrevious) break;
  }

  lastSurpriseSignature = {
    darkHue: chosen.baseHue,
    lightHue: chosen.lightBaseHue,
    darkStyle: chosen.darkStyle,
    lightStyle: chosen.lightStyle
  };

  return {
    dark: buildRandomDarkPalette(chosen.baseHue, chosen.accentHue, chosen.darkStyle),
    light: buildRandomLightPalette(
      chosen.lightBaseHue,
      chosen.lightAccentHue,
      chosen.lightStyle,
      chosen.lightAccentMood
    )
  };
}

export function generateHarmoniousPalette(mode = 'random') {
  const pair = generateHarmoniousPalettePair();
  if (mode === 'light') return pair.light;
  if (mode === 'dark') return pair.dark;
  return randomUnit() > 0.4 ? pair.dark : pair.light;
}

function sanitizeSinglePalette(rawPalette, targetMode) {
  const p = rawPalette && typeof rawPalette === 'object' ? rawPalette : {};
  const fallback = targetMode === 'light' ? PORCELAIN_PALETTE : OBSIDIAN_PALETTE;
  const sanitizeOptional = (val) => (val && isValidHex(val) ? normalizeHex(val) : null);

  return {
    canvas: normalizeHex(p.canvas, fallback.canvas),
    surface: normalizeHex(p.surface, fallback.surface),
    well: normalizeHex(p.well, fallback.well),
    accent: normalizeHex(p.accent, targetMode === 'light' ? '#2563EB' : '#C8FF2E'),
    textPrimary: normalizeHex(p.textPrimary, fallback.textPrimary),
    outline: normalizeHex(p.outline, fallback.outline),
    textMuted: sanitizeOptional(p.textMuted),
    border: sanitizeOptional(p.border),
    income: sanitizeOptional(p.income),
    expense: sanitizeOptional(p.expense),
    transfer: sanitizeOptional(p.transfer),
    info: sanitizeOptional(p.info)
  };
}

export function sanitizeCustomTheme(raw, fallbackIndex = 1) {
  if (!raw || typeof raw !== 'object') return null;

  let dark;
  let light;

  if (raw.dark || raw.light) {
    if (raw.dark && raw.light) {
      dark = sanitizeSinglePalette(raw.dark, 'dark');
      light = sanitizeSinglePalette(raw.light, 'light');
    } else if (raw.dark) {
      dark = sanitizeSinglePalette(raw.dark, 'dark');
      light = deriveOppositePalette(dark, 'light');
    } else {
      light = sanitizeSinglePalette(raw.light, 'light');
      dark = deriveOppositePalette(light, 'dark');
    }
  } else {
    const legacy = raw.palette && typeof raw.palette === 'object' ? raw.palette : raw;
    const legacyCanvas = normalizeHex(legacy.canvas, OBSIDIAN_PALETTE.canvas);
    if (isColorDark(legacyCanvas)) {
      dark = sanitizeSinglePalette(legacy, 'dark');
      light = deriveOppositePalette(dark, 'light');
    } else {
      light = sanitizeSinglePalette(legacy, 'light');
      dark = deriveOppositePalette(light, 'dark');
    }
  }

  return {
    id: String(raw.id || `custom-${Date.now()}-${fallbackIndex}`).replace(/[^a-zA-Z0-9_-]/g, ''),
    name: String(raw.name || `Custom Theme ${fallbackIndex}`).trim().slice(0, 32) || `Custom Theme ${fallbackIndex}`,
    updatedAt: raw.updatedAt || new Date().toISOString(),
    dark,
    light,
    // Keep palette alias pointing to dark for any legacy consumer compatibility.
    palette: dark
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

function compactPaletteForCloud(palette) {
  if (!palette || typeof palette !== 'object') return {};
  const out = {
    canvas: palette.canvas,
    surface: palette.surface,
    well: palette.well,
    accent: palette.accent,
    textPrimary: palette.textPrimary,
    outline: palette.outline
  };
  for (const opt of ['textMuted', 'border', 'income', 'expense', 'transfer', 'info']) {
    if (palette[opt]) out[opt] = palette[opt];
  }
  return out;
}

export function buildCloudThemePayload({
  family = 'default',
  mode = 'dark',
  surfaceStyle = 'tactile',
  customThemes = [],
  updatedAt = new Date().toISOString()
} = {}) {
  return {
    v: 1,
    family: String(family || 'default'),
    mode: mode === 'system' || mode === 'light' || mode === 'dark' ? mode : 'dark',
    surfaceStyle: surfaceStyle === 'flat' ? 'flat' : 'tactile',
    updatedAt,
    customThemes: (Array.isArray(customThemes) ? customThemes : []).slice(0, 12).map((item) => ({
      id: item.id,
      name: item.name,
      updatedAt: item.updatedAt || updatedAt,
      dark: compactPaletteForCloud(item.dark),
      light: compactPaletteForCloud(item.light)
    }))
  };
}

export function mergeCloudThemePayload(localState, remotePayload) {
  const local = localState || {};
  const localCustom = Array.isArray(local.customThemes) ? local.customThemes : [];

  if (!remotePayload || typeof remotePayload !== 'object') {
    return {
      family: local.family || 'default',
      mode: local.mode || 'dark',
      surfaceStyle: local.surfaceStyle === 'flat' ? 'flat' : 'tactile',
      customThemes: localCustom,
      updatedAt: local.updatedAt || '',
      changed: false,
      needsPush: false
    };
  }

  const remoteCustom = Array.isArray(remotePayload.customThemes)
    ? remotePayload.customThemes.map((item, idx) => sanitizeCustomTheme(item, idx + 1)).filter(Boolean)
    : [];

  const byId = new Map();
  for (const item of localCustom) byId.set(item.id, item);
  for (const rItem of remoteCustom) {
    const lItem = byId.get(rItem.id);
    if (!lItem) {
      byId.set(rItem.id, rItem);
    } else {
      const lTime = Date.parse(lItem.updatedAt || '') || 0;
      const rTime = Date.parse(rItem.updatedAt || '') || 0;
      if (rTime > lTime) byId.set(rItem.id, rItem);
    }
  }
  const mergedCustom = Array.from(byId.values())
    .sort((a, b) => (Date.parse(b.updatedAt || '') || 0) - (Date.parse(a.updatedAt || '') || 0))
    .slice(0, 16);

  const localTs = Date.parse(local.updatedAt || '') || 0;
  const remoteTs = Date.parse(remotePayload.updatedAt || '') || 0;
  const preferRemote = remoteTs > localTs;

  const chosenFamily = preferRemote
    ? String(remotePayload.family || 'default')
    : String(local.family || 'default');
  const familyExists =
    chosenFamily === 'default' ||
    chosenFamily.startsWith('preset:') ||
    mergedCustom.some((c) => `custom:${c.id}` === chosenFamily);

  const finalFamily = familyExists ? chosenFamily : 'default';
  const finalMode = preferRemote
    ? remotePayload.mode === 'system' || remotePayload.mode === 'light' || remotePayload.mode === 'dark'
      ? remotePayload.mode
      : local.mode || 'dark'
    : local.mode || 'dark';
  const finalSurface = preferRemote
    ? remotePayload.surfaceStyle === 'flat'
      ? 'flat'
      : 'tactile'
    : local.surfaceStyle === 'flat'
    ? 'flat'
    : 'tactile';
  const finalUpdatedAt = preferRemote ? remotePayload.updatedAt : local.updatedAt || remotePayload.updatedAt || '';

  const customChanged =
    mergedCustom.length !== localCustom.length ||
    mergedCustom.some((item, i) => item.id !== localCustom[i]?.id || item.updatedAt !== localCustom[i]?.updatedAt);

  const changed =
    customChanged ||
    finalFamily !== local.family ||
    finalMode !== local.mode ||
    finalSurface !== local.surfaceStyle;

  return {
    family: finalFamily,
    mode: finalMode,
    surfaceStyle: finalSurface,
    customThemes: mergedCustom,
    updatedAt: finalUpdatedAt,
    changed,
    needsPush: !preferRemote && (localTs > remoteTs || mergedCustom.length > remoteCustom.length)
  };
}

export function loadInitialThemePreferences(customThemes = []) {
  try {
    const rawPref = localStorage.getItem(THEME_KEY);
    const rawMode = localStorage.getItem(THEME_MODE_KEY);

    if (rawMode === 'system' || rawMode === 'dark' || rawMode === 'light') {
      const family =
        !rawPref || rawPref === 'system' || rawPref === 'dark' || rawPref === 'light'
          ? 'default'
          : rawPref;
      return { family, mode: rawMode };
    }

    if (rawPref === 'system' || rawPref === 'dark' || rawPref === 'light') {
      return { family: 'default', mode: rawPref };
    }

    if (rawPref && rawPref.startsWith('preset:')) {
      const preset = BUILT_IN_THEME_FAMILIES.find((item) => item.family === rawPref);
      return {
        family: preset ? preset.family : 'default',
        mode: preset?.nativeMode || 'dark'
      };
    }

    if (rawPref && rawPref.startsWith('custom:')) {
      const customId = rawPref.slice('custom:'.length);
      const custom = customThemes.find((item) => item.id === customId);
      if (custom) {
        return {
          family: rawPref,
          mode: isColorDark(custom.dark.canvas) ? 'dark' : 'light'
        };
      }
    }
  } catch {}

  return { family: 'default', mode: 'dark' };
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
  const expenseText = ensureAccessibleColor(expense, surface, 4.5, '#991B1B', '#FCA5A5');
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

export function findThemeFamily(themeFamily = 'default', customThemes = []) {
  const key = String(themeFamily || 'default');

  if (key === 'default' || key === 'dark' || key === 'light' || key === 'system') {
    return { ...BUILT_IN_THEME_FAMILIES[0], isCustom: false };
  }

  if (key.startsWith('preset:')) {
    const found = BUILT_IN_THEME_FAMILIES.find((item) => item.family === key || item.id === key.slice(7));
    if (found) return { ...found, isCustom: false };
  }

  if (key.startsWith('custom:')) {
    const customId = key.slice('custom:'.length);
    const found = Array.isArray(customThemes) ? customThemes.find((item) => item.id === customId) : null;
    if (found) {
      return {
        id: found.id,
        family: `custom:${found.id}`,
        name: found.name,
        tagline: 'Custom dual-mode theme',
        dark: found.dark,
        light: found.light,
        isCustom: true
      };
    }
  }

  return { ...BUILT_IN_THEME_FAMILIES[0], isCustom: false };
}

export function resolveThemeDefinition(
  themeFamilyOrLegacy = 'default',
  themeModeOrSystemBool = 'dark',
  systemPrefersDarkOrCustom = true,
  maybeCustomThemes = []
) {
  // Support legacy 3-arg call signature: resolveThemeDefinition(pref, systemPrefersDark, customThemes)
  let familyInput = themeFamilyOrLegacy;
  let modeInput = themeModeOrSystemBool;
  let systemPrefersDark = true;
  let customThemes = [];

  if (typeof themeModeOrSystemBool === 'boolean') {
    systemPrefersDark = themeModeOrSystemBool;
    customThemes = Array.isArray(systemPrefersDarkOrCustom) ? systemPrefersDarkOrCustom : [];
    if (familyInput === 'system') {
      familyInput = 'default';
      modeInput = 'system';
    } else if (familyInput === 'dark' || familyInput === 'light') {
      modeInput = familyInput;
      familyInput = 'default';
    } else if (String(familyInput || '').startsWith('preset:')) {
      const found = findThemeFamily(familyInput, customThemes);
      modeInput = found.nativeMode || 'dark';
    } else if (String(familyInput || '').startsWith('custom:')) {
      const found = findThemeFamily(familyInput, customThemes);
      modeInput = isColorDark(found.dark?.canvas) ? 'dark' : 'light';
    } else {
      modeInput = 'dark';
    }
  } else {
    systemPrefersDark = Boolean(systemPrefersDarkOrCustom);
    customThemes = Array.isArray(maybeCustomThemes) ? maybeCustomThemes : [];
  }

  const normalizedMode = modeInput === 'system' || modeInput === 'light' || modeInput === 'dark' ? modeInput : 'dark';
  const effectiveMode = normalizedMode === 'system' ? (systemPrefersDark ? 'dark' : 'light') : normalizedMode;
  const familyDef = findThemeFamily(familyInput, customThemes);
  const rawVariant = effectiveMode === 'light' ? familyDef.light : familyDef.dark;
  const isSignature = familyDef.family === 'default';

  const palette = synthesizeFullPalette(rawVariant, {
    isSignatureDark: isSignature && effectiveMode === 'dark',
    isSignatureLight: isSignature && effectiveMode === 'light'
  });

  const modeLabel = normalizedMode === 'system' ? `Auto (${effectiveMode === 'dark' ? 'Dark' : 'Light'})` : effectiveMode === 'dark' ? 'Dark' : 'Light';

  return {
    id: familyDef.id,
    family: familyDef.family,
    pref: familyDef.family,
    mode: normalizedMode,
    resolvedMode: effectiveMode,
    name: familyDef.name,
    shortName: familyDef.name,
    displayName: `${familyDef.name} · ${modeLabel}`,
    isCustom: Boolean(familyDef.isCustom),
    palette,
    darkPalette: synthesizeFullPalette(familyDef.dark, { isSignatureDark: isSignature }),
    lightPalette: synthesizeFullPalette(familyDef.light, { isSignatureLight: isSignature })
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

  const darkHighlightAlpha = p.activeInk === '#FFFFFF' ? 0.16 : 0.4;

  const pillActiveShadow = isDark
    ? `inset 0 1.5px 0 rgba(255, 255, 255, ${darkHighlightAlpha}), 0 3px 0 ${p.outline}`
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
    ? `inset 0 1.5px 0 rgba(255, 255, 255, ${darkHighlightAlpha}), 0 4px 0 ${p.outline}`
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
    ? `inset 0 1.5px 0 rgba(255, 255, 255, ${darkHighlightAlpha}), 0 2px 0 ${p.outline}`
    : `inset 0 1.5px 0 rgba(255, 255, 255, 0.22), 0 2px 0 rgba(${outlineRgb}, 0.3)`;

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
    '--v-input-shadow': isDark ? 'inset 0 2px 0 rgba(0, 0, 0, 0.4)' : 'none',
    '--v-seg-shadow': isDark
      ? 'inset 0 2px 0 rgba(0, 0, 0, 0.45)'
      : `inset 0 1px 2px rgba(${outlineRgb}, 0.08)`,
    '--v-auth-frame-shadow': isDark
      ? `0 14px 48px rgba(0, 0, 0, 0.55), 0 6px 0 ${p.outline}`
      : `0 14px 44px rgba(${outlineRgb}, 0.12), 0 6px 0 ${p.outline}`,
    '--v-list-hover': isDark ? p.elevated : mixHex(p.surface, p.well, 0.45),
    '--v-numpad-special-text': isDark
      ? ensureAccessibleColor(p.textAccent, p.elevated, 4.5, p.outline, p.textPrimary)
      : p.textPrimary,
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

  // Sync <meta name="theme-color"> in place so Safari updates chrome without removing/re-inserting meta nodes.
  const themeColorMetas = Array.from(document.querySelectorAll('meta[name="theme-color"]'));
  const meta = themeColorMetas[0] || document.createElement('meta');
  if (!meta.parentNode) {
    meta.id = 'theme-color-meta';
    meta.name = 'theme-color';
    document.head.appendChild(meta);
  }
  meta.setAttribute('content', p.canvas);
  themeColorMetas.slice(1).forEach((extra) => extra.remove());

  const statusBarMeta = document.getElementById('apple-status-bar-meta');
  if (statusBarMeta) {
    statusBarMeta.setAttribute('content', 'black-translucent');
  }

  try {
    if (themeDef.family && themeDef.family !== 'preview') {
      const darkPalette = themeDef.darkPalette || p;
      const lightPalette = themeDef.lightPalette || p;
      localStorage.setItem(
        THEME_PAINT_CACHE_KEY,
        JSON.stringify({
          family: themeDef.family,
          mode: themeDef.mode || (isDark ? 'dark' : 'light'),
          dark: {
            isDark: Boolean(darkPalette.isDark),
            canvasHex: darkPalette.canvas,
            vars: buildCssVarsForPalette(darkPalette)
          },
          light: {
            isDark: Boolean(lightPalette.isDark),
            canvasHex: lightPalette.canvas,
            vars: buildCssVarsForPalette(lightPalette)
          }
        })
      );
    }
  } catch {}
}

export function getThemeTokens(themeInput) {
  let resolved;
  if (typeof themeInput === 'boolean') {
    resolved = resolveThemeDefinition('default', themeInput ? 'dark' : 'light', themeInput, []);
  } else if (themeInput && typeof themeInput === 'object' && themeInput.palette) {
    resolved = {
      ...themeInput,
      palette: themeInput.palette.textSecondary ? themeInput.palette : synthesizeFullPalette(themeInput.palette)
    };
  } else if (typeof themeInput === 'string') {
    resolved = resolveThemeDefinition(themeInput, true, []);
  } else {
    resolved = resolveThemeDefinition('default', 'dark', true, []);
  }

  const p = resolved.palette;
  const isDark = Boolean(p.isDark);

  return {
    id: resolved.id,
    family: resolved.family || 'default',
    pref: resolved.pref || resolved.family || 'default',
    mode: resolved.mode || (isDark ? 'dark' : 'light'),
    resolvedMode: resolved.resolvedMode || (isDark ? 'dark' : 'light'),
    name: resolved.name,
    shortName: resolved.shortName,
    displayName: resolved.displayName || resolved.name,
    isCustom: Boolean(resolved.isCustom),
    isDark,
    palette: p,
    darkPalette: resolved.darkPalette || p,
    lightPalette: resolved.lightPalette || p,
    bg: 'v-bg',
    appFrame: 'v-app-frame',
    surfaceHalo: 'v-surface-halo',
    dockScrim: 'v-dock-scrim',
    sheetBg: 'v-sheet-bg',
    sheetHandle: 'v-sheet-handle',
    heroCard: 'v-hero-card',
    heroCardExpense: 'v-hero-card-expense',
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