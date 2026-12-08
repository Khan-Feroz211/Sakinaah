import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Hand, X, ExternalLink, Sparkles, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

type SignSystem = 'ASL' | 'BSL' | 'ISL';

interface SignCard {
  id: string;
  term: string;
  arabic: string;
  handshape: string;
  motionSteps: string[];
  visualCue: string;
  videoSearch: string;
}

const ISLAMIC_SIGNS: SignCard[] = [
  {
    id: 'adhan',
    term: 'Adhan (Call to Prayer)',
    arabic: 'الأذان',
    handshape: 'Open palms lifted near both ears, then sweeping forward gently.',
    motionSteps: [
      'Raise both open palms beside your ears (Allahu Akbar / Takbir cue).',
      'Bring palms forward together as an invitation to gather for prayer.',
    ],
    visualCue: 'Paired with Sakinah amber screen-flash when prayer time begins.',
    videoSearch: 'https://www.youtube.com/results?search_query=adhan+islamic+sign+language+deaf+muslim',
  },
  {
    id: 'salah',
    term: 'Salah / Namaz (Prayer)',
    arabic: 'الصلاة',
    handshape: 'Both hands palms together at chest, then gently bowing forward.',
    motionSteps: [
      'Place right hand gently over left near the chest (Qiyam stance).',
      'Tilt both flat hands smoothly downward to sign Ruku & Sujood.',
    ],
    visualCue: 'Use for Fajr, Dhuhr, Asr, Maghrib, and Isha reminders.',
    videoSearch: 'https://www.youtube.com/results?search_query=salah+prayer+islamic+sign+language+asl+bsl',
  },
  {
    id: 'fasting',
    term: 'Sawm / Ramadan Fasting',
    arabic: 'الصيام',
    handshape: 'Index & thumb pinch gently moving across lips from left to right.',
    motionSteps: [
      'Bring pinched fingers near lips to indicate abstaining from food & drink.',
      'Draw a smooth crescent arc in the air with your index finger for Ramadan.',
    ],
    visualCue: 'Shown alongside Suhoor & Iftar countdown alerts.',
    videoSearch: 'https://www.youtube.com/results?search_query=ramadan+fasting+sign+language+islamic+asl',
  },
  {
    id: 'quran',
    term: 'Quran Recitation',
    arabic: 'القرآن',
    handshape: 'Both palms held open side-by-side like an open book.',
    motionSteps: [
      'Open both flat hands upward side by side (the Mushaf / Book).',
      'Lift hands slightly toward chest to convey reverence and reading.',
    ],
    visualCue: 'All Quran surahs in Sakinah include synced Arabic + English captions.',
    videoSearch: 'https://www.youtube.com/results?search_query=quran+sign+language+deaf+muslims+translation',
  },
  {
    id: 'qibla',
    term: 'Qibla (Direction of Makkah)',
    arabic: 'القبلة',
    handshape: 'Index finger pointing forward along the compass bearing.',
    motionSteps: [
      'Form a cube shape briefly with both hands (Kaaba).',
      'Point steadily in the compass arrow direction shown on the Prayers page.',
    ],
    visualCue: 'Compass needle aligns visually with live GPS bearing.',
    videoSearch: 'https://www.youtube.com/results?search_query=qibla+kaaba+islamic+sign+language',
  },
  {
    id: 'salam',
    term: 'Assalamu Alaikum (Peace)',
    arabic: 'السلام عليكم',
    handshape: 'Flat right hand touching forehead lightly, moving outward in a calm arc.',
    motionSteps: [
      'Bring fingertips gently near forehead.',
      'Sweep hand outward and open to share peace with others.',
    ],
    visualCue: 'Universal greeting across Deaf Muslim communities.',
    videoSearch: 'https://www.youtube.com/results?search_query=assalamu+alaikum+sign+language+islamic',
  },
];

export function SignLanguageModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [system, setSystem] = useState<SignSystem>('ASL');
  const [activeId, setActiveId] = useState<string>(ISLAMIC_SIGNS[0].id);
  const current = ISLAMIC_SIGNS.find((s) => s.id === activeId) ?? ISLAMIC_SIGNS[0];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[85] flex items-end md:items-center justify-center bg-black/55 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sign-language-title"
        >
          <motion.div
            initial={{ y: 30, opacity: 0, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 20, opacity: 0, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-3xl border border-card-border bg-card p-6 shadow-2xl max-h-[88dvh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-accent font-semibold">
                  <Hand className="h-3.5 w-3.5" /> Deaf &amp; Hard-of-Hearing Companion
                </div>
                <h2 id="sign-language-title" className="font-display text-2xl mt-1">
                  Islamic Sign Language Guide
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close Sign Language Guide"
                onClick={onClose}
                className="rounded-full p-2 hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Sign System Selector */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {(['ASL', 'BSL', 'ISL'] as SignSystem[]).map((sys) => (
                <button
                  key={sys}
                  type="button"
                  onClick={() => setSystem(sys)}
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs font-medium transition',
                    system === sys
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'border-border hover:border-accent',
                  )}
                >
                  {sys === 'ASL' ? 'ASL (American)' : sys === 'BSL' ? 'BSL (British)' : 'ISL (International)'}
                </button>
              ))}
            </div>

            {/* Sign Selector Chips */}
            <div className="mt-4 flex flex-wrap gap-2">
              {ISLAMIC_SIGNS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveId(s.id)}
                  className={cn(
                    'rounded-xl border px-3 py-1.5 text-xs font-medium transition',
                    activeId === s.id
                      ? 'border-accent bg-accent/15 text-foreground'
                      : 'border-border bg-background/60 text-muted-foreground hover:border-accent/60',
                  )}
                >
                  {s.term}
                </button>
              ))}
            </div>

            {/* Active Animated Visual Sign Card */}
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-5 rounded-2xl twilight p-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-[10px] uppercase tracking-[0.2em] text-sidebar-primary">
                    {system} Visual Sign Cue
                  </div>
                  <h3 className="font-display text-2xl mt-1">{current.term}</h3>
                </div>
                <span className="font-arabic text-2xl text-sidebar-primary">{current.arabic}</span>
              </div>

              {/* Animated Visual Gesture Indicator */}
              <div className="mt-4 flex items-center gap-4 rounded-xl bg-black/20 p-4 border border-white/10">
                <motion.div
                  animate={{ y: [0, -6, 0], rotate: [-4, 6, -4] }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-sidebar-primary/20 border border-sidebar-primary/40 text-sidebar-primary"
                >
                  <Hand className="h-7 w-7" />
                </motion.div>
                <div className="text-xs leading-relaxed">
                  <div className="font-semibold text-sidebar-primary mb-1">Handshape &amp; Position</div>
                  <p className="opacity-90">{current.handshape}</p>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                {current.motionSteps.map((step, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-xs opacity-90">
                    <CheckCircle2 className="h-3.5 w-3.5 text-sidebar-primary shrink-0 mt-0.5" />
                    <span>{step}</span>
                  </div>
                ))}
              </div>

              <div className="mt-4 pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 opacity-80">
                  <Sparkles className="h-3.5 w-3.5 text-sidebar-primary" />
                  {current.visualCue}
                </span>
                <a
                  href={current.videoSearch}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-sidebar-primary px-3.5 py-1.5 font-medium text-sidebar-primary-foreground"
                >
                  Watch Sign Video <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
