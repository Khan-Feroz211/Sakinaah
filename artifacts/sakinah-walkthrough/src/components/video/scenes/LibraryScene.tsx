import { motion } from 'framer-motion';
import { useState } from 'react';
import { useSceneTimer } from '@/lib/video';
import { Play, Search, Captions, BookOpen } from 'lucide-react';
import { PRAYERS, Kicker, Glass, Chip, sceneMotion } from '../ui';

const p = PRAYERS.dhuhr;
const Q = 'fasting';
export function LibraryScene() {
  const [t, setT] = useState(0);
  useSceneTimer(Array.from({ length: 12 }, (_, k) => ({ time: 600 + k * 220, callback: () => setT(k + 1) })));
  const sp = t < 4 ? 0 : t < 8 ? 1 : 2;
  return (
    <motion.div {...sceneMotion} className="absolute inset-0">
      <div className="absolute" style={{ left: '6vw', top: '3.5vw' }}><Kicker n="08" color={p.accent}>Quran · Hadith · Video Library</Kicker></div>
      <motion.div className="absolute flex gap-[2vw]" initial={{ x: '6vw' }} animate={{ x: '-14vw' }} transition={{ duration: 4, ease: 'easeInOut' }} style={{ left: '6vw', top: '8vw', bottom: '5vw' }}>
        <Glass className="p-[2vw] flex flex-col" style={{ width: '34vw' }}>
          <div className="flex items-center gap-[0.6vw]" style={{ color: '#c3c7e6', fontSize: '1vw' }}><BookOpen size="1vw" />Surah Al-Baqarah · 2:183</div>
          <div className="arabic" style={{ color: '#f6efe4', fontSize: '2.6vw', direction: 'rtl', lineHeight: 1.7, margin: '1vw 0' }}>يَا أَيُّهَا الَّذِينَ آمَنُوا كُتِبَ عَلَيْكُمُ الصِّيَامُ</div>
          <div className="h-[0.3vw] rounded-full overflow-hidden" style={{ background: 'rgba(246,239,228,0.1)' }}><motion.div className="h-full origin-left" style={{ background: '#f0a04b' }} initial={{ scaleX: 0.1 }} animate={{ scaleX: 0.62 }} transition={{ duration: 4 }} /></div>
          <div className="flex items-center gap-[0.8vw] mt-auto">
            <div className="rounded-full flex items-center justify-center" style={{ width: '3vw', height: '3vw', background: '#f0a04b' }}><Play size="1.3vw" color="#14193a" /></div>
            <div style={{ color: '#f6efe4', fontSize: '1.1vw' }}>Mishary Alafasy<div style={{ color: '#8a90b8', fontSize: '0.8vw' }}>1 of 5 Qaris</div></div>
            <div className="ml-auto flex gap-[0.3vw]">{['0.75x', '1x', '1.25x'].map((x, k) => <Chip key={x} on={k === sp}>{x}</Chip>)}</div>
          </div>
        </Glass>
        <Glass className="p-[2vw] flex flex-col gap-[1vw]" style={{ width: '30vw' }}>
          <div className="flex items-center gap-[0.6vw] rounded-[0.6vw] px-[1vw] py-[0.7vw]" style={{ background: 'rgba(0,0,0,0.3)', color: '#f6efe4', fontSize: '1.1vw' }}><Search size="1.1vw" />{Q.slice(0, Math.max(0, t - 2))}<span style={{ opacity: 0.6 }}>|</span></div>
          {[['Sahih al-Bukhari 1904', 'Fasting is a shield…'], ['Sahih Muslim 1151', 'Every deed of the son of Adam is for him except fasting…'], ['Jami at-Tirmidhi 807', 'Whoever gives iftar to a fasting person…']].map(([a, b], k) => (
            <motion.div key={a} animate={{ opacity: t >= 6 + k ? 1 : 0, y: t >= 6 + k ? 0 : 20 }} className="rounded-[0.6vw] p-[0.9vw]" style={{ background: 'rgba(246,239,228,0.06)' }}>
              <div style={{ color: '#f0a04b', fontSize: '0.85vw' }}>{a}</div><div className="serif" style={{ color: '#f6efe4', fontSize: '1.4vw' }}>{b}</div>
            </motion.div>
          ))}
        </Glass>
        <Glass className="p-[2vw] flex flex-col gap-[1vw]" style={{ width: '30vw' }}>
          {['How to pray Taraweeh', 'Fasting while travelling', 'Laylat al-Qadr explained'].map((x, k) => (
            <div key={x} className="flex gap-[1vw] items-center">
              <div className="rounded-[0.6vw] flex items-center justify-center" style={{ width: '9vw', height: '5.5vw', background: ['#33193a', '#6f9fc8', '#c98b4a'][k] }}><Play size="1.6vw" color="#fff6e6" /></div>
              <div><div style={{ color: '#f6efe4', fontSize: '1.15vw' }}>{x}</div><div className="flex items-center gap-[0.3vw]" style={{ color: '#8a90b8', fontSize: '0.85vw' }}><Captions size="0.9vw" />Transcript available</div></div>
            </div>
          ))}
        </Glass>
      </motion.div>
    </motion.div>
  );
}
