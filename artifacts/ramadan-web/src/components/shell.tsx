import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sun,
  Clock,
  MapPin,
  CalendarDays,
  Building2,
  Settings2,
  RotateCcw,
  BookOpen,
  Accessibility,
  Volume2,
  VolumeX,
  Eye,
  Ear,
  Hand,
  Sparkles,
  X,
  Globe,
  LogOut,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAccessibility, type ColorVisionMode, type FontScale, type SpeechPace } from '@/lib/accessibility';
import { useI18n, LANGUAGES, type LangCode } from '@/lib/i18n';
import { trackEvent } from '@/lib/analytics';
import { SignLanguageModal } from '@/components/sign-language-modal';

import { useAuth } from '@/lib/auth';

export function Crescent({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <path d="M20 4a12 12 0 1 0 8 20.5A10 10 0 1 1 20 4z" fill="currentColor" />
      <circle cx="25" cy="9" r="1.6" fill="currentColor" />
    </svg>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const [loc] = useLocation();
  const [a11yOpen, setA11yOpen] = useState(false);
  const [signOpen, setSignOpen] = useState(false);
  const { settings, updateSetting, resetSettings, speaking, speak, stopSpeaking } = useAccessibility();
  const { lang, setLang, t } = useI18n();
  const { user, logout, isSigningOut } = useAuth();

  const sidebarItems = [
    { href: '/', label: t.navToday, icon: Sun },
    { href: '/prayers', label: t.navPrayers, icon: Clock },
    { href: '/masjids', label: t.navMasjids, icon: MapPin },
    { href: '/library', label: t.navLibrary, icon: BookOpen },
    { href: '/ramadan', label: t.navRamadan, icon: CalendarDays },
    { href: '/portal', label: t.navPortal, icon: Building2 },
    { href: '/settings', label: t.navSettings, icon: Settings2 },
  ];

  const mobileItems = [
    { href: '/', label: t.navToday, short: 'Today', icon: Sun },
    { href: '/prayers', label: t.navPrayers, short: 'Prayers', icon: Clock },
    { href: '/masjids', label: t.navMasjids, short: 'Masjids', icon: MapPin },
    { href: '/library', label: t.navLibrary, short: 'Quran', icon: BookOpen },
    { href: '/ramadan', label: t.navRamadan, short: 'Ramadan', icon: CalendarDays },
  ];

  const readCurrentPage = () => {
    if (speaking) {
      stopSpeaking();
      return;
    }
    const main = document.querySelector('main');
    if (!main) return;
    const heading = main.querySelector('h1')?.textContent?.trim() || document.title;
    const body = (main as HTMLElement).innerText.replace(/\s+/g, ' ').trim();
    const text = `${heading}. ${body}`.slice(0, 6000);
    if (text) {
      trackEvent('voice_readout_triggered', { context: 'page', route: loc });
      speak(text);
    }
  };

  // Alt+R reads the current page aloud for blind and low-vision users.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey && !event.ctrlKey && !event.metaKey && event.key.toLowerCase() === 'r') {
        event.preventDefault();
        readCurrentPage();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="min-h-[100dvh] md:flex">
      {/* Skip link for screen-reader & keyboard users */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:text-primary-foreground"
      >
        Skip to main content
      </a>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground sticky top-0 h-[100dvh] p-6">
        <Link href="/" className="flex items-center gap-3 mb-10 group" data-testid="link-home-logo">
          <motion.div whileHover={{ rotate: -12, scale: 1.06 }} transition={{ type: 'spring', stiffness: 350, damping: 20 }}>
            <Crescent className="h-8 w-8 text-sidebar-primary" />
          </motion.div>
          <div>
            <div className="font-display text-2xl leading-none">Sakinah</div>
            <div className="text-[10px] uppercase tracking-[0.25em] opacity-60 mt-1">{t.brandSub}</div>
          </div>
        </Link>

        <nav className="flex flex-col gap-1 relative" aria-label="Main navigation">
          {sidebarItems.map((n) => {
            const active = loc === n.href;
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? 'page' : undefined}
                data-testid={`link-nav-${n.href === '/' ? 'today' : n.href.slice(1)}`}
                className={cn(
                  'relative group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-colors',
                  active ? 'text-sidebar-primary font-medium' : 'opacity-70 hover:opacity-100',
                )}
              >
                <motion.span
                  className="relative z-10 flex items-center gap-3 w-full"
                  whileTap={{ scale: 0.96 }}
                >
                  <n.icon className={cn('h-4 w-4 transition-transform', active && 'scale-110')} />
                  <span>{n.label}</span>
                  {active && (
                    <motion.span
                      layoutId="sidebar-active-dot"
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      className="ms-auto h-1.5 w-1.5 rounded-full bg-sidebar-primary"
                    />
                  )}
                </motion.span>
              </Link>
            );
          })}
        </nav>

        {/* Language, Sign Language & Universal Accessibility Controls */}
        <div className="mt-5 flex flex-col gap-1.5 border-t border-sidebar-border/60 pt-4">
          <label className="flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs text-sidebar-foreground/85">
            <Globe className="h-4 w-4 text-sidebar-primary shrink-0" />
            <select
              aria-label="Choose language"
              value={lang}
              onChange={(e) => {
                const next = e.target.value as LangCode;
                setLang(next);
                trackEvent('language_changed', { language: next });
              }}
              data-testid="select-language-desktop"
              className="w-full bg-transparent text-xs outline-none cursor-pointer"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} className="bg-sidebar text-sidebar-foreground">
                  {l.native} ({l.label})
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => {
              trackEvent('sign_language_guide_opened', { surface: 'desktop_sidebar' });
              setSignOpen(true);
            }}
            data-testid="button-open-sign-desktop"
            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-sidebar-foreground/85 hover:bg-white/5 transition"
          >
            <Hand className="h-4 w-4 text-sidebar-primary" />
            <span>{t.signLanguage}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              trackEvent('accessibility_center_opened', { surface: 'desktop_sidebar' });
              setA11yOpen(true);
            }}
            data-testid="button-open-a11y-desktop"
            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-sidebar-foreground/85 hover:bg-white/5 transition"
          >
            <Accessibility className="h-4 w-4 text-sidebar-primary" />
            <span>{t.a11yCenter}</span>
          </button>
          <button
            type="button"
            onClick={readCurrentPage}
            aria-keyshortcuts="Alt+R"
            title="Read this page aloud (Alt+R)"
            data-testid="button-read-aloud-desktop"
            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-sidebar-foreground/85 hover:bg-white/5 transition"
          >
            {speaking ? (
              <VolumeX className="h-4 w-4 text-sidebar-primary" />
            ) : (
              <Volume2 className="h-4 w-4 text-sidebar-primary" />
            )}
            <span>{speaking ? t.stopReading : t.readAloud}</span>
          </button>
        </div>

        <div className="mt-auto space-y-3">
          {user && (
            <div className="rounded-2xl border border-sidebar-border/80 bg-white/5 p-3.5" data-testid="sidebar-user-card">
              <div className="truncate text-sm font-medium text-sidebar-foreground">{user.name}</div>
              <div className="truncate text-[11px] opacity-65 mt-0.5">{user.email}</div>
              <button
                type="button"
                onClick={() => void logout()}
                disabled={isSigningOut}
                data-testid="button-signout-desktop"
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-sidebar-border bg-white/5 px-3 py-1.5 text-xs font-medium text-sidebar-foreground/90 hover:bg-white/10 transition disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5 text-sidebar-primary" />
                <span>{isSigningOut ? 'Signing out...' : 'Sign out'}</span>
              </button>
            </div>
          )}

          <div className="arch border border-sidebar-border p-4 pt-6 text-center text-xs opacity-70 leading-relaxed">
            Every fast you keep is seen. Every one you can&apos;t is forgiven its season.
          </div>
        </div>
      </aside>

      {/* Slim Mobile Top Brand Bar with quick Accessibility, Voice & Settings */}
      <header className="md:hidden sticky top-0 z-40 bg-sidebar/90 backdrop-blur-md text-sidebar-foreground border-b border-sidebar-border/40">
        <div className="flex items-center justify-between px-4 py-2.5">
          <Link href="/" className="flex items-center gap-2">
            <Crescent className="h-5 w-5 text-sidebar-primary" />
            <span className="font-display text-lg tracking-tight">Sakinah</span>
          </Link>
          <div className="flex items-center gap-1">
            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => {
                const next = e.target.value as LangCode;
                setLang(next);
                trackEvent('language_changed', { language: next });
              }}
              data-testid="select-language-mobile"
              className="rounded-full bg-white/10 px-2 py-1 text-[11px] font-medium text-sidebar-foreground outline-none"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} className="bg-sidebar text-sidebar-foreground">
                  {l.native}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                trackEvent('sign_language_guide_opened', { surface: 'mobile_header' });
                setSignOpen(true);
              }}
              aria-label="Open Islamic Sign Language Guide"
              data-testid="button-open-sign-mobile"
              className="flex h-8 w-8 items-center justify-center rounded-full text-sidebar-foreground/80 hover:bg-white/10 transition"
            >
              <Hand className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={readCurrentPage}
              aria-label={speaking ? 'Stop reading page aloud' : 'Read page aloud'}
              aria-keyshortcuts="Alt+R"
              title={speaking ? 'Stop reading (Alt+R)' : 'Read this page aloud (Alt+R)'}
              data-testid="button-read-aloud-mobile"
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-full transition',
                speaking ? 'bg-sidebar-primary text-sidebar-primary-foreground' : 'text-sidebar-foreground/80 hover:bg-white/10',
              )}
            >
              {speaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                trackEvent('accessibility_center_opened', { surface: 'mobile_header' });
                setA11yOpen(true);
              }}
              aria-label="Open accessibility options"
              data-testid="button-open-a11y-mobile"
              className="flex h-8 w-8 items-center justify-center rounded-full text-sidebar-foreground/80 hover:bg-white/10 transition"
            >
              <Accessibility className="h-4 w-4" />
            </button>
            <Link
              href="/settings"
              aria-label="Settings"
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-full transition',
                loc === '/settings' ? 'text-sidebar-primary' : 'text-sidebar-foreground/75 hover:bg-white/10',
              )}
            >
              <Settings2 className="h-4 w-4" />
            </Link>
            {user && (
              <button
                type="button"
                onClick={() => void logout()}
                disabled={isSigningOut}
                aria-label="Sign out"
                data-testid="button-signout-mobile"
                className="flex h-8 w-8 items-center justify-center rounded-full text-sidebar-foreground/75 hover:bg-white/10 transition disabled:opacity-50"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content with smooth Framer Motion page transitions */}
      <main id="main-content" tabIndex={-1} className="flex-1 min-w-0 px-5 pt-5 pb-24 md:px-12 md:py-12 max-w-6xl focus:outline-none">
        <AnimatePresence mode="wait">
          <motion.div
            key={loc}
            initial={settings.reducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={settings.reducedMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Compact, Transparent Instagram-style Bottom Navigation Bar — NO boxed rectangle on click */}
      <nav
        aria-label="Primary mobile navigation"
        className="md:hidden fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2.5rem)] max-w-[310px] rounded-full bg-sidebar/55 backdrop-blur-2xl text-sidebar-foreground border border-white/15 shadow-[0_8px_28px_-8px_rgba(17,19,39,0.42)] px-3 py-1"
      >
        <div className="grid grid-cols-5 items-center">
          {mobileItems.map((n) => {
            const active = loc === n.href;
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-label={n.label}
                aria-current={active ? 'page' : undefined}
                data-testid={`mobile-nav-${n.href === '/' ? 'today' : n.href.slice(1)}`}
                className="relative flex flex-col items-center justify-center py-1.5 select-none focus:outline-none"
              >
                <motion.div
                  animate={{
                    scale: active ? 1.16 : 1,
                    y: active ? -1 : 0,
                  }}
                  whileTap={{ scale: 0.78 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 22 }}
                  className={cn(
                    'flex flex-col items-center justify-center transition-colors',
                    active
                      ? 'text-sidebar-primary drop-shadow-[0_0_8px_rgba(232,148,74,0.55)]'
                      : 'text-sidebar-foreground/70 hover:text-sidebar-foreground',
                  )}
                >
                  <n.icon className="h-[19px] w-[19px]" strokeWidth={active ? 2.4 : 1.75} />
                </motion.div>
                <div className="mt-0.5 flex h-3 items-center justify-center">
                  {active ? (
                    <motion.span
                      layoutId="ig-bottom-nav-dot"
                      transition={{ type: 'spring', stiffness: 520, damping: 28 }}
                      className="h-1 w-1 rounded-full bg-sidebar-primary"
                    />
                  ) : (
                    <span className="text-[9px] leading-none tracking-wide opacity-90">{n.short}</span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Universal Accessibility Modal Drawer (Blind, Deaf, Motor & Cognitive Support) */}
      <AnimatePresence>
        {a11yOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setA11yOpen(false)}
            className="fixed inset-0 z-[80] flex items-end md:items-center justify-center bg-black/50 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="a11y-modal-title"
          >
            <motion.div
              initial={{ y: 30, opacity: 0, scale: 0.97 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 20, opacity: 0, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl border border-card-border bg-card p-6 shadow-2xl max-h-[88dvh] overflow-y-auto"
            >
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <div className="text-[10px] uppercase tracking-[0.25em] text-accent font-semibold">
                    Inclusive Worship · For Everyone
                  </div>
                  <h2 id="a11y-modal-title" className="font-display text-2xl mt-1">
                    Accessibility Center
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label="Close accessibility center"
                  onClick={() => setA11yOpen(false)}
                  className="rounded-full p-2 hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-4">
                {/* Blind / Low Vision */}
                <div className="rounded-2xl border border-card-border bg-muted/40 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-muted-foreground font-semibold">
                    <Eye className="h-3.5 w-3.5 text-accent" /> Vision &amp; Blind Support
                  </div>
                  <div>
                    <div className="text-xs font-medium mb-2">Text Size</div>
                    <div className="grid grid-cols-3 gap-2">
                      {(['normal', 'large', 'xl'] as FontScale[]).map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => {
                            updateSetting('fontScale', sz);
                            trackEvent('accessibility_setting_changed', { setting: 'font_scale', value: sz });
                          }}
                          className={cn(
                            'rounded-xl border py-2 text-xs font-medium transition',
                            settings.fontScale === sz
                              ? 'bg-primary text-primary-foreground border-primary'
                              : 'border-border bg-card hover:border-accent',
                          )}
                        >
                          {sz === 'normal' ? 'Standard' : sz === 'large' ? 'Large' : 'Extra Large'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-medium mb-2">Colour vision</div>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          ['none', 'Standard'],
                          ['protanopia', 'Protanopia'],
                          ['deuteranopia', 'Deuteranopia'],
                          ['tritanopia', 'Tritanopia'],
                        ] as [ColorVisionMode, string][]
                      ).map(([mode, label]) => (
                        <button
                          key={mode}
                          type="button"
                          aria-pressed={settings.colorVision === mode}
                          onClick={() => {
                            updateSetting('colorVision', mode);
                            trackEvent('accessibility_setting_changed', { setting: 'colour_vision', value: mode });
                          }}
                          className={cn(
                            'rounded-xl border px-2 py-2 text-xs font-medium transition',
                            settings.colorVision === mode
                              ? 'bg-primary text-primary-foreground border-primary'
                              : 'border-border bg-card hover:border-accent',
                          )}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <p className="mt-1.5 text-[11px] text-muted-foreground">
                      Swaps green/red or blue/yellow status colours for a colour-blind safe palette.
                    </p>
                  </div>
                  <ToggleRow
                    label="High-contrast mode"
                    desc="Sharper borders and WCAG AAA contrast"
                    checked={settings.highContrast}
                    onChange={(v) => {
                      updateSetting('highContrast', v);
                      trackEvent('accessibility_setting_changed', { setting: 'high_contrast', value: v });
                    }}
                  />
                  <ToggleRow
                    label="Voice guidance & audio readouts"
                    desc="Spoken announcements for alerts & check-ins"
                    checked={settings.voiceGuidance}
                    onChange={(v) => {
                      updateSetting('voiceGuidance', v);
                      trackEvent('accessibility_setting_changed', { setting: 'voice_guidance', value: v });
                    }}
                  />
                  <div>
                    <div className="text-xs font-medium mb-2">Reading speed</div>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          ['normal', 'Normal'],
                          ['slow', 'Slower'],
                        ] as [SpeechPace, string][]
                      ).map(([pace, label]) => (
                        <button
                          key={pace}
                          type="button"
                          aria-pressed={settings.speechPace === pace}
                          onClick={() => {
                            updateSetting('speechPace', pace);
                            trackEvent('accessibility_setting_changed', { setting: 'speech_pace', value: pace });
                          }}
                          className={cn(
                            'rounded-xl border px-2 py-2 text-xs font-medium transition',
                            settings.speechPace === pace
                              ? 'bg-primary text-primary-foreground border-primary'
                              : 'border-border bg-card hover:border-accent',
                          )}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <p className="mt-1.5 text-[11px] text-muted-foreground">
                      Blind and low-vision readers can also press <kbd className="rounded bg-muted px-1 py-0.5 font-mono text-[10px]">Alt</kbd> + <kbd className="rounded bg-muted px-1 py-0.5 font-mono text-[10px]">R</kbd> anywhere to hear the page.
                    </p>
                  </div>
                </div>

                {/* Deaf / Hard of Hearing */}
                <div className="rounded-2xl border border-card-border bg-muted/40 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-muted-foreground font-semibold">
                    <Ear className="h-3.5 w-3.5 text-accent" /> Deaf &amp; Hard-of-Hearing Support
                  </div>
                  <ToggleRow
                    label="Visual flash prayer alerts"
                    desc="Screen border pulse + banner when Adhan triggers"
                    checked={settings.visualFlashAlerts}
                    onChange={(v) => {
                      updateSetting('visualFlashAlerts', v);
                      trackEvent('accessibility_setting_changed', { setting: 'visual_flash_alerts', value: v });
                    }}
                  />
                  <ToggleRow
                    label="Synced Arabic & English captions"
                    desc="Show live text captions for Adhan & Quran audio"
                    checked={settings.liveCaptions}
                    onChange={(v) => {
                      updateSetting('liveCaptions', v);
                      trackEvent('accessibility_setting_changed', { setting: 'live_captions', value: v });
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setA11yOpen(false);
                      setSignOpen(true);
                      trackEvent('sign_language_guide_opened', { surface: 'a11y_modal' });
                    }}
                    className="w-full mt-1 inline-flex items-center justify-center gap-2 rounded-xl border border-accent/50 bg-accent/10 px-3 py-2 text-xs font-medium text-foreground hover:bg-accent/20 transition"
                  >
                    <Hand className="h-3.5 w-3.5 text-accent" /> Open Islamic Sign Language Guide (ASL / BSL / ISL)
                  </button>
                </div>

                {/* Motor / Special Needs */}
                <div className="rounded-2xl border border-card-border bg-muted/40 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-muted-foreground font-semibold">
                    <Hand className="h-3.5 w-3.5 text-accent" /> Motor &amp; Cognitive Comfort
                  </div>
                  <ToggleRow
                    label="Easy-tap large targets"
                    desc="Minimum 44px touch height on buttons & links"
                    checked={settings.easyTap}
                    onChange={(v) => {
                      updateSetting('easyTap', v);
                      trackEvent('accessibility_setting_changed', { setting: 'easy_tap', value: v });
                    }}
                  />
                  <ToggleRow
                    label="Reduced motion"
                    desc="Minimize spring & parallax animations"
                    checked={settings.reducedMotion}
                    onChange={(v) => {
                      updateSetting('reducedMotion', v);
                      trackEvent('accessibility_setting_changed', { setting: 'reduced_motion', value: v });
                    }}
                  />
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={resetSettings}
                  className="text-xs text-muted-foreground hover:text-foreground underline"
                >
                  Reset defaults
                </button>
                <button
                  type="button"
                  onClick={() => setA11yOpen(false)}
                  className={btnCls}
                >
                  <Sparkles className="h-4 w-4" /> Done
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Islamic Sign Language Companion Modal */}
      <SignLanguageModal open={signOpen} onClose={() => setSignOpen(false)} />
    </div>
  );
}

function ToggleRow({
  label,
  desc,
  checked,
  onChange,
}: {
  label: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 text-left"
    >
      <div>
        <div className="text-sm font-medium">{label}</div>
        <div className="text-xs text-muted-foreground">{desc}</div>
      </div>
      <span
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors',
          checked ? 'bg-accent' : 'bg-border',
        )}
      >
        <span
          className={cn(
            'inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform',
            checked ? 'translate-x-6' : 'translate-x-1',
          )}
        />
      </span>
    </button>
  );
}

export function PageHead({ eyebrow, title, sub }: { eyebrow: string; title: string; sub?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="mb-8 md:mb-10"
    >
      <div className="text-[11px] uppercase tracking-[0.3em] text-accent font-medium">{eyebrow}</div>
      <h1 className="font-display text-4xl md:text-5xl mt-2">{title}</h1>
      {sub && <p className="text-muted-foreground mt-3 max-w-xl">{sub}</p>}
    </motion.div>
  );
}

export function Panel({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: delay / 1000, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        'rounded-2xl border border-card-border bg-card p-6 transition-[box-shadow,border-color,transform] duration-300 hover:border-accent/40 hover:shadow-md',
        className,
      )}
    >
      {children}
    </motion.section>
  );
}

export function Shimmer({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-muted', className)} />;
}

export function ErrorState({ onRetry, what }: { onRetry: () => void; what: string }) {
  return (
    <div role="alert" className="rounded-2xl border border-dashed border-destructive/40 p-8 text-center">
      <p className="font-display text-xl">We couldn&apos;t reach {what}.</p>
      <p className="text-sm text-muted-foreground mt-1">Your records are safe. Try again in a moment.</p>
      <button onClick={onRetry} data-testid="button-retry" className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground">
        <RotateCcw className="h-4 w-4" />Retry
      </button>
    </div>
  );
}

export function Chip({ on, onClick, children, testId }: { on: boolean; onClick: () => void; children: ReactNode; testId?: string }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.94 }}
      onClick={onClick}
      data-testid={testId}
      aria-pressed={on}
      className={cn('rounded-full border px-3.5 py-1.5 text-sm transition-colors', on ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:border-accent')}
    >
      {children}
    </motion.button>
  );
}

export const inputCls = 'w-full rounded-xl border border-input bg-background/60 px-3.5 py-2.5 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-ring/25 transition';
export const btnCls = 'inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition active:scale-[.97] disabled:opacity-50';
