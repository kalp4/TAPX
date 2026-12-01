import React, { useEffect, useMemo, useState } from 'react';
import {
  BUILT_IN_THEMES,
  createStarterPalette,
  ensureAccessibleColor,
  generateHarmoniousPalette,
  getContrastRatio,
  isColorDark,
  isValidHex,
  normalizeHex,
  pickBestContrastInk,
  sanitizeCustomTheme,
  synthesizeFullPalette
} from '../themes';
import { playCopy, playError, playQuickChip, playSuccess } from '../sounds';
import { SegmentedControl, SelectionChip } from './Controls';

const STUDIO_VIEWS = [
  { id: 'gallery', label: '🎨 Themes' },
  { id: 'builder', label: '✨ Custom' }
];

const GALLERY_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'dark', label: 'Dark' },
  { id: 'light', label: 'Light' },
  { id: 'custom', label: 'Custom' }
];

const PRIMARY_COLOR_FIELDS = [
  { key: 'canvas', label: 'Background', hint: 'Main app canvas' },
  { key: 'surface', label: 'Card Surface', hint: 'Cards, sheets & keys' },
  { key: 'well', label: 'Well & Input', hint: 'Recessed pills & fields' },
  { key: 'accent', label: 'Primary Accent', hint: 'Buttons, lens & highlights' },
  { key: 'textPrimary', label: 'Primary Text', hint: 'Headings & numerals' },
  { key: 'outline', label: 'Border & Ink', hint: 'Outlines & drop shadows' }
];

const ADVANCED_COLOR_FIELDS = [
  { key: 'income', label: 'Income Color', hint: 'Deposits & savings' },
  { key: 'expense', label: 'Expense Color', hint: 'Spend & alerts' },
  { key: 'transfer', label: 'Transfer Color', hint: 'Transfers & splits' },
  { key: 'info', label: 'Info Color', hint: 'Highlights & payback' },
  { key: 'textMuted', label: 'Muted Text', hint: 'Captions & metadata' },
  { key: 'border', label: 'Card Border', hint: 'Subtle dividers' }
];

function ThemeMiniPreview({ palette, isSignatureLight = false, isSignatureDark = false, compact = false }) {
  const resolved = useMemo(
    () => synthesizeFullPalette(palette, { isSignatureLight, isSignatureDark }),
    [palette, isSignatureLight, isSignatureDark]
  );

  return (
    <div
      className={`rounded-2xl p-2.5 space-y-2 border-2 transition-transform ${compact ? '' : 'p-3.5 space-y-2.5'}`}
      style={{
        backgroundColor: resolved.canvas,
        borderColor: resolved.outline,
        color: resolved.textPrimary
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className="w-2.5 h-2.5 rounded-full border shrink-0"
            style={{ backgroundColor: resolved.accent, borderColor: resolved.outline }}
          />
          <span className="text-[11px] font-display font-bold truncate" style={{ color: resolved.textPrimary }}>
            ₹24,850
          </span>
        </div>
        <span
          className="px-1.5 py-0.5 rounded-full text-[9px] font-display font-bold border"
          style={{
            backgroundColor: resolved.income,
            color: pickBestContrastInk(resolved.income, resolved.outline, '#FFFFFF'),
            borderColor: resolved.outline
          }}
        >
          +12%
        </span>
      </div>

      <div
        className={`rounded-xl border-2 space-y-2 ${compact ? 'p-2' : 'p-2.5'}`}
        style={{
          backgroundColor: resolved.surface,
          borderColor: isSignatureLight ? resolved.outline : resolved.borderStrong,
          boxShadow: `0 3px 0 ${resolved.outline}`
        }}
      >
        <div className="flex items-center justify-between gap-1.5">
          <span
            className="px-2 py-0.5 rounded-full text-[9.5px] font-display font-bold"
            style={{ backgroundColor: resolved.well, color: resolved.textSecondary }}
          >
            Food 🍔
          </span>
          <span className="text-xs font-display font-bold tabular-nums" style={{ color: resolved.textAccent }}>
            -₹420
          </span>
        </div>

        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1">
            <span
              className="w-4 h-4 rounded-md text-[9px] font-display font-bold flex items-center justify-center border"
              style={{
                backgroundColor: resolved.elevated,
                borderColor: resolved.outline,
                color: resolved.textPrimary
              }}
            >
              7
            </span>
            <span
              className="w-4 h-4 rounded-md text-[9px] font-display font-bold flex items-center justify-center border"
              style={{
                backgroundColor: resolved.elevated,
                borderColor: resolved.outline,
                color: resolved.expenseText
              }}
            >
              −
            </span>
          </div>
          <span
            className="px-2.5 py-0.5 rounded-full text-[9.5px] font-display font-extrabold border"
            style={{
              backgroundColor: resolved.activeSurface,
              color: resolved.activeInk,
              borderColor: resolved.outline
            }}
          >
            Save
          </span>
        </div>
      </div>

      {!compact && (
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-1">
            {[resolved.income, resolved.expense, resolved.transfer, resolved.info].map((hex, i) => (
              <span
                key={i}
                className="w-3 h-3 rounded-full border"
                style={{ backgroundColor: hex, borderColor: resolved.outline }}
              />
            ))}
          </div>
          <div
            className="px-2.5 py-1 rounded-full border flex items-center gap-1.5"
            style={{
              backgroundColor: resolved.dockBg,
              borderColor: resolved.outline
            }}
          >
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: resolved.activeSurface }} />
            <span className="w-2 h-2 rounded-full opacity-45" style={{ backgroundColor: resolved.textSecondary }} />
            <span className="w-2 h-2 rounded-full opacity-45" style={{ backgroundColor: resolved.textSecondary }} />
          </div>
        </div>
      )}
    </div>
  );
}

