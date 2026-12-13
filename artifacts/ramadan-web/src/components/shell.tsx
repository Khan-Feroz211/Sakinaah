import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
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
  Menu,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
  UserRound,
  Check,
  RefreshCw,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAccessibility, type ColorVisionMode, type FontScale, type SpeechPace } from '@/lib/accessibility';
import { useI18n, LANGUAGES, type LangCode } from '@/lib/i18n';
import { trackEvent } from '@/lib/analytics';
import { SignLanguageModal } from '@/components/sign-language-modal';

import { useAuth } from '@/lib/auth';

// v2 key so everyone starts with the full, readable sidebar.
const SIDEBAR_KEY = 'sakinah-sidebar-collapsed-v2';

const LOCALES: Record<LangCode, string> = {
  en: 'en-GB',
  ar: 'ar',
  ur: 'ur-PK',
  tr: 'tr-TR',
  ms: 'ms-MY',
  fr: 'fr-FR',
};

type Reflection = { text: string; arabic?: string; source: string };

const REFLECTIONS: Reflection[] = [
  { arabic: 'الصَّوْمُ جُنَّةٌ', text: 'Fasting is a shield.', source: 'Prophet Muhammad ﷺ · Sahih al-Bukhari' },
  {
    text: 'Whoever fasts Ramadan out of faith, seeking reward, will have his past sins forgiven.',
    source: 'Sahih al-Bukhari & Muslim',
  },
  {
    text: 'When Ramadan comes, the gates of Paradise are opened and the gates of the Fire are closed.',
    source: 'Sahih al-Bukhari',
  },
  {
    arabic: 'الصَّوْمُ لِي وَأَنَا أَجْزِي بِهِ',
    text: 'Fasting is for Me, and I shall reward it.',
    source: 'Hadith Qudsi · Sahih al-Bukhari',
  },
  {
    text: 'Whoever feeds a person who is fasting earns the same reward, without diminishing the reward of the one who fasted.',
    source: 'Sunan al-Tirmidhi',
  },
  {
    text: 'Ramadan has come to you — a month of blessing, in which Allah covers you with mercy.',
    source: 'Al-Bayhaqi',
  },
  {
    arabic: 'شَهْرُ رَمَضَانَ الَّذِي أُنزِلَ فِيهِ الْقُرْآنُ',
    text: 'The month of Ramadan in which the Quran was revealed — a guidance for mankind.',
    source: "Qur'an 2:185",
  },
  {
    text: 'Whoever stands in prayer during Ramadan with faith and hope, his past sins will be forgiven.',
    source: 'Sahih al-Bukhari',
  },
];

/** Ticks once a second so the sidebar clock stays live. */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

export function Crescent({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <path d="M20 4a12 12 0 1 0 8 20.5A10 10 0 1 1 20 4z" fill="currentColor" />
      <circle cx="25" cy="9" r="1.6" fill="currentColor" />
    </svg>
  );
}

type NavItem = {
  href: string;
  label: string;
  short: string;
  icon: typeof Sun;
  desc: string;
  group: 'worship' | 'community';
};

