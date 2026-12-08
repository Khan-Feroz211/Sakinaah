import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { useSceneTimer } from '@/lib/video';
import { PRAYERS, PRAYER_ORDER, Sky, Crescent, sceneMotion } from '../ui';

export function PrayerScene() {
  const [i, setI] = useState(0);
  useSceneTimer([1050, 2100, 3150, 4200].map((t, k) => ({ time: t, callback: () => setI(k + 1) })));
  const key = PRAYER_ORDER[i];
  const p = PRAYERS[key];
  const light = key === 'dhuhr' || key === 'asr';
  const card = light ? 'rgba(255,252,244,0.72)' : 'rgba(16,20,48,0.62)';
  return (
    <motion.div {...sceneMotion} className="absolute inset-0">
      <AnimatePresence><motion.div key={key} className="absolute inset-0"><Sky prayer={key} orbX={60 + i * 6} /></motion.div></AnimatePresence>
      <div className="absolute" style={{ left: '6vw', top: '9vw' }}>
        <div className="uppercase tracking-[0.3em]" style={{ color: p.ink, fontSize: '1vw', opacity: 0.8 }}>01 · The whole website changes with the prayer</div>
        <AnimatePresence mode="popLayout">
          <motion.div key={key} initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -60 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
            <div className="serif" style={{ fontSize: '12vw', lineHeight: 1, color: p.ink }}>{p.name}</div>
            <div className="flex items-baseline gap-[1.5vw]" style={{ color: p.ink }}>
              <span className="arabic" style={{ fontSize: '4vw', color: p.accent }}>{p.arabic}</span>
              <span className="serif italic" style={{ fontSize: '2.6vw' }}>{p.label}</span>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
      <motion.div className="absolute rounded-[1.4vw] overflow-hidden flex" animate={{ backgroundColor: card }} transition={{ duration: 0.8 }}
        style={{ right: '5vw', top: '8vw', width: '44vw', height: '28vw', border: '1px solid rgba(255,255,255,0.25)', boxShadow: '0 2vw 5vw rgba(0,0,0,0.25)' }}>
        <motion.div animate={{ backgroundColor: p.top }} transition={{ duration: 0.8 }} style={{ width: '10vw', padding: '1.4vw' }} className="flex flex-col gap-[1vw]">
          <div className="flex items-center gap-[0.5vw]"><Crescent size="1.4vw" color={p.accent} /><span className="serif" style={{ color: '#fff7ea', fontSize: '1.3vw' }}>Sakinah</span></div>
          {['Today', 'Fasting', 'Prayers', 'Qibla', 'Masjids', 'Library'].map((t, k) => (
            <motion.div key={t} animate={{ backgroundColor: k === 0 ? p.accent : 'rgba(0,0,0,0)' }} className="rounded-md px-[0.6vw] py-[0.3vw]" style={{ color: k === 0 ? '#14193a' : '#fff7ea', fontSize: '0.85vw' }}>{t}</motion.div>
          ))}
        </motion.div>
        <div className="flex-1 p-[1.5vw] flex flex-col gap-[1vw]">
          <motion.div animate={{ background: `linear-gradient(120deg, ${p.top}, ${p.bottom})` }} transition={{ duration: 0.8 }} className="rounded-[0.8vw] p-[1.2vw] relative overflow-hidden" style={{ height: '11vw' }}>
            <div style={{ color: '#fff7ea', fontSize: '0.8vw', opacity: 0.85 }}>NEXT PRAYER</div>
            <div className="serif" style={{ color: '#fff7ea', fontSize: '2.6vw' }}>{PRAYERS[PRAYER_ORDER[(i + 1) % 5]].name} in 2h 14m</div>
            <motion.div className="absolute rounded-full" animate={{ backgroundColor: p.orb, top: `${p.orbY * 0.8}%` }} style={{ right: '2vw', width: '3vw', height: '3vw' }} />
          </motion.div>
          <div className="flex gap-[0.8vw]">
            {['Fast · Day 17', 'Check-ins 4/5', 'Qaza 2'].map((t) => (
              <motion.div key={t} animate={{ borderColor: p.accent, color: light ? '#16234a' : '#f6efe4' }} className="flex-1 rounded-[0.6vw] p-[0.8vw]" style={{ border: '1px solid', fontSize: '0.9vw' }}>{t}</motion.div>
            ))}
          </div>
          <div className="flex gap-[0.4vw] mt-auto">
            {['Auto', ...PRAYER_ORDER.map((k) => PRAYERS[k].name)].map((t, k) => (
              <motion.span key={t} animate={{ backgroundColor: k === i + 1 ? p.accent : 'rgba(127,127,127,0.18)', color: k === i + 1 ? '#14193a' : (light ? '#16234a' : '#f6efe4') }} className="rounded-full px-[0.7vw] py-[0.25vw]" style={{ fontSize: '0.8vw' }}>{t}</motion.span>
            ))}
          </div>
        </div>
      </motion.div>
      <div className="absolute flex gap-[0.6vw]" style={{ right: '5vw', bottom: '6vw' }}>
        {PRAYER_ORDER.map((k, n) => <motion.div key={k} animate={{ width: n === i ? '5vw' : '1.2vw', backgroundColor: n <= i ? p.accent : 'rgba(255,255,255,0.35)' }} className="h-[0.35vw] rounded-full" />)}
      </div>
    </motion.div>
  );
}
