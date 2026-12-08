import { motion } from 'framer-motion';
import { useState } from 'react';
import { useSceneTimer } from '@/lib/video';
import { Hand, Volume2, Bell } from 'lucide-react';
import { PRAYERS, Kicker, Glass, Chip, sceneMotion } from '../ui';

const p = PRAYERS.maghrib;
const SIGNS = ['Adhan', 'Salah', 'Fasting', 'Qibla', 'Assalamu Alaikum'];
const WORDS = 'Indeed, with hardship comes ease.'.split(' ');
export function AccessScene() {
  const [s, setS] = useState(0);
  const [flash, setFlash] = useState(false);
  const [w, setW] = useState(-1);
  useSceneTimer([
    ...[900, 1800, 2700, 3600].map((t, k) => ({ time: t, callback: () => setS(k + 1) })),
    { time: 2200, callback: () => setFlash(true) }, { time: 3000, callback: () => setFlash(false) },
    ...WORDS.map((_, k) => ({ time: 3100 + k * 380, callback: () => setW(k) })),
  ]);
  const size = w >= 4 ? 1.9 : w >= 2 ? 1.6 : 1.35;
  return (
    <motion.div {...sceneMotion} className="absolute inset-0">
      <motion.div className="absolute inset-0 pointer-events-none" animate={{ opacity: flash ? 0.55 : 0 }} transition={{ duration: 0.2 }} style={{ background: '#f0a04b', zIndex: 5 }} />
      <motion.div className="absolute flex items-center gap-[0.8vw] rounded-full px-[1.6vw] py-[0.8vw]" animate={{ opacity: flash ? 1 : 0, y: flash ? 0 : -30 }} style={{ zIndex: 6, top: '2vw', left: '50%', x: '-50%', background: '#14193a', color: '#f0a04b', fontSize: '1.3vw' }}>
        <Bell size="1.3vw" />Adhan · Maghrib 19:12 — visual alert
      </motion.div>
      <div className="absolute" style={{ left: '6vw', top: '4.5vw' }}><Kicker n="05" color="#fdeee2">Universal accessibility</Kicker></div>
      <div className="absolute flex gap-[2.5vw]" style={{ left: '6vw', right: '6vw', top: '8vw', bottom: '5vw' }}>
        <Glass className="flex-1 p-[2vw] flex flex-col">
          <div className="serif" style={{ color: '#f6efe4', fontSize: '2.8vw' }}>Islamic Sign Language</div>
          <div style={{ color: '#c3c7e6', fontSize: '1.05vw' }}>For deaf & hard-of-hearing worshippers</div>
          <div className="flex gap-[0.5vw] my-[1.2vw]">{['ASL', 'BSL', 'ISL'].map((x, k) => <Chip key={x} on={k === 0} accent={p.accent}>{x}</Chip>)}</div>
          <div className="flex-1 grid grid-cols-5 gap-[0.7vw]">
            {SIGNS.map((x, k) => (
              <motion.div key={x} animate={{ backgroundColor: k === s ? p.accent : 'rgba(246,239,228,0.06)', y: k === s ? -8 : 0 }} className="rounded-[0.8vw] flex flex-col items-center justify-center gap-[0.6vw] p-[0.5vw]">
                <motion.div animate={k === s ? { rotate: [0, -18, 12, 0], y: [0, -6, 0] } : { rotate: 0 }} transition={{ duration: 0.9 }}><Hand style={{ width: '3vw', height: '3vw', color: k === s ? '#14193a' : '#f6efe4' }} /></motion.div>
                <div className="text-center" style={{ fontSize: '0.8vw', color: k === s ? '#14193a' : '#c3c7e6' }}>{x}</div>
              </motion.div>
            ))}
          </div>
          <div className="mt-[1vw] rounded-[0.6vw] px-[1vw] py-[0.6vw]" style={{ background: 'rgba(0,0,0,0.3)', color: '#f6efe4', fontSize: '1vw' }}>
            <span className="arabic" style={{ fontSize: '1.3vw' }}>الله أكبر</span> · Allahu Akbar — live caption
          </div>
        </Glass>
        <Glass className="flex-1 p-[2vw] flex flex-col">
          <div className="flex items-center justify-between">
            <div className="serif" style={{ color: '#f6efe4', fontSize: '2.8vw' }}>Read Page Aloud</div>
            <div className="rounded-full flex items-center justify-center" style={{ width: '3.4vw', height: '3.4vw', background: p.accent }}><Volume2 size="1.6vw" color="#14193a" /></div>
          </div>
          <div style={{ color: '#c3c7e6', fontSize: '1.05vw' }}>For blind & low-vision worshippers</div>
          <div className="flex items-center gap-[0.3vw] my-[1.5vw]" style={{ height: '5vw' }}>
            {Array.from({ length: 36 }, (_, k) => <span key={k} className="flex-1 rounded-full" style={{ height: '100%', background: p.accent, animation: `wave ${0.6 + (k % 5) * 0.15}s ${k * 0.04}s infinite ease-in-out` }} />)}
          </div>
          <motion.div animate={{ fontSize: `${size}vw` }} className="serif" style={{ color: '#f6efe4', lineHeight: 1.3 }}>
            {WORDS.map((x, k) => <span key={k} style={{ color: k <= w ? '#f5a25d' : '#f6efe4', opacity: k <= w ? 1 : 0.5 }}>{x} </span>)}
          </motion.div>
          <div className="mt-auto flex gap-[0.5vw]">
            <Chip on={size < 1.5} accent={p.accent}>Standard</Chip><Chip on={size >= 1.5 && size < 1.8} accent={p.accent}>Large</Chip><Chip on={size >= 1.8} accent={p.accent}>Extra-Large</Chip><Chip on accent="#f6efe4">High Contrast AAA</Chip>
          </div>
        </Glass>
      </div>
    </motion.div>
  );
}