export function Shell({ children }: { children: ReactNode }) {
  const [loc, setLoc] = useLocation();
  const [a11yOpen, setA11yOpen] = useState(false);
  const [signOpen, setSignOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { settings, updateSetting, resetSettings, speaking, speak, stopSpeaking } = useAccessibility();
  const { lang, setLang, t } = useI18n();
  const { user, logout, isSigningOut } = useAuth();

  const [quoteIdx, setQuoteIdx] = useState(() => Math.floor(Date.now() / 86_400_000) % REFLECTIONS.length);
  const reflection = REFLECTIONS[quoteIdx];
  const nextReflection = () => setQuoteIdx((i) => (i + 1) % REFLECTIONS.length);

  const navItems: NavItem[] = [
    { href: '/', label: t.navToday, short: 'Today', icon: Sun, desc: 'Countdown, verse & check-in', group: 'worship' },
    { href: '/prayers', label: t.navPrayers, short: 'Prayers', icon: Clock, desc: 'Times, Qibla & Adhan alarms', group: 'worship' },
    { href: '/masjids', label: t.navMasjids, short: 'Masjids', icon: MapPin, desc: 'Nearby masjids & iftar places', group: 'worship' },
    { href: '/library', label: t.navLibrary, short: 'Quran', icon: BookOpen, desc: 'Quran, hadith & videos', group: 'worship' },
    { href: '/ramadan', label: t.navRamadan, short: 'Ramadan', icon: CalendarDays, desc: 'Calendar, suhoor & iftar', group: 'worship' },
    { href: '/portal', label: t.navPortal, short: 'Portal', icon: Building2, desc: 'Committee & masjid partner tools', group: 'community' },
    { href: '/settings', label: t.navSettings, short: 'Settings', icon: Settings2, desc: 'Preferences, travel & account', group: 'community' },
  ];

  const mobileItems = navItems.filter((n) => ['/', '/prayers', '/masjids', '/library', '/ramadan'].includes(n.href));

  const isActive = (href: string) => (href === '/' ? loc === '/' : loc === href || loc.startsWith(`${href}/`));
  const current = navItems.find((n) => isActive(n.href)) ?? navItems[0];

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [] as NavItem[];
    return navItems.filter((n) =>
      [n.label, n.short, n.desc, n.href].some((value) => value.toLowerCase().includes(q)),
    );
  }, [search, navItems]);

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage failures in private mode.
      }
      trackEvent('sidebar_toggled', { collapsed: next });
      return next;
    });
  };

  const goTo = (href: string) => {
    setLoc(href);
    setSearch('');
    setSearchFocused(false);
    setMobileMenuOpen(false);
    setProfileOpen(false);
    searchInputRef.current?.blur();
  };

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
    setSearch('');
  };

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

  const openA11y = (surface: string) => {
    trackEvent('accessibility_center_opened', { surface });
    closeMobileMenu();
    setA11yOpen(true);
  };

  const openSign = (surface: string) => {
    trackEvent('sign_language_guide_opened', { surface });
    closeMobileMenu();
    setSignOpen(true);
  };

  // Alt+R reads the current page aloud for blind and low-vision users.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey && !event.ctrlKey && !event.metaKey && event.key.toLowerCase() === 'r') {
        event.preventDefault();
        readCurrentPage();
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchFocused(true);
        searchInputRef.current?.focus();
      }
      if (event.key === 'Escape') {
        setProfileOpen(false);
        setSearchFocused(false);
        setSearch('');
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Close the profile and search popovers on an outside click.
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
      if (searchRef.current && !searchRef.current.contains(target)) setSearchFocused(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, []);

  const navLink = (n: NavItem, opts: { compact: boolean; surface: string }) => {
    const active = isActive(n.href);
    return (
      <Link
        key={n.href}
        href={n.href}
        aria-current={active ? 'page' : undefined}
        data-testid={`link-nav-${n.href === '/' ? 'today' : n.href.slice(1)}`}
        onClick={() => trackEvent('nav_link_clicked', { surface: opts.surface, route: n.href })}
        title={opts.compact ? n.label : undefined}
        className={cn(
          'relative flex items-center rounded-xl text-[15px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ring',
          opts.compact ? 'justify-center px-2 py-2.5' : 'gap-3 px-3.5 py-2.5',
          active ? 'text-sidebar-primary' : 'text-sidebar-foreground/75 hover:text-sidebar-foreground hover:bg-white/5',
        )}
      >
        {active && (
          <motion.span
            layoutId={`sidebar-active-${opts.surface}`}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="absolute inset-0 rounded-xl bg-white/10 ring-1 ring-inset ring-white/10"
            aria-hidden
          />
        )}
        <n.icon className={cn('relative z-10 h-5 w-5 shrink-0 transition-transform', active && 'scale-110')} strokeWidth={active ? 2.3 : 1.85} />
        {!opts.compact && (
          <span className="relative z-10 truncate font-medium">{n.label}</span>
        )}
        {!opts.compact && active && (
          <span className="relative z-10 ms-auto h-1.5 w-1.5 rounded-full bg-sidebar-primary shadow-[0_0_8px_rgba(232,148,74,0.8)]" aria-hidden />
        )}
      </Link>
    );
  };

  return (
    <div className="relative min-h-[100dvh] md:flex">
      <div className="ambient-backdrop" aria-hidden />

      {/* Skip link for screen-reader & keyboard users */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:text-primary-foreground"
      >
        Skip to main content
      </a>

      {/* ---------------- Desktop glass sidebar ---------------- */}
      <aside
        className={cn(
          'glass-dark hidden md:flex sticky top-3 ms-3 h-[calc(100dvh-1.5rem)] min-h-0 shrink-0 flex-col overflow-y-auto rounded-3xl text-sidebar-foreground transition-[width] duration-300 ease-out',
          sidebarCollapsed ? 'w-[88px] p-2.5' : 'w-[296px] p-4',
        )}
        data-testid="desktop-sidebar"
      >
        <div className={cn('flex items-center', sidebarCollapsed ? 'justify-center' : 'justify-between')}>
          <Link href="/" className={cn('group flex items-center gap-3 rounded-xl', sidebarCollapsed && 'justify-center')} data-testid="link-home-logo">
            <motion.div whileHover={{ rotate: -12, scale: 1.06 }} transition={{ type: 'spring', stiffness: 350, damping: 20 }}>
              <Crescent className="h-8 w-8 text-sidebar-primary" />
            </motion.div>
            {!sidebarCollapsed && (
              <div>
                <div className="font-display text-2xl leading-none">Sakinah</div>
                <div className="mt-1 text-[10px] uppercase tracking-[0.25em] opacity-60">{t.brandSub}</div>
              </div>
            )}
          </Link>
        </div>

        {!sidebarCollapsed && (
          <div
            data-testid="sidebar-live-clock"
            className="mt-4 rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2.5"
          >
            <LiveClock lang={lang} />
          </div>
        )}

        <nav className="mt-4 flex flex-col gap-1 pb-2" aria-label="Main navigation">
          {!sidebarCollapsed && (
            <div className="px-3.5 pb-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-sidebar-foreground/45">Worship</div>
          )}
          {navItems.filter((n) => n.group === 'worship').map((n) => navLink(n, { compact: sidebarCollapsed, surface: 'desktop' }))}
          {!sidebarCollapsed && (
            <div className="px-3.5 pb-1 mt-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-sidebar-foreground/45">Community</div>
          )}
          {sidebarCollapsed && <div className="mx-2 my-2 h-px bg-white/10" aria-hidden />}
          {navItems.filter((n) => n.group === 'community').map((n) => navLink(n, { compact: sidebarCollapsed, surface: 'desktop' }))}
        </nav>

        <div className={cn('border-t border-white/10 pt-2.5', sidebarCollapsed ? 'space-y-1.5' : 'space-y-2')}>
          {!sidebarCollapsed && (
            <label className="flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-[13px] text-sidebar-foreground/85 transition hover:bg-white/5">
              <Globe className="h-4 w-4 shrink-0 text-sidebar-primary" />
              <select
                aria-label="Choose language"
                value={lang}
                onChange={(e) => {
                  const next = e.target.value as LangCode;
                  setLang(next);
                  trackEvent('language_changed', { language: next });
                }}
                data-testid="select-language-desktop"
                className="w-full cursor-pointer bg-transparent text-[13px] outline-none"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code} className="bg-sidebar text-sidebar-foreground">
                    {l.native} ({l.label})
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className={cn('flex gap-1', sidebarCollapsed && 'flex-col')}>
            <SideUtility
              icon={Hand}
              label="Sign"
              title={t.signLanguage}
              testId="button-open-sign-desktop"
              compact={sidebarCollapsed}
              onClick={() => openSign('desktop_sidebar')}
            />
            <SideUtility
              icon={Accessibility}
              label="Access"
              title={t.a11yCenter}
              testId="button-open-a11y-desktop"
              compact={sidebarCollapsed}
              onClick={() => openA11y('desktop_sidebar')}
            />
            <SideUtility
              icon={speaking ? VolumeX : Volume2}
              label={speaking ? 'Stop' : 'Read'}
              title={speaking ? t.stopReading : `${t.readAloud} (Alt+R)`}
              testId="button-read-aloud-desktop"
              compact={sidebarCollapsed}
              active={speaking}
              onClick={readCurrentPage}
            />
          </div>
        </div>

        <div className={cn('mt-auto', sidebarCollapsed ? 'space-y-2' : 'space-y-3')}>
          {user && !sidebarCollapsed && (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5" data-testid="sidebar-user-card">
              <div className="truncate text-sm font-medium text-sidebar-foreground">{user.name}</div>
              <div className="mt-0.5 truncate text-[11px] opacity-65">{user.email}</div>
              <button
                type="button"
                onClick={() => void logout()}
                disabled={isSigningOut}
                data-testid="button-signout-desktop"
                className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-sidebar-foreground/90 transition hover:bg-white/10 disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5 text-sidebar-primary" />
                <span>{isSigningOut ? 'Signing out...' : 'Sign out'}</span>
              </button>
            </div>
          )}
          {user && sidebarCollapsed && (
            <button
              type="button"
              onClick={() => void logout()}
              disabled={isSigningOut}
              title={`Sign out ${user.name}`}
              aria-label="Sign out"
              className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-sidebar-foreground/85 transition hover:bg-white/10 disabled:opacity-50"
            >
              <LogOut className="h-4 w-4 text-sidebar-primary" />
            </button>
          )}
          {!sidebarCollapsed && (
            <div
              data-testid="sidebar-reflection"
              className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.045] p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-sidebar-primary/85">
                  <BookOpen className="h-3 w-3" /> Reflection
                </span>
                <button
                  type="button"
                  onClick={nextReflection}
                  data-testid="button-next-reflection"
                  aria-label="Show another reflection"
                  title="Show another reflection"
                  className="flex h-6 w-6 items-center justify-center rounded-full text-sidebar-foreground/55 transition hover:bg-white/10 hover:text-sidebar-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ring"
                >
                  <RefreshCw className="h-3 w-3" />
                </button>
              </div>
              {reflection.arabic && (
                <p
                  key={`ar-${quoteIdx}`}
                  dir="rtl"
                  lang="ar"
                  className="rise mt-2 font-display text-[17px] leading-relaxed text-sidebar-foreground/95"
                >
                  {reflection.arabic}
                </p>
              )}
              <p key={`en-${quoteIdx}`} className="rise mt-1.5 line-clamp-3 text-[13px] leading-relaxed text-sidebar-foreground/85">
                &ldquo;{reflection.text}&rdquo;
              </p>
              <p className="mt-2 text-[10px] uppercase tracking-[0.14em] text-sidebar-primary/75">{reflection.source}</p>
            </div>
          )}
        </div>
      </aside>

      {/* ---------------- Content column ---------------- */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Desktop glass command bar */}
        <header className="sticky top-0 z-30 hidden px-4 pt-3 md:block lg:px-8">
          <div className="glass-panel flex items-center gap-2 rounded-2xl px-2.5 py-2">
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={sidebarCollapsed ? 'Show sidebar' : 'Hide sidebar'}
              aria-pressed={sidebarCollapsed}
              title={sidebarCollapsed ? 'Show sidebar' : 'Hide sidebar'}
              data-testid="button-toggle-sidebar"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              {sidebarCollapsed ? <PanelLeftOpen className="h-[18px] w-[18px]" /> : <PanelLeftClose className="h-[18px] w-[18px]" />}
            </button>
            <div className="mx-1 h-7 w-px bg-border/80" aria-hidden />
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground">{t.brandSub}</div>
              <div className="truncate text-sm font-semibold">{current.label}</div>
            </div>

            <div ref={searchRef} className="relative ms-auto hidden w-48 md:block lg:w-64 xl:w-80">
              <label className="flex items-center gap-2 rounded-xl border border-border/70 bg-background/50 px-3 py-1.5 focus-within:border-accent/70 focus-within:ring-2 focus-within:ring-ring/20">
                <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                <input
                  ref={searchInputRef}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && searchResults[0]) goTo(searchResults[0].href);
                  }}
                  placeholder="Jump to a page…"
                  aria-label="Search pages"
                  aria-expanded={searchFocused && Boolean(search)}
                  className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground/70"
                />
                <kbd className="hidden rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground lg:block">Ctrl K</kbd>
              </label>
              <AnimatePresence>
                {searchFocused && search.trim() && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="glass-panel absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-2xl p-1.5"
                    role="listbox"
                    aria-label="Page results"
                  >
                    {searchResults.length ? (
                      searchResults.map((n) => (
                        <button
                          key={n.href}
                          type="button"
                          role="option"
                          aria-selected={false}
                          onClick={() => goTo(n.href)}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-muted"
                        >
                          <n.icon className="h-4 w-4 text-accent" />
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium">{n.short}</span>
                            <span className="block truncate text-xs text-muted-foreground">{n.desc}</span>
                          </span>
                        </button>
                      ))
                    ) : (
                      <p className="px-3 py-2 text-sm text-muted-foreground">No pages match “{search}”.</p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={readCurrentPage}
              aria-keyshortcuts="Alt+R"
              title={speaking ? 'Stop reading aloud (Alt+R)' : 'Read this page aloud (Alt+R)'}
              aria-label={speaking ? 'Stop reading page aloud' : 'Read page aloud'}
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-xl transition',
                speaking ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              {speaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => openA11y('desktop_topbar')}
              aria-label="Open accessibility center"
              title="Accessibility center"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              <Accessibility className="h-4 w-4" />
            </button>

            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                data-testid="button-profile-menu"
                className="flex items-center gap-2 rounded-full border border-border/70 bg-background/50 py-1 pe-2 ps-1 transition hover:border-accent/60"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                  {user?.name?.trim()?.[0]?.toUpperCase() ?? <UserRound className="h-4 w-4" />}
                </span>
                <span className="hidden max-w-[8rem] truncate text-xs font-medium lg:block">{user?.name ?? 'Guest'}</span>
                <ChevronDown className={cn('h-3.5 w-3.5 text-muted-foreground transition-transform', profileOpen && 'rotate-180')} />
              </button>
              <AnimatePresence>
                {profileOpen && user && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.97 }}
                    transition={{ duration: 0.16 }}
                    role="menu"
                    className="glass-panel absolute end-0 top-full z-40 mt-2 w-60 overflow-hidden rounded-2xl p-1.5"
                  >
                    <div className="rounded-xl px-3 py-2">
                      <div className="truncate text-sm font-medium">{user.name}</div>
                      <div className="truncate text-xs text-muted-foreground">{user.email}</div>
                    </div>
                    <Link
                      href="/settings"
                      role="menuitem"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition hover:bg-muted"
                    >
                      <Settings2 className="h-4 w-4 text-accent" /> Settings
                    </Link>
                    <Link
                      href="/portal"
                      role="menuitem"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition hover:bg-muted"
                    >
                      <Building2 className="h-4 w-4 text-accent" /> Committee portal
                    </Link>
                    <div className="my-1 h-px bg-border/80" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void logout()}
                      disabled={isSigningOut}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition hover:bg-muted disabled:opacity-50"
                    >
                      <LogOut className="h-4 w-4 text-accent" /> {isSigningOut ? 'Signing out…' : 'Sign out'}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Mobile glass header */}
        <header className="sticky top-0 z-40 px-3 pt-3 md:hidden">
          <div className="glass-dark flex items-center justify-between rounded-2xl px-3 py-2 text-sidebar-foreground">
            <Link href="/" className="flex items-center gap-2">
              <Crescent className="h-6 w-6 text-sidebar-primary" />
              <span className="font-display text-lg tracking-tight">Sakinah</span>
            </Link>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={readCurrentPage}
                aria-label={speaking ? 'Stop reading page aloud' : 'Read page aloud'}
                aria-keyshortcuts="Alt+R"
                title={speaking ? 'Stop reading (Alt+R)' : 'Read this page aloud (Alt+R)'}
                data-testid="button-read-aloud-mobile"
                className={cn(
                  'flex h-9 w-9 items-center justify-center rounded-full transition',
                  speaking ? 'bg-sidebar-primary text-sidebar-primary-foreground' : 'text-sidebar-foreground/80 hover:bg-white/10',
                )}
              >
                {speaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setMobileMenuOpen(true);
                }}
                aria-label="Open menu"
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-drawer"
                data-testid="button-open-menu-mobile"
                className="flex h-9 w-9 items-center justify-center rounded-full text-sidebar-foreground/85 transition hover:bg-white/10"
              >
                <Menu className="h-5 w-5" />
              </button>
            </div>
          </div>
        </header>

        {/* Main Content with smooth Framer Motion page transitions */}
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-5 pt-5 pb-28 focus:outline-none md:px-8 md:pt-6 md:pb-12 lg:px-8"
        >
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
      </div>

      {/* ---------------- Mobile glass drawer (all sections) ---------------- */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[75] md:hidden"
          >
            <button
              type="button"
              aria-label="Close menu"
              onClick={closeMobileMenu}
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            />
            <motion.aside
              id="mobile-drawer"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 420, damping: 36 }}
              className="glass-dark absolute inset-y-0 start-0 flex w-[86%] max-w-sm flex-col overflow-y-auto rounded-e-3xl p-5 text-sidebar-foreground"
              role="dialog"
              aria-modal="true"
              aria-label="Main menu"
            >
              <div className="flex items-center justify-between">
                <Link href="/" onClick={closeMobileMenu} className="flex items-center gap-2.5">
                  <Crescent className="h-7 w-7 text-sidebar-primary" />
                  <div>
                    <div className="font-display text-xl leading-none">Sakinah</div>
                    <div className="mt-1 text-[10px] uppercase tracking-[0.22em] opacity-60">{t.brandSub}</div>
                  </div>
                </Link>
                <button
                  type="button"
                  aria-label="Close menu"
                  onClick={closeMobileMenu}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-sidebar-foreground/80 transition hover:bg-white/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                <LiveClock lang={lang} variant="inline" />
              </div>

              <label className="mt-3 flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 focus-within:border-sidebar-primary/60">
                <Search className="h-4 w-4 shrink-0 text-sidebar-primary" aria-hidden />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && searchResults[0]) goTo(searchResults[0].href);
                  }}
                  placeholder="Search pages…"
                  aria-label="Search pages"
                  className="w-full bg-transparent text-sm outline-none placeholder:text-sidebar-foreground/50"
                />
              </label>

              <nav className="mt-4 flex flex-col gap-1" aria-label="All sections">
                {(search.trim() ? searchResults : navItems).map((n, i, arr) => {
                  const active = isActive(n.href);
                  const showHeading = !search.trim() && n.group !== arr[i - 1]?.group;
                  return (
                    <Fragment key={n.href}>
                      {showHeading && (
                        <div
                          className={cn(
                            'px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-[0.2em] opacity-45',
                            i === 0 && 'pt-0',
                          )}
                        >
                          {n.group === 'worship' ? 'Worship' : 'Community'}
                        </div>
                      )}
                      <Link
                        href={n.href}
                        onClick={closeMobileMenu}
                        aria-current={active ? 'page' : undefined}
                        data-testid={`drawer-nav-${n.href === '/' ? 'today' : n.href.slice(1)}`}
                        className={cn(
                          'flex items-center gap-3 rounded-xl px-3 py-3 text-[15px] transition',
                          active ? 'bg-white/10 text-sidebar-primary ring-1 ring-inset ring-white/10' : 'text-sidebar-foreground/80 hover:bg-white/5',
                        )}
                      >
                        <n.icon className="h-5 w-5 shrink-0" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{n.label}</span>
                          <span className="block truncate text-[11px] opacity-55">{n.desc}</span>
                        </span>
                        {active && <Check className="h-4 w-4" />}
                      </Link>
                    </Fragment>
                  );
                })}
                {search.trim() && !searchResults.length && (
                  <p className="px-3 py-4 text-sm opacity-70">No pages match “{search}”.</p>
                )}
              </nav>

              <div
                data-testid="drawer-reflection"
                className="mt-5 rounded-2xl border border-white/10 bg-white/[0.045] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-sidebar-primary/85">
                    <BookOpen className="h-3 w-3" /> Reflection
                  </span>
                  <button
                    type="button"
                    onClick={nextReflection}
                    data-testid="button-next-reflection-mobile"
                    aria-label="Show another reflection"
                    title="Show another reflection"
                    className="flex h-7 w-7 items-center justify-center rounded-full text-sidebar-foreground/60 transition hover:bg-white/10 hover:text-sidebar-foreground"
                  >
                    <RefreshCw className="h-3 w-3" />
                  </button>
                </div>
                {reflection.arabic && (
                  <p
                    key={`m-ar-${quoteIdx}`}
                    dir="rtl"
                    lang="ar"
                    className="rise mt-2 font-display text-[17px] leading-relaxed text-sidebar-foreground/95"
                  >
                    {reflection.arabic}
                  </p>
                )}
                <p key={`m-en-${quoteIdx}`} className="rise mt-1.5 text-[13px] leading-relaxed text-sidebar-foreground/85">
                  &ldquo;{reflection.text}&rdquo;
                </p>
                <p className="mt-2 text-[10px] uppercase tracking-[0.14em] text-sidebar-primary/75">{reflection.source}</p>
              </div>

              <div className="mt-5 border-t border-white/10 pt-4">
                <div className="px-1 pb-2 text-[11px] font-semibold uppercase tracking-[0.2em] opacity-45">Comfort &amp; access</div>
                <label className="flex items-center gap-2 rounded-xl px-2 py-2 text-[13px]">
                  <Globe className="h-4 w-4 shrink-0 text-sidebar-primary" />
                  <select
                    aria-label="Choose language"
                    value={lang}
                    onChange={(e) => {
                      const next = e.target.value as LangCode;
                      setLang(next);
                      trackEvent('language_changed', { language: next });
                    }}
                    data-testid="select-language-mobile"
                    className="w-full cursor-pointer bg-transparent text-[13px] outline-none"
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
                  onClick={() => openSign('mobile_drawer')}
                  data-testid="button-open-sign-mobile"
                  className="flex w-full items-center gap-2.5 rounded-xl px-2 py-2.5 text-[13px] text-sidebar-foreground/85 transition hover:bg-white/8"
                >
                  <Hand className="h-4 w-4 text-sidebar-primary" /> <span>{t.signLanguage}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openA11y('mobile_drawer')}
                  data-testid="button-open-a11y-mobile"
                  className="flex w-full items-center gap-2.5 rounded-xl px-2 py-2.5 text-[13px] text-sidebar-foreground/85 transition hover:bg-white/8"
                >
                  <Accessibility className="h-4 w-4 text-sidebar-primary" /> <span>{t.a11yCenter}</span>
                </button>
              </div>

              {user && (
                <div className="mt-auto space-y-2 pt-5">
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
                    <div className="truncate text-sm font-medium">{user.name}</div>
                    <div className="mt-0.5 truncate text-[11px] opacity-65">{user.email}</div>
                    <button
                      type="button"
                      onClick={() => void logout()}
                      disabled={isSigningOut}
                      data-testid="button-signout-mobile"
                      className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium transition hover:bg-white/10 disabled:opacity-50"
                    >
                      <LogOut className="h-3.5 w-3.5 text-sidebar-primary" />
                      {isSigningOut ? 'Signing out…' : 'Sign out'}
                    </button>
                  </div>
                </div>
              )}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ---------------- Mobile floating glass tab bar ---------------- */}
      <nav
        aria-label="Primary mobile navigation"
        className="glass-dark fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 z-50 w-[calc(100%-2.5rem)] max-w-[330px] -translate-x-1/2 rounded-full px-2.5 py-1.5 text-sidebar-foreground md:hidden"
      >
        <div className="grid grid-cols-5 items-center">
          {mobileItems.map((n) => {
            const active = isActive(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-label={n.label}
                aria-current={active ? 'page' : undefined}
                data-testid={`mobile-nav-${n.href === '/' ? 'today' : n.href.slice(1)}`}
                className="relative flex select-none flex-col items-center justify-center py-1 focus:outline-none"
              >
                <motion.div
                  whileTap={{ scale: 0.86 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                  className="relative flex flex-col items-center px-3.5 py-0.5"
                >
                  {active && (
                    <motion.span
                      layoutId="mobile-nav-pill"
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-white/12 ring-1 ring-inset ring-white/10"
                      aria-hidden
                    />
                  )}
                  <n.icon
                    className={cn(
                      'relative transition-colors',
                      active ? 'text-sidebar-primary drop-shadow-[0_0_8px_rgba(232,148,74,0.55)]' : 'text-sidebar-foreground/70',
                    )}
                    size={20}
                    strokeWidth={active ? 2.4 : 1.8}
                  />
                  <span
                    className={cn(
                      'relative mt-0.5 text-[9px] leading-none tracking-wide transition-colors',
                      active ? 'font-medium text-sidebar-primary' : 'text-sidebar-foreground/70',
                    )}
                  >
                    {n.short}
                  </span>
                </motion.div>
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

function SideUtility({
  icon: Icon,
  label,
  title,
  testId,
  onClick,
  compact,
  active,
}: {
  icon: typeof Hand;
  label: string;
  title: string;
  testId: string;
  onClick: () => void;
  compact: boolean;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      aria-label={title}
      title={title}
      aria-pressed={active}
      className={cn(
        'flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl text-[9.5px] leading-none text-sidebar-foreground/75 transition hover:bg-white/10 hover:text-sidebar-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ring',
        compact ? 'h-9 w-full' : 'px-1 py-2',
        active && 'bg-white/10 text-sidebar-primary',
      )}
    >
      <Icon className="h-[18px] w-[18px] text-sidebar-primary" />
      {!compact && <span className="w-full truncate text-center">{label}</span>}
    </button>
  );
}

function LiveClock({ lang, variant = 'card' }: { lang: LangCode; variant?: 'card' | 'inline' }) {
  const now = useNow();
  const locale = LOCALES[lang] ?? 'en-GB';
  const time = now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const date = now.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
  let hijri: string;
  try {
    hijri = new Intl.DateTimeFormat(`${locale}-u-ca-islamic-umalqura`, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(now);
  } catch {
    hijri = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(now);
  }

  if (variant === 'inline') {
    return (
      <div className="flex items-center gap-2 text-[11px]" aria-live="off">
        <Clock className="h-3.5 w-3.5 shrink-0 text-sidebar-primary" />
        <span className="font-medium tabular-nums text-sidebar-foreground">{time}</span>
        <span className="opacity-40" aria-hidden>·</span>
        <span className="min-w-0 truncate opacity-70">{date}</span>
      </div>
    );
  }

  return (
    <div aria-live="off">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-display text-[22px] leading-none tabular-nums tracking-tight">{time}</span>
        <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] opacity-55">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sidebar-primary/70" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-sidebar-primary" />
          </span>
          Live
        </span>
      </div>
      <div className="mt-1 truncate text-[11px] opacity-70">{date}</div>
      <div className="mt-0.5 truncate text-[11px] text-sidebar-primary/90" title="Hijri calendar date">
        {hijri}
      </div>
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

export function PageHead({ eyebrow, title, sub, action }: { eyebrow: string; title: string; sub?: string; action?: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="mb-8 flex flex-col gap-4 md:mb-10 md:flex-row md:items-end md:justify-between"
    >
      <div>
        <div className="text-[11px] uppercase tracking-[0.3em] text-accent font-medium">{eyebrow}</div>
        <h1 className="font-display text-4xl md:text-5xl mt-2 text-balance">{title}</h1>
        {sub && <p className="text-muted-foreground mt-3 max-w-xl">{sub}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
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
