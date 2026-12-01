import React from 'react';
import { getCategoryAccentColor } from '../analytics';
import { ProgressBar, SegmentedControl } from './Controls';

const THEME_OPTIONS = [
  { id: 'system', label: 'Auto' },
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' }
];

const SOUND_OPTIONS = [
  { id: true, label: '🔊 On' },
  { id: false, label: '🔇 Muted' }
];

const SETTINGS_SECTIONS = [
  { id: 'shortcut', label: 'Shortcut Setup' },
  { id: 'budgets', label: 'Categories' }
];

export function SettingsTab({
  theme,
  tabTransitionClass,
  themePref,
  setThemePref,
  onOpenThemesTab,
  soundEnabled,
  onToggleSound,
  settingsSection,
  setSettingsSection,
  shortcutEndpointUrl,
  copyToClipboard,
  copiedField,
  onInstallShortcut,
  settings,
  onRegenerateToken,
  categories,
  currentMonthSpendByCat,
  currencySymbol,
  onOpenNewCategory,
  onOpenEditCategory,
  onDeleteCategory,
  pendingDeleteId,
  session,
  isSyncing,
  onSync,
  onSignOut
}) {
  const renderSessionCard = (visibilityClass) => (
    <div className={`p-3.5 rounded-3xl ${visibilityClass} items-center justify-between gap-2 ${theme.card}`}>
      <div className="min-w-0">
        <p className={`text-[10.5px] font-display font-bold uppercase tracking-wider ${theme.textMuted}`}>
          Signed In As
        </p>
        <p className={`text-xs font-semibold truncate max-w-[180px] ${theme.textPrimary}`}>
          {session?.user?.email}
        </p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          disabled={isSyncing}
          onClick={onSync}
          className={`px-3 py-1.5 rounded-full text-xs font-display font-bold tactile-press ${theme.pillIdle}`}
        >
          {isSyncing ? 'Syncing…' : 'Sync'}
        </button>
        <button
          type="button"
          onClick={onSignOut}
          className={`px-3 py-1.5 rounded-full text-xs font-display font-bold tactile-press ${theme.dangerBtn}`}
        >
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div
      className={`flex-1 min-h-0 custom-scroll pb-[calc(94px+max(10px,env(safe-area-inset-bottom)))] lg:pb-6 ${tabTransitionClass}`}
    >
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:gap-5 xl:gap-6 lg:items-start">
        <div className="grid grid-cols-1 gap-3 lg:gap-4 lg:col-span-5 xl:col-span-4">
          <div className={`p-4 rounded-3xl space-y-2.5 ${theme.card}`}>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="min-w-0 flex-1">
            <p className={`text-xs font-display font-bold ${theme.textPrimary}`}>Appearance</p>
            <p className={`text-[11px] font-medium truncate ${theme.textMuted}`}>
              {theme.name || 'Select interface theme'}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <SegmentedControl
              theme={theme}
              variant="compact"
              soundMode="chip"
              options={THEME_OPTIONS}
              value={themePref}
              onChange={setThemePref}
            />
            <button
              type="button"
              onClick={onOpenThemesTab}
              aria-label="Open Theme Studio"
              title="More themes & custom builder"
              className={`relative w-8 h-8 rounded-full flex items-center justify-center shrink-0 tactile-press ${
                themePref !== 'system' && themePref !== 'light' && themePref !== 'dark'
                  ? theme.pillActive
                  : theme.pillIdle
              }`}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4.098 19.902a3.75 3.75 0 0 0 5.304 0l6.401-6.402M6.75 21A3.75 3.75 0 0 1 3 17.25V4.125C3 3.504 3.504 3 4.125 3h5.25c.621 0 1.125.504 1.125 1.125v4.072M6.75 21a3.75 3.75 0 0 0 3.75-3.75V8.197M6.75 21h13.125c.621 0 1.125-.504 1.125-1.125v-5.25c0-.621-.504-1.125-1.125-1.125h-4.072M10.5 8.197l2.88-2.88c.438-.439 1.15-.439 1.59 0l3.712 3.713c.44.44.44 1.152 0 1.59l-2.879 2.88M6.75 17.25h.008v.008H6.75v-.008Z"
                />
              </svg>
              {themePref !== 'system' && themePref !== 'light' && themePref !== 'dark' && (
                <span
                  aria-hidden="true"
                  className={`absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border ${theme.badgeBorder}`}
                  style={{ backgroundColor: theme.accentHex }}
                />
              )}
            </button>
          </div>
        </div>

        <div className={`pt-2.5 border-t border-dashed flex items-center justify-between ${theme.divider}`}>
          <div>
            <p className={`text-xs font-display font-bold ${theme.textPrimary}`}>Sound Effects</p>
            <p className={`text-[11px] font-medium ${theme.textMuted}`}>Tactile keypad &amp; feedback audio</p>
          </div>
          <SegmentedControl
            theme={theme}
            variant="compact"
            soundMode="none"
            options={SOUND_OPTIONS}
            value={soundEnabled}
            onChange={onToggleSound}
          />
        </div>
      </div>

      <div className="lg:hidden">
        <SegmentedControl
          theme={theme}
          ariaLabel="Settings sections"
          options={SETTINGS_SECTIONS}
          value={settingsSection}
          onChange={setSettingsSection}
        />
      </div>

      <div className={`space-y-3 ${settingsSection === 'shortcut' ? 'block animate-tab-left' : 'hidden lg:block'}`}>
          <div className={`p-4 rounded-3xl space-y-3 ${theme.card}`}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className={`text-xs font-display font-bold ${theme.textPrimary}`}>iOS Shortcut Installer</h3>
                <p className={`text-[11px] font-medium ${theme.textMuted}`}>
                  Log directly via Action Button, Lock Screen, Control Center, or Siri
                </p>
              </div>
              <span
                className={`text-[10.5px] px-2.5 py-0.5 rounded-full border font-display font-bold shrink-0 ${theme.accentBadge} ${theme.badgeBorder}`}
              >
                iOS
              </span>
            </div>

            <div className="space-y-1">
              <label className={`text-[11px] font-display font-bold uppercase ${theme.textMuted}`}>
                Personal Webhook URL
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  readOnly
                  aria-label="Personal Shortcut URL"
                  value={shortcutEndpointUrl}
                  className={`flex-1 min-w-0 rounded-2xl px-3.5 py-2 text-xs leading-snug font-mono ${theme.input}`}
                />
                <button
                  type="button"
                  disabled={!shortcutEndpointUrl}
                  onClick={() => copyToClipboard(shortcutEndpointUrl, 'apiUrl')}
                  className={`px-3.5 py-2 rounded-full text-xs font-display font-bold shrink-0 tactile-press ${theme.pillIdle}`}
                >
                  {copiedField === 'apiUrl' ? 'Copied!' : 'Copy'}
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={!shortcutEndpointUrl}
              onClick={onInstallShortcut}
              className={`w-full py-3 px-4 rounded-full font-display font-bold text-xs tactile-press ${theme.primaryBtnExpense}`}
            >
              Copy Personal URL &amp; Install Shortcut
            </button>

            <div className={`pt-2 border-t border-dashed space-y-1.5 text-[11px] ${theme.divider} ${theme.textSecondary}`}>
              <p className={`font-display font-bold ${theme.textPrimary}`}>
                Quick Setup:
              </p>
              <ol className="list-decimal list-inside space-y-1 leading-relaxed font-medium">
                <li>Tap the installer button above to copy your personal endpoint URL.</li>
                <li>
                  In Apple Shortcuts, paste your URL into the setup prompt and confirm <strong>Add Shortcut</strong>.
                </li>
                <li>
                  Trigger <strong>Velo</strong> anywhere on iOS — assign it to the <strong>Action Button</strong>,{' '}
                  <strong>Control Center</strong>, <strong>Lock Screen</strong>, <strong>Home Screen</strong>, or ask{' '}
                  <strong>Siri</strong>.
                </li>
              </ol>
            </div>
          </div>

          <div className={`p-4 rounded-3xl space-y-1.5 ${theme.card}`}>
            <label className={`text-[11px] font-display font-bold uppercase ${theme.textMuted}`}>
              Shortcut Security Token
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                aria-label="Shortcut Security Token"
                value={settings?.shortcut_token || ''}
                className={`flex-1 min-w-0 rounded-2xl px-3.5 py-2 text-xs leading-snug font-mono ${theme.input}`}
              />
              <button
                type="button"
                disabled={!settings?.shortcut_token}
                onClick={() => copyToClipboard(settings?.shortcut_token, 'token')}
                className={`px-3.5 py-2 rounded-full text-xs font-display font-bold shrink-0 tactile-press ${theme.pillIdle}`}
              >
                {copiedField === 'token' ? 'Copied!' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={onRegenerateToken}
                aria-label="Regenerate Shortcut Security Token"
                className={`w-9 h-9 rounded-full text-xs font-display font-bold flex items-center justify-center shrink-0 tactile-press ${theme.pillIdle}`}
                title="Regenerate Token"
              >
                ↻
              </button>
              </div>
            </div>
          </div>

          {renderSessionCard('hidden lg:flex')}
        </div>

        <div className="contents lg:block lg:col-span-7 xl:col-span-8">
          <div className={`space-y-2.5 ${settingsSection === 'budgets' ? 'block animate-tab-right' : 'hidden lg:block'}`}>
            <div className="flex items-center justify-between px-1">
              <span className={`text-[11px] font-display font-bold ${theme.textMuted}`}>
                {categories.length} Categories
              </span>
              <button
                type="button"
                onClick={onOpenNewCategory}
                className={`text-xs px-3.5 py-1.5 rounded-full font-display font-bold tactile-press ${theme.pillActive}`}
              >
                + Add Category
              </button>
            </div>

            <div className="space-y-2 md:space-y-0 md:grid md:grid-cols-2 md:gap-2.5 lg:grid-cols-1 lg:gap-2 xl:grid-cols-2 xl:gap-2.5">
            {categories.map((category, index) => {
              const spent = currentMonthSpendByCat[category.id] || 0;
              const budget = Number(category.monthly_budget) || 0;
              const usagePct = budget > 0 ? Math.round((spent / budget) * 100) : 0;

              return (
                <div
                  key={category.id}
                  className={`p-3 rounded-2xl space-y-2 ${theme.listRow}`}
                >
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenEditCategory(category)}
                      className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer tactile-press"
                    >
                      <span
                        className={`w-8 h-8 rounded-2xl flex items-center justify-center text-sm shrink-0 ${theme.iconBadge}`}
                        style={{ backgroundColor: getCategoryAccentColor(category, index) }}
                      >
                        {category.icon}
                      </span>
                      <div className="min-w-0">
                        <p className={`text-xs font-display font-bold truncate ${theme.textPrimary}`}>{category.name}</p>
                        <p className={`text-[11px] font-semibold capitalize ${usagePct > 100 ? theme.expenseText : theme.textMuted}`}>
                          {category.type} {budget > 0 ? `· ${usagePct}% of limit` : ''}
                        </p>
                      </div>
                    </button>
                    <div className="flex items-center gap-1.5 tabular-nums shrink-0">
                      {category.type === 'expense' && (
                        <span className={`text-xs font-display font-bold mr-1 ${theme.textAccent}`}>
                          {currencySymbol}
                          {spent.toLocaleString('en-IN')}
                          {budget > 0 ? ` / ${currencySymbol}${budget.toLocaleString('en-IN')}` : ''}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenEditCategory(category)}
                        className={`px-3 py-1 rounded-full text-[10.5px] font-display font-bold tactile-press ${theme.pillIdle}`}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${category.name} category`}
                        onClick={() => onDeleteCategory(category.id)}
                        className={`min-w-[28px] h-7 px-2 rounded-full text-[10.5px] font-display font-bold flex items-center justify-center tactile-press ${
                          pendingDeleteId === category.id ? theme.dangerBtn : `${theme.textMuted} ${theme.expenseHoverText}`
                        }`}
                      >
                        {pendingDeleteId === category.id ? 'Confirm' : '✕'}
                      </button>
                    </div>
                  </div>
                  {budget > 0 && category.type === 'expense' && (
                    <ProgressBar theme={theme} percentage={usagePct} heightClass="h-2.5" />
                  )}
                </div>
                );
              })}
            </div>
          </div>
        </div>

        {renderSessionCard('flex lg:hidden')}
      </div>
    </div>
  );
}
