import { useState, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MoonStar,
  ShieldCheck,
  Sparkles,
  User,
  Loader2,
  Sun,
  Sunset,
  Moon,
} from 'lucide-react';
import { Crescent, inputCls } from '@/components/shell';
import { extractAuthError, useAuth } from '@/lib/auth';
import { usePrayerTheme, type PrayerPhase } from '@/lib/prayer-theme';
import { cn } from '@/lib/utils';

type AuthMode = 'login' | 'register';

export default function AuthPage() {
  const { login, register } = useAuth();
  const { phase, phaseOverride, setPhaseOverride, sky } = usePrayerTheme();
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (mode === 'register') {
      const trimmedName = name.trim();
      if (trimmedName.length < 2) {
        setError('Please enter your full name (at least 2 characters).');
        return;
      }
      if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        setError('Please enter a valid email address.');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      const strength = calculatePasswordStrength(password);
      if (strength < 2) {
        setError('Password is too weak. Use a mix of uppercase, lowercase, numbers, and special characters.');
        return;
      }
    } else {
      if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        setError('Please enter a valid email address.');
        return;
      }
      if (!password) {
        setError('Please enter your password.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        await register({ name: name.trim(), email: trimmedEmail, password });
      } else {
        await login({ email: trimmedEmail, password });
      }
    } catch (err) {
      setError(
        extractAuthError(
          err,
          mode === 'register'
            ? 'Could not create your account. Please try again.'
            : 'Invalid email or password.',
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Password strength calculation (0-4)
  const calculatePasswordStrength = (pwd: string): number => {
    if (pwd.length === 0) return 0;
    
    let strength = 0;
    
    // Length check (0-2 points)
    if (pwd.length >= 8) strength += 1;
    if (pwd.length >= 12) strength += 1;
    
    // Character variety (0-2 points)
    if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) strength += 1; // Mixed case
    if (/\d/.test(pwd)) strength += 0.5; // Has number
    if (/[^a-zA-Z0-9]/.test(pwd)) strength += 0.5; // Has special char
    
    return Math.min(4, Math.floor(strength));
  };
  
  const pwStrength = calculatePasswordStrength(password);
  const pwStrengthLabel = 
    pwStrength === 0 ? '' :
    pwStrength === 1 ? 'Weak' :
    pwStrength === 2 ? 'Fair' :
    pwStrength === 3 ? 'Good' :
    'Strong';

  return (
    <div className="min-h-[100dvh] bg-background lattice flex flex-col items-center justify-center p-4 md:p-8 relative overflow-hidden">
      {/* Subtle Ambient Prayer-Time Glow */}
      <motion.div
        animate={{ background: sky.gradient }}
        transition={{ duration: 1 }}
        className="pointer-events-none absolute -top-40 -right-40 h-96 w-96 rounded-full opacity-15 blur-3xl"
      />
      <motion.div
        animate={{ background: sky.gradient }}
        transition={{ duration: 1 }}
        className="pointer-events-none absolute -bottom-40 -left-40 h-96 w-96 rounded-full opacity-15 blur-3xl"
      />

      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-4xl grid md:grid-cols-12 rounded-3xl overflow-hidden border border-card-border bg-card shadow-2xl"
      >
        {/* Left Animated Prayer-Time Sanctuary Panel */}
        <motion.div
          animate={{ background: sky.gradient }}
          transition={{ duration: 0.9 }}
          className="md:col-span-5 p-8 md:p-10 flex flex-col justify-between relative overflow-hidden text-white"
        >
          {/* Twinkling Starfield */}
          <motion.div
            animate={{ opacity: sky.showStars ? 0.85 : 0 }}
            transition={{ duration: 0.8 }}
            className="pointer-events-none absolute inset-0"
            aria-hidden
          >
            {[
              { top: '12%', left: '78%', size: 2.5 },
              { top: '26%', left: '88%', size: 2 },
              { top: '42%', left: '74%', size: 3 },
              { top: '65%', left: '84%', size: 2 },
            ].map((st, i) => (
              <motion.span
                key={i}
                animate={{ opacity: [0.3, 1, 0.3], scale: [0.9, 1.25, 0.9] }}
                transition={{ duration: 2.6 + i * 0.4, repeat: Infinity }}
                style={{ top: st.top, left: st.left, width: st.size, height: st.size }}
                className="absolute rounded-full bg-white"
              />
            ))}
          </motion.div>

          {/* Floating Celestial Orb */}
          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute right-6 top-8 opacity-35"
            style={{ color: sky.accentColor }}
            aria-hidden
          >
            {sky.orbType === 'moon' ? (
              <Moon className="h-14 w-14" />
            ) : phase === 'maghrib' ? (
              <Sunset className="h-14 w-14" />
            ) : (
              <Sun className="h-14 w-14" />
            )}
          </motion.div>

          <div className="relative z-10">
            <motion.div
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.12 }}
              className="flex items-center gap-3"
            >
              <motion.div
                animate={{ rotate: [0, 6, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
              >
                <Crescent className="h-9 w-9 text-sidebar-primary" />
              </motion.div>
              <div>
                <div className="font-display text-2xl leading-none">Sakinah</div>
                <div className="text-[10px] uppercase tracking-[0.25em] opacity-75 mt-1">
                  Ramadan Companion
                </div>
              </div>
            </motion.div>

            <AnimatePresence mode="wait">
              <motion.div
                key={mode}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3 }}
              >
                <h1 className="font-display text-3xl md:text-4xl mt-8 leading-tight">
                  {mode === 'login'
                    ? 'Your quiet space for Ramadan worship.'
                    : 'Start your peaceful Ramadan journey.'}
                </h1>
                <p className="text-sm opacity-85 mt-4 leading-relaxed">
                  {mode === 'login'
                    ? 'Track your fasts with compassion, keep prayer check-ins synced between web and mobile, and stay connected to verified local masjids.'
                    : 'Create your private Sakinah sanctuary with live prayer-time skies, real-time GPS Qibla, Sign Language access, and 6 languages.'}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="relative z-10 mt-8 space-y-3 border-t border-white/15 pt-5 text-xs">
            {[
              { icon: MoonStar, text: 'Personal 30-day fasting & Qaza companion' },
              { icon: Sparkles, text: 'Live prayer-time sky & Travel Qasr mode' },
              { icon: ShieldCheck, text: 'Private account synced across web & mobile' },
            ].map((item, idx) => (
              <motion.div
                key={item.text}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 0.92, x: 0 }}
                transition={{ delay: 0.2 + idx * 0.08 }}
                className="flex items-center gap-2.5"
              >
                <item.icon className="h-4 w-4 text-sidebar-primary shrink-0" />
                <span>{item.text}</span>
              </motion.div>
            ))}

            {/* Quick Sky Phase Preview Bar right on Auth screen */}
            <div className="pt-3 flex flex-wrap gap-1">
              {(['auto', 'fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as (PrayerPhase | 'auto')[]).map((ph) => (
                <button
                  key={ph}
                  type="button"
                  onClick={() => setPhaseOverride(ph)}
                  className={cn(
                    'rounded-full px-2 py-0.5 text-[10px] capitalize transition',
                    phaseOverride === ph ? 'bg-white text-slate-900 font-medium' : 'bg-white/15 text-white/80 hover:bg-white/25',
                  )}
                >
                  {ph === 'auto' ? 'Auto' : ph}
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Right Animated Form Panel */}
        <div className="md:col-span-7 p-7 md:p-10 flex flex-col justify-center">
          {/* Spring-Animated Segmented Mode Switch */}
          <div className="relative grid grid-cols-2 rounded-2xl bg-muted p-1 mb-7" role="tablist">
            {(['login', 'register'] as AuthMode[]).map((tabMode) => {
              const active = mode === tabMode;
              return (
                <button
                  key={tabMode}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => switchMode(tabMode)}
                  data-testid={`auth-tab-${tabMode}`}
                  className={cn(
                    'relative z-10 rounded-xl py-2.5 text-sm font-medium transition-colors',
                    active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="auth-mode-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded-xl bg-card shadow-sm"
                    />
                  )}
                  {tabMode === 'login' ? 'Sign In' : 'Create Account'}
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={mode}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="mb-6"
            >
              <h2 className="font-display text-2xl md:text-3xl">
                {mode === 'login' ? 'Welcome back' : 'Begin your Sakinah account'}
              </h2>
              <p className="text-sm text-muted-foreground mt-1.5">
                {mode === 'login'
                  ? 'Sign in to your private Sakinah account to continue your Ramadan journey on any device.'
                  : 'Create a private account to keep fasting logs, prayer check-ins, and preferences synced everywhere.'}
              </p>
            </motion.div>
          </AnimatePresence>

          <p className="mb-5 rounded-xl border border-accent/30 bg-accent/10 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
            Your account is protected with a server-side password hash and an HTTP-only session cookie. Worship data is
            private to your account.
          </p>

          <AnimatePresence mode="wait">
            {error && (
              <motion.div
                key={error}
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4 }}
                role="alert"
                data-testid="auth-error"
                className="mb-5 flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <AnimatePresence initial={false}>
              {mode === 'register' && (
                <motion.label
                  key="name-field"
                  initial={{ opacity: 0, height: 0, y: -8 }}
                  animate={{ opacity: 1, height: 'auto', y: 0 }}
                  exit={{ opacity: 0, height: 0, y: -8 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="block overflow-hidden"
                >
                  <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                    Full name
                  </span>
                  <div className="relative mt-1.5">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input
                      type="text"
                      autoComplete="name"
                      placeholder="e.g. Amina Rahman"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      data-testid="input-auth-name"
                      className={cn(inputCls, 'pl-10')}
                    />
                  </div>
                </motion.label>
              )}
            </AnimatePresence>

            <label className="block">
              <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                Email address
              </span>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  data-testid="input-auth-email"
                  className={cn(inputCls, 'pl-10')}
                />
              </div>
            </label>

            <label className="block">
              <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                Password
              </span>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  data-testid="input-auth-password"
                  className={cn(inputCls, 'pl-10 pr-10')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {mode === 'register' && password.length > 0 && (
                <div className="mt-2 space-y-1.5">
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((bar) => (
                      <motion.div
                        key={bar}
                        animate={{
                          backgroundColor:
                            pwStrength >= bar
                              ? pwStrength >= 4
                                ? 'hsl(152 60% 42%)' // Strong - green
                                : pwStrength >= 3
                                ? 'hsl(142 50% 45%)' // Good - lighter green
                                : pwStrength >= 2
                                ? 'hsl(28 84% 58%)' // Fair - orange
                                : 'hsl(0 70% 50%)' // Weak - red
                              : 'hsl(var(--muted))',
                        }}
                        className="h-1.5 rounded-full transition-colors"
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="block text-xs text-muted-foreground">
                      Password strength: <span className={cn(
                        "font-medium",
                        pwStrength >= 4 ? "text-green-600 dark:text-green-500" :
                        pwStrength >= 3 ? "text-green-600 dark:text-green-500" :
                        pwStrength >= 2 ? "text-orange-500" :
                        "text-red-500"
                      )}>{pwStrengthLabel}</span>
                    </span>
                  </div>
                  <span className="block text-xs text-muted-foreground">
                    Use at least 8 characters with uppercase, lowercase, numbers, and special characters.
                  </span>
                </div>
              )}
            </label>

            <motion.button
              type="submit"
              disabled={submitting}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.97 }}
              data-testid="button-auth-submit"
              className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-medium text-primary-foreground shadow-sm transition hover:opacity-95 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{mode === 'login' ? 'Signing in...' : 'Creating account...'}</span>
                </>
              ) : (
                <>
                  <span>{mode === 'login' ? 'Sign in to Sakinah' : 'Create Sakinah account'}</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </motion.button>
          </form>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            {mode === 'login' ? (
              <>
                New to Sakinah?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="font-medium text-foreground underline underline-offset-4 hover:text-accent transition"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-medium text-foreground underline underline-offset-4 hover:text-accent transition"
                >
                  Sign in instead
                </button>
              </>
            )}
          </p>
        </div>
      </motion.div>
    </div>
  );
}
