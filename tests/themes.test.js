import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILT_IN_THEMES,
  CURATED_THEMES,
  CUSTOM_THEMES_KEY,
  buildCssVarsForPalette,
  createStarterPalette,
  ensureAccessibleColor,
  generateHarmoniousPalette,
  getContrastInkColor,
  getContrastRatio,
  getThemeTokens,
  isColorDark,
  loadCustomThemes,
  normalizeHex,
  resolveThemeDefinition,
  sanitizeCustomTheme,
  saveCustomThemes,
  synthesizeFullPalette
} from '../src/themes.js';

function withMockLocalStorage(fn) {
  const prev = globalThis.localStorage;
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };
  return Promise.resolve()
    .then(() => fn(store))
    .finally(() => {
      globalThis.localStorage = prev;
    });
}

test('all built-in and curated themes meet WCAG AA contrast across core surfaces', () => {
  assert.ok(CURATED_THEMES.length >= 10, 'Expected at least 10 curated preset themes');

  for (const preset of BUILT_IN_THEMES) {
    const p = synthesizeFullPalette(preset.palette, {
      isSignatureDark: preset.id === 'dark',
      isSignatureLight: preset.id === 'light'
    });

    assert.ok(
      getContrastRatio(p.textPrimary, p.surface) >= 4.5,
      `${preset.name}: textPrimary on surface failed AA`
    );
    assert.ok(
      getContrastRatio(p.textPrimary, p.canvas) >= 4.5,
      `${preset.name}: textPrimary on canvas failed AA`
    );
    assert.ok(
      getContrastRatio(p.textAccent, p.surface) >= 4.5,
      `${preset.name}: textAccent on surface failed AA`
    );
    assert.ok(
      getContrastRatio(p.activeInk, p.activeSurface) >= 4.5,
      `${preset.name}: activeInk on activeSurface failed AA`
    );
  }
});

test('synthesizeFullPalette rescues low-contrast custom text and accent colors automatically', () => {
  // Light card with white text + neon yellow accent -> must produce readable textPrimary and textAccent
  const lightResult = synthesizeFullPalette({
    canvas: '#FFFFFF',
    surface: '#FFFFFF',
    well: '#F1F5F9',
    accent: '#C8FF2E',
    textPrimary: '#FFFFFF',
    outline: '#111318'
  });

  assert.equal(lightResult.isDark, false);
  assert.ok(getContrastRatio(lightResult.textPrimary, lightResult.surface) >= 4.5);
  assert.ok(getContrastRatio(lightResult.textAccent, lightResult.surface) >= 4.5);
  assert.ok(getContrastRatio(lightResult.activeInk, lightResult.activeSurface) >= 4.5);

  // Dark card with black text + deep navy accent -> must produce readable light textPrimary and textAccent
  const darkResult = synthesizeFullPalette({
    canvas: '#0A0B10',
    surface: '#141722',
    well: '#0E1018',
    accent: '#1E3A8A',
    textPrimary: '#000000',
    outline: '#050608'
  });

  assert.equal(darkResult.isDark, true);
  assert.ok(getContrastRatio(darkResult.textPrimary, darkResult.surface) >= 4.5);
  assert.ok(getContrastRatio(darkResult.textAccent, darkResult.surface) >= 4.5);
  assert.ok(getContrastRatio(darkResult.activeInk, darkResult.activeSurface) >= 4.5);
});