function ColorSlotInput({ theme, label, hint, value, autoValue, isOptional = false, onChange, onReset }) {
  const effectiveHex = value || autoValue;
  const [textValue, setTextValue] = useState(effectiveHex);

  useEffect(() => {
    setTextValue(effectiveHex);
  }, [effectiveHex]);

  const handleHexTextChange = (raw) => {
    setTextValue(raw);
    if (isValidHex(raw)) {
      onChange(normalizeHex(raw));
    }
  };

  const handleHexBlur = () => {
    if (isValidHex(textValue)) {
      const normalized = normalizeHex(textValue);
      setTextValue(normalized);
      onChange(normalized);
    } else {
      setTextValue(effectiveHex);
    }
  };

  return (
    <div className={`p-2.5 rounded-2xl flex items-center justify-between gap-2.5 ${theme.cardSubtle}`}>
      <div className="flex items-center gap-2.5 min-w-0">
        <label
          title={`Pick ${label}`}
          className={`relative w-9 h-9 rounded-full border-2 shrink-0 cursor-pointer tactile-press flex items-center justify-center ${theme.badgeBorder}`}
          style={{ backgroundColor: effectiveHex }}
        >
          <input
            type="color"
            aria-label={`${label} color picker`}
            value={effectiveHex}
            onChange={(e) => onChange(normalizeHex(e.target.value))}
            className="sr-only"
          />
        </label>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <p className={`text-xs font-display font-bold truncate ${theme.textPrimary}`}>{label}</p>
            {isOptional && !value && (
              <span className={`text-[9.5px] px-1.5 py-0.2 rounded-full font-display font-bold ${theme.well} ${theme.textMuted}`}>
                Auto
              </span>
            )}
          </div>
          <p className={`text-[10.5px] font-medium truncate ${theme.textMuted}`}>{hint}</p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {isOptional && value && onReset && (
          <button
            type="button"
            onClick={onReset}
            title={`Reset ${label} to auto`}
            className={`px-2 py-1 rounded-full text-[10px] font-display font-bold tactile-press ${theme.pillIdle}`}
          >
            Auto
          </button>
        )}
        <input
          type="text"
          aria-label={`${label} hex code`}
          value={textValue}
          onChange={(e) => handleHexTextChange(e.target.value)}
          onBlur={handleHexBlur}
          maxLength={7}
          className={`w-[84px] rounded-xl px-2 py-1.5 text-[16px] md:text-[11px] font-mono font-bold uppercase text-center focus:outline-none ${theme.input}`}
        />
      </div>
    </div>
  );
}

