import { motion, AnimatePresence } from 'framer-motion';
import { useState } from 'react';
import { useSceneTimer } from '@/lib/video';
import { Plane } from 'lucide-react';
import { PRAYERS, Kicker, Headline, Glass, sceneMotion } from '../ui';

const p = PRAYERS.asr;
export function QasrScene() {
  const [ph, setPh] = useState(0);
  useSceneTimer([{ time: 800, callback: () => setPh(1) }, { time: 1300, callback: () => setPh(2) }, { time: 1700, callback: () => setPh(3) }, { time: 2100, callback: () => setPh(4) }, { time: 2900, callback: () => setPh(5) }]);
  return (
    <motion.div {...sceneMotion} className="absolute inset-0">
      <div className="absolute flex flex-col gap-[1.2vw]" style={{ left: '6vw', top: '5vw' }}>
        <Kicker n="04" color={p.accent}>Travel Mode · Musafir</Kicker>
        <Headline color={p.ink} size="5.6vw">On the road, four becomes <span className="italic" style={{ color: p.accent }}>two.</span></Headline>
      </div>
      <div className="absolute flex items-center gap-[1vw]" style={{ right: '6vw', top: '6vw' }}>
        <Plane style={{ width: '2vw', height: '2vw', color: p.ink }} />
        <span style={{ color: p.ink, fontSize: '1.3vw' }}>Travel Mode</span>
        <motion.div className="relative rounded-full" animate={{ backgroundColor: ph >= 1 ? p.accent : 'rgba(58,29,16,0.25)' }} style={{ width: '4.6vw', height: '2.4vw' }}>
          <motion.div className="absolute rounded-full bg-[#fff6e6]" animate={{ left: ph >= 1 ? '2.4vw' : '0.2vw' }} transition={{ type: 'spring', stiffness: 400, damping: 26 }} style={{ top: '0.2vw', width: '2vw', height: '2vw' }} />
        </motion.div>
      </div>
      <div className="absolute flex gap-[2vw]" style={{ left: '6vw', bottom: '6vw' }}>
        {['Dhuhr', 'Asr', 'Isha'].map((name, k) => {
          const done = ph >= 2 + k;
          return (
            <Glass key={name} className="p-[1.8vw] flex flex-col" style={{ width: '17vw', height: '18vw' }}>
              <div style={{ color: '#c3c7e6', fontSize: '1.1vw' }}>{name}</div>
              <div className="relative flex-1 overflow-hidden">
                <AnimatePresence mode="popLayout">
                  <motion.div key={done ? 2 : 4} className="serif absolute" initial={{ y: '100%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: '-100%', opacity: 0 }} transition={{ duration: 0.45 }} style={{ fontSize: '9vw', lineHeight: 1, color: done ? '#f0a04b' : '#f6efe4' }}>{done ? 2 : 4}</motion.div>
                </AnimatePresence>
              </div>
              <div style={{ color: '#c3c7e6', fontSize: '1vw' }}>rakahs {done ? '· Qasr' : ''}</div>
            </Glass>
          );
        })}
      </div>
      <motion.div className="absolute" initial={{ opacity: 0, x: 60 }} animate={{ opacity: ph >= 5 ? 1 : 0, x: ph >= 5 ? 0 : 60 }} transition={{ duration: 0.6 }} style={{ right: '6vw', bottom: '6vw', width: '27vw' }}>
        <Glass className="p-[1.8vw]">
          <div className="flex rounded-full p-[0.3vw] mb-[1vw]" style={{ background: 'rgba(246,239,228,0.08)' }}>
            <div className="flex-1 text-center rounded-full py-[0.4vw]" style={{ background: '#f0a04b', color: '#14193a', fontSize: '1vw' }}>Hanafi</div>
            <div className="flex-1 text-center py-[0.4vw]" style={{ color: '#c3c7e6', fontSize: '1vw' }}>Shafi</div>
          </div>
          <div className="serif" style={{ color: '#f6efe4', fontSize: '1.7vw' }}>Qasr Fiqh</div>
          <div style={{ color: '#c3c7e6', fontSize: '1vw', lineHeight: 1.4 }}>Shorten the 4-rakah prayers while travelling ~77 km or more. Fajr and Maghrib stay whole.</div>
        </Glass>
      </motion.div>
    </motion.div>
  );
}
