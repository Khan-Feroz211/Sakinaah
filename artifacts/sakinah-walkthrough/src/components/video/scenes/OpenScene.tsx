import { motion } from 'framer-motion';
import { useState } from 'react';
import { useSceneTimer } from '@/lib/video';
import { PRAYERS, sceneMotion } from '../ui';

const p = PRAYERS.fajr;
export function OpenScene() {
  const [ph, setPh] = useState(0);
  useSceneTimer([{ time: 2300, callback: () => setPh(1) }, { time: 3500, callback: () => setPh(2) }]);
  return (
    <motion.div {...sceneMotion} className="absolute inset-0 flex flex-col justify-center" style={{ paddingLeft: '9vw' }}>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="uppercase tracking-[0.5em]" style={{ color: p.accent, fontSize: '1vw' }}>Ramadan Companion · Web & Mobile</motion.div>
      <div className="flex items-end gap-[3vw]">
        <h1 className="serif flex" style={{ fontSize: '13vw', lineHeight: 1, color: p.ink, margin: 0 }}>
          {'Sakinah'.split('').map((c, i) => (
            <motion.span key={i} initial={{ opacity: 0, y: '0.5em' }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 + i * 0.09, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>{c}</motion.span>
          ))}
        </h1>
        <motion.span className="arabic" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 0.85, x: 0 }} transition={{ delay: 1.4, duration: 1 }} style={{ fontSize: '6vw', color: p.accent, paddingBottom: '2vw' }}>سكينة</motion.span>
      </div>
      <motion.p animate={{ opacity: ph >= 1 ? 1 : 0, y: ph >= 1 ? 0 : 20 }} transition={{ duration: 0.8 }} style={{ color: p.ink, fontSize: '2.4vw', margin: 0, maxWidth: '55vw', fontWeight: 300 }}>
        A Ramadan companion that <span className="serif italic" style={{ color: p.accent, fontSize: '2.9vw' }}>breathes with the day.</span>
      </motion.p>
      <motion.div animate={{ opacity: ph >= 2 ? 1 : 0 }} className="mono" style={{ marginTop: '2vw', color: p.ink, opacity: 0.7, fontSize: '1vw' }}>
        FAJR 04:52 · DHUHR 12:31 · ASR 16:04 · MAGHRIB 19:12 · ISHA 20:38
      </motion.div>
    </motion.div>
  );
}