test('resolveThemeDefinition resolves system, dark, light, presets, custom themes, and safe fallbacks', () => {
  const customList = [
    sanitizeCustomTheme({
      id: 'custom-mint',
      name: 'Mint Pulse',
      palette: createStarterPalette('dark')
    })
  ];

  const autoDark = resolveThemeDefinition('system', true, customList);
  assert.equal(autoDark.id, 'dark');
  assert.equal(autoDark.palette.isDark, true);

  const autoLight = resolveThemeDefinition('system', false, customList);
  assert.equal(autoLight.id, 'light');
  assert.equal(autoLight.palette.isDark, false);

  const preset = resolveThemeDefinition('preset:warm-sand', true, customList);
  assert.equal(preset.id, 'warm-sand');
  assert.equal(preset.palette.isDark, false);

  const custom = resolveThemeDefinition('custom:custom-mint', true, customList);
  assert.equal(custom.id, 'custom-mint');
  assert.equal(custom.name, 'Mint Pulse');
  assert.equal(custom.isCustom, true);

  const missing = resolveThemeDefinition('custom:does-not-exist', true, customList);
  assert.equal(missing.id, 'dark');
});

test('custom theme persistence sanitizes hex codes and round-trips cleanly', async () => {
  await withMockLocalStorage((store) => {
    const saved = saveCustomThemes([
      {
        id: 'custom-1',
        name: '  Ocean Pop  ',
        palette: {
          canvas: '081418',
          surface: '#0f2229',
          well: '#0b1a20',
          accent: '#2dd4bf',
          textPrimary: '#f0fdfa',
          outline: '#040b0e'
        }
      },
      null
    ]);

    assert.equal(saved.length, 1);
    assert.equal(saved[0].name, 'Ocean Pop');
    assert.equal(saved[0].palette.canvas, '#081418');
    assert.equal(saved[0].palette.accent, '#2DD4BF');
    assert.ok(store.has(CUSTOM_THEMES_KEY));

    const loaded = loadCustomThemes();
    assert.equal(loaded.length, 1);
    assert.equal(loaded[0].id, 'custom-1');
    assert.equal(loaded[0].palette.surface, '#0F2229');
  });
});

test('getThemeTokens and buildCssVarsForPalette expose full semantic CSS vars and token classes', () => {
  const darkTokens = getThemeTokens(true);
  const lightTokens = getThemeTokens(false);
  const presetTokens = getThemeTokens(resolveThemeDefinition('preset:midnight-indigo', true, []));

  assert.equal(darkTokens.isDark, true);
  assert.equal(lightTokens.isDark, false);
  assert.equal(presetTokens.id, 'midnight-indigo');
  assert.equal(presetTokens.accentHex, '#60A5FA');

  for (const tokens of [darkTokens, lightTokens, presetTokens]) {
    for (const key of [
      'bg',
      'card',
      'heroCard',
      'pillIdle',
      'pillActive',
      'primaryBtnExpense',
      'spinnerBorder',
      'dockBar',
      'dockLens',
      'accentRgb',
      'lensBgHex'
    ]) {
      assert.ok(tokens[key], `Missing token property ${key}`);
    }
  }

  const vars = buildCssVarsForPalette(presetTokens.palette);
  assert.equal(vars['--v-canvas'], '#0B1020');
  assert.equal(vars['--v-accent'], '#60A5FA');
  assert.equal(vars['--v-accent-rgb'], '96, 165, 250');
});

test('hex helpers, contrast ink, and harmonious generator behave reliably', () => {
  assert.equal(normalizeHex('abc'), '#AABBCC');
  assert.equal(normalizeHex('invalid', '#123'), '#112233');
  assert.equal(isColorDark('#0E0F13'), true);
  assert.equal(isColorDark('#F3F5F8'), false);
  assert.equal(getContrastInkColor('#FFFFFF', false), '#111318');
  assert.equal(getContrastInkColor('#0E0F13', true), '#F7F8FA');
  assert.ok(getContrastRatio(ensureAccessibleColor('#C8FF2E', '#FFFFFF', 4.5), '#FFFFFF') >= 4.5);

  for (const mode of ['dark', 'light']) {
    const generated = generateHarmoniousPalette(mode);
    const synth = synthesizeFullPalette(generated);
    assert.equal(synth.isDark, mode === 'dark');
    assert.ok(getContrastRatio(synth.textPrimary, synth.surface) >= 4.5);
    assert.ok(getContrastRatio(synth.activeInk, synth.activeSurface) >= 4.5);
  }
});