export function ThemesTab({
  theme,
  tabTransitionClass,
  themePref,
  systemPrefersDark,
  customThemes,
  onSelectThemePref,
  onSaveCustomTheme,
  onDeleteCustomTheme,
  pendingDeleteId,
  onPreviewPalette,
  onBackToSettings,
  showToast,
  copyToClipboard
}) {
  const [studioView, setStudioView] = useState('gallery');
  const [galleryFilter, setGalleryFilter] = useState('all');

  const createInitialDraft = () => {
    if (themePref.startsWith('custom:')) {
      const activeCustom = customThemes.find((t) => `custom:${t.id}` === themePref);
      if (activeCustom) {
        return {
          editingId: activeCustom.id,
          name: activeCustom.name,
          palette: { ...activeCustom.palette }
        };
      }
    }
    return {
      editingId: null,
      name: `Custom ${customThemes.length + 1}`,
      palette: {
        canvas: theme.palette?.canvas || createStarterPalette(theme.isDark ? 'dark' : 'light').canvas,
        surface: theme.palette?.surface || createStarterPalette(theme.isDark ? 'dark' : 'light').surface,
        well: theme.palette?.well || createStarterPalette(theme.isDark ? 'dark' : 'light').well,
        accent: theme.palette?.accent || createStarterPalette(theme.isDark ? 'dark' : 'light').accent,
        textPrimary: theme.palette?.textPrimary || createStarterPalette(theme.isDark ? 'dark' : 'light').textPrimary,
        outline: theme.palette?.outline || createStarterPalette(theme.isDark ? 'dark' : 'light').outline,
        textMuted: null,
        border: null,
        income: null,
        expense: null,
        transfer: null,
        info: null
      }
    };
  };

  const [draft, setDraft] = useState(createInitialDraft);
  const [livePreview, setLivePreview] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showImportBox, setShowImportBox] = useState(false);
  const [importText, setImportText] = useState('');

  useEffect(() => {
    if (studioView === 'builder' && livePreview) {
      onPreviewPalette(draft.palette);
    } else {
      onPreviewPalette(null);
    }
  }, [studioView, livePreview, draft.palette, onPreviewPalette]);

  useEffect(() => () => onPreviewPalette(null), [onPreviewPalette]);

  const draftSynthesized = useMemo(() => synthesizeFullPalette(draft.palette), [draft.palette]);

  const contrastMetrics = useMemo(() => {
    const cardRatio = getContrastRatio(draft.palette.textPrimary, draft.palette.surface);
    const canvasRatio = getContrastRatio(draft.palette.textPrimary, draft.palette.canvas);
    const buttonRatio = getContrastRatio(draftSynthesized.activeInk, draftSynthesized.activeSurface);
    return {
      cardRatio,
      canvasRatio,
      buttonRatio,
      minTextRatio: Math.min(cardRatio, canvasRatio),
      needsFix: cardRatio < 4.5 || canvasRatio < 4.5
    };
  }, [draft.palette, draftSynthesized]);

  const openBuilderWith = ({ editingId = null, name, palette }) => {
    playQuickChip();
    setDraft({
      editingId,
      name,
      palette: {
        canvas: palette.canvas,
        surface: palette.surface,
        well: palette.well,
        accent: palette.accent,
        textPrimary: palette.textPrimary,
        outline: palette.outline,
        textMuted: palette.textMuted || null,
        border: palette.border || null,
        income: palette.income || null,
        expense: palette.expense || null,
        transfer: palette.transfer || null,
        info: palette.info || null
      }
    });
    setLivePreview(true);
    setShowImportBox(false);
    setStudioView('builder');
  };

  const handleStudioViewChange = (nextView) => {
    if (nextView === 'builder' && studioView !== 'builder') {
      setDraft(createInitialDraft());
      setShowImportBox(false);
    }
    setStudioView(nextView);
  };

  const updatePaletteField = (key, value) => {
    setDraft((prev) => ({
      ...prev,
      palette: {
        ...prev.palette,
        [key]: value
      }
    }));
  };

  const handleAutoFixContrast = () => {
    playQuickChip();
    const fixedOnSurface = ensureAccessibleColor(
      draft.palette.textPrimary,
      draft.palette.surface,
      4.8,
      '#111318',
      '#F7F8FA'
    );
    const fixedText =
      getContrastRatio(fixedOnSurface, draft.palette.canvas) >= 4.8
        ? fixedOnSurface
        : ensureAccessibleColor(fixedOnSurface, draft.palette.canvas, 4.8, '#111318', '#F7F8FA');

    updatePaletteField('textPrimary', fixedText);
    showToast('Adjusted text contrast for readability');
  };

  const handleSaveDraft = (asNew = false) => {
    const cleanName = draft.name.trim() || `Custom ${customThemes.length + 1}`;
    const targetId = asNew ? null : draft.editingId;
    const saved = onSaveCustomTheme({
      id: targetId,
      name: cleanName,
      palette: draft.palette
    });
    onPreviewPalette(null);
    playSuccess('save');
    showToast(`Applied "${saved.name}"`);
    setDraft({
      editingId: saved.id,
      name: saved.name,
      palette: { ...saved.palette }
    });
    setStudioView('gallery');
  };

  const handleExportJson = () => {
    const payload = JSON.stringify({ name: draft.name.trim() || 'Velo Custom Theme', palette: draft.palette }, null, 2);
    copyToClipboard(payload, 'themeJson');
  };

  const handleImportJson = () => {
    try {
      const parsed = JSON.parse(importText);
      const sanitized = sanitizeCustomTheme(parsed, customThemes.length + 1);
      if (!sanitized) throw new Error('Invalid theme object');
      playSuccess('save');
      setDraft((prev) => ({
        ...prev,
        name: sanitized.name,
        palette: sanitized.palette
      }));
      setShowImportBox(false);
      setImportText('');
      showToast(`Loaded "${sanitized.name}" into editor`);
    } catch {
      playError();
      showToast('Invalid theme JSON. Check format and retry.');
    }
  };

  const filteredBuiltInThemes = useMemo(() => {
    if (galleryFilter === 'custom') return [];
    if (galleryFilter === 'dark') return BUILT_IN_THEMES.filter((item) => item.category === 'dark');
    if (galleryFilter === 'light') return BUILT_IN_THEMES.filter((item) => item.category === 'light');
    return BUILT_IN_THEMES;
  }, [galleryFilter]);

  const showCustomSection = galleryFilter === 'all' || galleryFilter === 'custom';

  return (
    <div className={`flex-1 min-h-0 flex flex-col gap-2.5 overflow-hidden ${tabTransitionClass}`}>
      {/* Top Studio Bar */}
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between shrink-0">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                onPreviewPalette(null);
                onBackToSettings();
              }}
              aria-label="Back to Settings"
              className={`px-3 py-1.5 rounded-full text-xs font-display font-bold flex items-center gap-1.5 shrink-0 tactile-press ${theme.pillIdle}`}
            >
              <span aria-hidden="true">←</span>
              <span>Settings</span>
            </button>
            <div className="min-w-0 lg:hidden">
              <h2 className={`text-sm font-display font-bold truncate ${theme.textPrimary}`}>Theme Studio</h2>
            </div>
          </div>

          <div
            className={`px-2.5 py-1 rounded-full flex items-center gap-1.5 text-[11px] font-display font-bold min-w-0 max-w-[180px] sm:max-w-[240px] ${theme.well}`}
          >
            <span className="flex items-center -space-x-1 shrink-0" aria-hidden="true">
              <span
                className={`w-2.5 h-2.5 rounded-full border ${theme.badgeBorder}`}
                style={{ backgroundColor: theme.canvasHex }}
              />
              <span
                className={`w-2.5 h-2.5 rounded-full border ${theme.badgeBorder}`}
                style={{ backgroundColor: theme.surfaceHex }}
              />
              <span
                className={`w-2.5 h-2.5 rounded-full border ${theme.badgeBorder}`}
                style={{ backgroundColor: theme.accentHex }}
              />
            </span>
            <span className={`truncate ${theme.textPrimary}`}>{theme.name}</span>
          </div>
        </div>

        <div className="md:w-[260px] shrink-0">
          <SegmentedControl
            theme={theme}
            ariaLabel="Theme Studio view"
            options={STUDIO_VIEWS}
            value={studioView}
            onChange={handleStudioViewChange}
          />
        </div>
      </div>

      {/* GALLERY VIEW */}
      {studioView === 'gallery' && (
        <div
          key="themes-gallery"
          className="flex-1 min-h-0 custom-scroll space-y-3.5 pb-[calc(94px+max(10px,env(safe-area-inset-bottom)))] lg:pb-6 animate-tab"
        >
          {/* Quick Filter & System Auto Bar */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              {GALLERY_FILTERS.map((filter) => (
                <SelectionChip
                  key={filter.id}
                  theme={theme}
                  active={galleryFilter === filter.id}
                  onClick={() => {
                    playQuickChip();
                    setGalleryFilter(filter.id);
                  }}
                >
                  {filter.label}
                  {filter.id === 'custom' && customThemes.length > 0 ? ` (${customThemes.length})` : ''}
                </SelectionChip>
              ))}
            </div>

            <button
              type="button"
              aria-pressed={themePref === 'system'}
              onClick={() => {
                playQuickChip();
                onSelectThemePref('system');
              }}
              className={`px-3 py-1.5 rounded-full text-[11px] font-display font-bold flex items-center gap-1.5 shrink-0 tactile-press ${
                themePref === 'system' ? theme.pillActive : theme.pillIdle
              }`}
            >
              <span aria-hidden="true">◐</span>
              <span>Auto ({systemPrefersDark ? 'Dark' : 'Light'})</span>
            </button>
          </div>

          {/* Custom Themes Section */}
          {showCustomSection && (
            <div className="space-y-2">
              <div className="flex items-center justify-between px-0.5">
                <h3 className={`text-xs font-display font-bold uppercase tracking-wider ${theme.textSecondary}`}>
                  Your Custom Themes ({customThemes.length})
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    openBuilderWith({
                      editingId: null,
                      name: `Custom ${customThemes.length + 1}`,
                      palette: createStarterPalette(theme.isDark ? 'dark' : 'light')
                    })
                  }
                  className={`text-[11px] font-display font-bold tactile-press ${theme.textAccent}`}
                >
                  + New Theme
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                <button
                  type="button"
                  onClick={() =>
                    openBuilderWith({
                      editingId: null,
                      name: `Custom ${customThemes.length + 1}`,
                      palette: createStarterPalette(theme.isDark ? 'dark' : 'light')
                    })
                  }
                  className={`p-4 rounded-3xl border-2 border-dashed flex flex-col items-center justify-center text-center gap-2 min-h-[164px] cursor-pointer tactile-press ${theme.dashBorder} ${theme.textSecondary}`}
                >
                  <span
                    className={`w-10 h-10 rounded-2xl flex items-center justify-center text-lg font-display font-bold ${theme.accentBadge} ${theme.iconBadge}`}
                  >
                    +
                  </span>
                  <div>
                    <p className={`text-xs font-display font-bold ${theme.textPrimary}`}>Create Custom Theme</p>
                    <p className={`text-[11px] font-medium mt-0.5 ${theme.textMuted}`}>
                      Pick colors, live-preview &amp; save
                    </p>
                  </div>
                </button>

                {customThemes.map((item) => {
                  const prefId = `custom:${item.id}`;
                  const isActive = themePref === prefId;
                  const modeLabel = isColorDark(item.palette.canvas) ? 'Dark' : 'Light';

                  return (
                    <div
                      key={item.id}
                      className={`p-3 rounded-3xl flex flex-col justify-between gap-2.5 transition-all ${
                        isActive ? `${theme.cardElevated} ${theme.cardSelectedBorder}` : theme.card
                      }`}
                    >
                      <button
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => {
                          playQuickChip();
                          onSelectThemePref(prefId);
                        }}
                        className="text-left space-y-2.5 cursor-pointer tactile-press"
                      >
                        <ThemeMiniPreview palette={item.palette} compact />
                        <div className="flex items-center justify-between gap-2 px-0.5">
                          <div className="min-w-0">
                            <p className={`text-xs font-display font-bold truncate ${theme.textPrimary}`}>{item.name}</p>
                            <p className={`text-[10.5px] font-medium ${theme.textMuted}`}>Custom · {modeLabel}</p>
                          </div>
                          {isActive && (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-display font-bold border shrink-0 ${theme.accentBadge} ${theme.badgeBorder}`}
                            >
                              Active
                            </span>
                          )}
                        </div>
                      </button>

                      <div className={`pt-2 border-t border-dashed flex items-center justify-between gap-1.5 ${theme.divider}`}>
                        <button
                          type="button"
                          onClick={() =>
                            openBuilderWith({
                              editingId: item.id,
                              name: item.name,
                              palette: item.palette
                            })
                          }
                          className={`flex-1 py-1.5 rounded-full text-[11px] font-display font-bold tactile-press ${theme.pillIdle}`}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openBuilderWith({
                              editingId: null,
                              name: `${item.name} Copy`,
                              palette: item.palette
                            })
                          }
                          className={`px-2.5 py-1.5 rounded-full text-[11px] font-display font-bold tactile-press ${theme.pillIdle}`}
                        >
                          Clone
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${item.name} theme`}
                          onClick={() => onDeleteCustomTheme(item.id)}
                          className={`min-w-[28px] h-7 px-2 rounded-full text-[10.5px] font-display font-bold flex items-center justify-center tactile-press ${
                            pendingDeleteId === item.id ? theme.dangerBtn : `${theme.textMuted} ${theme.expenseHoverText}`
                          }`}
                        >
                          {pendingDeleteId === item.id ? 'Confirm' : '✕'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Curated & Built-in Themes */}
          {filteredBuiltInThemes.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between px-0.5">
                <h3 className={`text-xs font-display font-bold uppercase tracking-wider ${theme.textSecondary}`}>
                  Curated Themes ({filteredBuiltInThemes.length})
                </h3>
                <span className={`text-[11px] font-medium ${theme.textMuted}`}>Tap to apply · Remix to customize</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {filteredBuiltInThemes.map((preset) => {
                  const isActive =
                    themePref === preset.pref ||
                    (themePref === 'system' &&
                      ((systemPrefersDark && preset.id === 'dark') || (!systemPrefersDark && preset.id === 'light')));

                  return (
                    <div
                      key={preset.id}
                      className={`p-3 rounded-3xl flex flex-col justify-between gap-2.5 transition-all ${
                        isActive ? `${theme.cardElevated} ${theme.cardSelectedBorder}` : theme.card
                      }`}
                    >
                      <button
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => {
                          playQuickChip();
                          onSelectThemePref(preset.pref);
                        }}
                        className="text-left space-y-2.5 cursor-pointer tactile-press"
                      >
                        <ThemeMiniPreview
                          palette={preset.palette}
                          isSignatureDark={preset.id === 'dark'}
                          isSignatureLight={preset.id === 'light'}
                          compact
                        />
                        <div className="flex items-center justify-between gap-2 px-0.5">
                          <div className="min-w-0">
                            <p className={`text-xs font-display font-bold truncate ${theme.textPrimary}`}>{preset.name}</p>
                            <p className={`text-[10.5px] font-medium truncate ${theme.textMuted}`}>{preset.tagline}</p>
                          </div>
                          {isActive && (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-display font-bold border shrink-0 ${theme.accentBadge} ${theme.badgeBorder}`}
                            >
                              {themePref === 'system' ? 'Auto' : 'Active'}
                            </span>
                          )}
                        </div>
                      </button>

                      <div className={`pt-2 border-t border-dashed flex items-center justify-between gap-1.5 ${theme.divider}`}>
                        <button
                          type="button"
                          onClick={() => {
                            playQuickChip();
                            onSelectThemePref(preset.pref);
                          }}
                          className={`flex-1 py-1.5 rounded-full text-[11px] font-display font-bold tactile-press ${
                            isActive ? theme.pillActive : theme.pillIdle
                          }`}
                        >
                          {isActive ? 'Selected' : 'Apply'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openBuilderWith({
                              editingId: null,
                              name: `${preset.name} Remix`,
                              palette: preset.palette
                            })
                          }
                          className={`px-3 py-1.5 rounded-full text-[11px] font-display font-bold tactile-press ${theme.pillIdle}`}
                        >
                          Remix
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* CUSTOM STUDIO VIEW */}
      {studioView === 'builder' && (
        <div
          key="themes-builder"
          className="flex-1 min-h-0 custom-scroll pb-[calc(94px+max(10px,env(safe-area-inset-bottom)))] lg:pb-6 animate-tab"
        >
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:gap-5 lg:items-start">
            {/* Left Column: Live Preview & Contrast Health */}
            <div className="space-y-3 lg:col-span-5 lg:sticky lg:top-0">
              <div className={`p-4 rounded-3xl space-y-3 ${theme.card}`}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className={`text-xs font-display font-bold ${theme.textPrimary}`}>Live Theme Preview</h3>
                    <p className={`text-[10.5px] font-medium ${theme.textMuted}`}>
                      {draftSynthesized.isDark ? 'Dark polarity' : 'Light polarity'} · Real-time canvas &amp; components
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-pressed={livePreview}
                    onClick={() => {
                      playQuickChip();
                      setLivePreview((prev) => !prev);
                    }}
                    className={`px-2.5 py-1 rounded-full text-[10.5px] font-display font-bold shrink-0 tactile-press ${
                      livePreview ? theme.pillActive : theme.pillIdle
                    }`}
                  >
                    {livePreview ? 'Live App: On' : 'Live App: Off'}
                  </button>
                </div>

                <ThemeMiniPreview palette={draft.palette} />

                {/* Quick Starters & Randomize */}
                <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      playQuickChip();
                      setDraft((prev) => ({ ...prev, palette: createStarterPalette('dark') }));
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-display font-bold tactile-press ${theme.pillIdle}`}
                  >
                    Dark Base
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playQuickChip();
                      setDraft((prev) => ({ ...prev, palette: createStarterPalette('light') }));
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-display font-bold tactile-press ${theme.pillIdle}`}
                  >
                    Light Base
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playQuickChip();
                      setDraft((prev) => ({ ...prev, palette: generateHarmoniousPalette('random') }));
                    }}
                    className={`px-3 py-1 rounded-full text-[11px] font-display font-bold tactile-press ${theme.pillActive}`}
                  >
                    🎲 Surprise Me
                  </button>
                </div>
              </div>

              {/* WCAG Contrast Check Card */}
              <div className={`p-3.5 rounded-3xl space-y-2 ${theme.card}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-display font-bold ${theme.textPrimary}`}>Readability Check</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-display font-bold border ${theme.badgeBorder} ${
                      contrastMetrics.needsFix ? theme.transferBadge : theme.incomeBadge
                    }`}
                  >
                    {contrastMetrics.minTextRatio >= 7
                      ? `${contrastMetrics.minTextRatio.toFixed(1)}:1 AAA`
                      : contrastMetrics.minTextRatio >= 4.5
                      ? `${contrastMetrics.minTextRatio.toFixed(1)}:1 AA`
                      : `${contrastMetrics.minTextRatio.toFixed(1)}:1 Low`}
                  </span>
                </div>
                <div className={`grid grid-cols-3 gap-1.5 text-[10.5px] font-semibold tabular-nums ${theme.textMuted}`}>
                  <div className={`p-2 rounded-xl text-center ${theme.well}`}>
                    <span className="block text-[9.5px] uppercase">Card Text</span>
                    <strong className={`font-display ${theme.textPrimary}`}>
                      {contrastMetrics.cardRatio.toFixed(1)}:1
                    </strong>
                  </div>
                  <div className={`p-2 rounded-xl text-center ${theme.well}`}>
                    <span className="block text-[9.5px] uppercase">Bg Text</span>
                    <strong className={`font-display ${theme.textPrimary}`}>
                      {contrastMetrics.canvasRatio.toFixed(1)}:1
                    </strong>
                  </div>
                  <div className={`p-2 rounded-xl text-center ${theme.well}`}>
                    <span className="block text-[9.5px] uppercase">Button</span>
                    <strong className={`font-display ${theme.textPrimary}`}>
                      {contrastMetrics.buttonRatio.toFixed(1)}:1
                    </strong>
                  </div>
                </div>
                {contrastMetrics.needsFix && (
                  <button
                    type="button"
                    onClick={handleAutoFixContrast}
                    className={`w-full py-2 rounded-full text-xs font-display font-bold tactile-press ${theme.primaryBtnTransfer}`}
                  >
                    Auto-Fix Text Contrast
                  </button>
                )}
              </div>
            </div>

            {/* Right Column: Name, Color Slots, Advanced, Save */}
            <div className="space-y-3 lg:col-span-7">
              <div className={`p-4 rounded-3xl space-y-3 ${theme.card}`}>
                <div className="space-y-1">
                  <label
                    htmlFor="custom-theme-name"
                    className={`text-[11px] font-display font-bold uppercase tracking-wide ${theme.textMuted}`}
                  >
                    Theme Name
                  </label>
                  <input
                    id="custom-theme-name"
                    type="text"
                    maxLength={32}
                    placeholder="e.g. Cyber Matcha"
                    value={draft.name}
                    onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                    className={`w-full rounded-2xl px-3.5 py-2.5 text-[16px] md:text-xs leading-snug font-display font-bold focus:outline-none ${theme.input}`}
                  />
                </div>

                <div className="space-y-2">
                  <p className={`text-[11px] font-display font-bold uppercase tracking-wide ${theme.textMuted}`}>
                    Core Colors
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {PRIMARY_COLOR_FIELDS.map((field) => (
                      <ColorSlotInput
                        key={field.key}
                        theme={theme}
                        label={field.label}
                        hint={field.hint}
                        value={draft.palette[field.key]}
                        autoValue={draftSynthesized[field.key]}
                        onChange={(hex) => updatePaletteField(field.key, hex)}
                      />
                    ))}
                  </div>
                </div>

                <div className={`pt-2 border-t border-dashed space-y-2.5 ${theme.divider}`}>
                  <button
                    type="button"
                    aria-expanded={showAdvanced}
                    onClick={() => {
                      playQuickChip();
                      setShowAdvanced((prev) => !prev);
                    }}
                    className={`w-full py-2 px-3 rounded-2xl flex items-center justify-between text-xs font-display font-bold tactile-press ${theme.pillIdle}`}
                  >
                    <span>Semantic &amp; Fine-Tune Colors</span>
                    <span>{showAdvanced ? '▲ Hide' : '▼ Customize'}</span>
                  </button>

                  {showAdvanced && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 animate-tab">
                      {ADVANCED_COLOR_FIELDS.map((field) => (
                        <ColorSlotInput
                          key={field.key}
                          theme={theme}
                          label={field.label}
                          hint={field.hint}
                          isOptional
                          value={draft.palette[field.key]}
                          autoValue={draftSynthesized[field.key]}
                          onChange={(hex) => updatePaletteField(field.key, hex)}
                          onReset={() => updatePaletteField(field.key, null)}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Export / Import Utility */}
                <div className={`pt-2 border-t border-dashed space-y-2 ${theme.divider}`}>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className={`text-[11px] font-display font-bold ${theme.textMuted}`}>
                      Share or Import Theme JSON
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleExportJson}
                        className={`px-3 py-1 rounded-full text-[11px] font-display font-bold tactile-press ${theme.pillIdle}`}
                      >
                        Copy JSON
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playQuickChip();
                          setShowImportBox((prev) => !prev);
                        }}
                        className={`px-3 py-1 rounded-full text-[11px] font-display font-bold tactile-press ${theme.pillIdle}`}
                      >
                        {showImportBox ? 'Close Import' : 'Import JSON'}
                      </button>
                    </div>
                  </div>

                  {showImportBox && (
                    <div className="space-y-2 animate-tab">
                      <textarea
                        rows={3}
                        aria-label="Paste theme JSON"
                        placeholder='{"name":"My Theme","palette":{"canvas":"#0E0F13",...}}'
                        value={importText}
                        onChange={(e) => setImportText(e.target.value)}
                        className={`w-full rounded-2xl p-3 text-[16px] md:text-xs font-mono focus:outline-none ${theme.input}`}
                      />
                      <button
                        type="button"
                        disabled={!importText.trim()}
                        onClick={handleImportJson}
                        className={`w-full py-2 rounded-full text-xs font-display font-bold tactile-press ${
                          importText.trim() ? theme.pillActive : theme.ctaIdle
                        }`}
                      >
                        Load Imported Theme
                      </button>
                    </div>
                  )}
                </div>

                {/* Save / Cancel Action Bar */}
                <div className={`pt-2 border-t border-dashed flex items-center gap-2 flex-wrap ${theme.divider}`}>
                  <button
                    type="button"
                    onClick={() => {
                      playQuickChip();
                      onPreviewPalette(null);
                      setStudioView('gallery');
                    }}
                    className={`px-4 py-3 rounded-full text-xs font-display font-bold tactile-press ${theme.pillIdle}`}
                  >
                    Cancel
                  </button>
                  {draft.editingId && (
                    <button
                      type="button"
                      onClick={() => handleSaveDraft(true)}
                      className={`px-4 py-3 rounded-full text-xs font-display font-bold tactile-press ${theme.pillIdle}`}
                    >
                      Save as Copy
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleSaveDraft(false)}
                    className={`flex-1 min-w-[140px] py-3 px-4 rounded-full text-xs font-display font-bold tactile-press ${theme.primaryBtnExpense}`}
                  >
                    {draft.editingId ? 'Save & Apply' : 'Save & Apply Theme'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
