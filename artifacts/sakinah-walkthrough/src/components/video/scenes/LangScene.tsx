import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';
import { useSceneTimer } from '@/lib/video';
import { PRAYERS, Kicker, Crescent, sceneMotion } from '../ui';

const p = PRAYERS.isha;
const L = [
  { code: 'EN', name: 'English', hi: 'Ramadan Mubarak', nav: ['Today', 'Prayers', 'Qibla', 'Masjids'], rtl: false, cls: 'serif' },
  { code: 'AR', name: 'العربية', hi: 'رمضان مبارك', nav: ['اليوم', 'الصلاة', 'القبلة', 'المساجد'], rtl: true, cls: 'arabic' },
  { code: 'UR', name: 'اردو', hi: 'رمضان مبارک', nav: ['آج', 'نماز', 'قبلہ', 'مساجد'], rtl: true, cls: 'urdu' },
  { code: 'TR', name: 'Türkçe', hi: 'Hayırlı Ramazanlar', nav: ['Bugün', 'Namaz', 'Kıble', 'Camiler'], rtl: false, cls: 'serif' },
  { code: 'MS', name: 'Bahasa Melayu', hi: 'Selamat Berpuasa', nav: ['Hari Ini', 'Solat', 'Kiblat', 'Masjid'], rtl: false, cls: 'serif' },
  { code: 'FR', name: 'Français', hi: 'Ramadan Moubarak', nav: ["Aujourd'hui", 'Prières', 'Qibla', 'Mosquées'], rtl: false, cls: 'serif' },
];
export function LangScene() {
  const [i, setI] = useState(0);
  useSceneTimer([650, 1300, 1950, 2600, 3250].map((t, k) => ({ time: t, callback: () => setI(k + 1) })));
  const l = L[i];
  return (
    <motion.div {...sceneMotion} className="absolute inset-0">
      <div className="absolute" style={{ left: '6vw', top: '3.5vw' }}><Kicker n="06" color={p.accent}>6 languages · automatic RTL</Kicker></div>
      <motion.div layout className="absolute flex overflow-hidden rounded-[1.4vw] glass" style={{ left: '6vw', right: '6vw', top: '7.5vw', bottom: '5vw', flexDirection: l.rtl ? 'row-reverse' : 'row' }} transition={{ type: 'spring', stiffness: 120, damping: 20 }}>
        <motion.div layout className="flex flex-col gap-[1vw] p-[2vw]" style={{ width: '18vw', background: 'rgba(11,16,41,0.7)', direction: l.rtl ? 'rtl' : 'ltr' }}>
          <div className="flex items-center gap-[0.6vw]"><Crescent size="1.8vw" /><span className="serif" style={{ color: '#f6efe4', fontSize: '1.8vw' }}>Sakinah</span></div>
          {l.nav.map((n, k) => <div key={n + k} className={`${l.cls} rounded-[0.5vw] px-[0.8vw] py-[0.4vw]`} style={{ fontSize: '1.3vw', color: k === 0 ? '#14193a' : '#f6efe4', background: k === 0 ? p.accent : 'transparent' }}>{n}</div>)}
          <div className="mt-auto flex flex-col gap-[0.3vw]">
            {L.map((x, k) => <motion.div key={x.code} animate={{ opacity: k === i ? 1 : 0.4, x: k === i ? (l.rtl ? -6 : 6) : 0 }} className="flex justify-between" style={{ fontSize: '0.9vw', color: k === i ? p.accent : '#c3c7e6' }}><span>{x.name}</span><span className="mono">{x.code}</span></motion.div>)}
          </div>
        </motion.div>
        <div className="flex-1 flex flex-col justify-center px-[4vw]" style={{ direction: l.rtl ? 'rtl' : 'ltr' }}>
          <div className="mono" style={{ color: p.accent, fontSize: '1vw' }}>{l.rtl ? 'dir="rtl" · layout mirrored' : 'dir="ltr"'}</div>
          <AnimatePresence mode="popLayout">
            <motion.div key={l.code} className={l.cls} initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -50 }} transition={{ duration: 0.4 }} style={{ color: '#f6efe4', fontSize: l.cls === 'urdu' ? '5vw' : '7vw', lineHeight: 1.5 }}>{l.hi}</motion.div>
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}
