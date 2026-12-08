import { motion } from 'framer-motion';
import { PRAYERS, PRAYER_ORDER, Crescent } from '../ui';

export function OutroScene() {
  return (
    <motion.div className="absolute inset-0 flex flex-col items-center justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.6 } }}>
      <motion.div initial={{ scale: 0.4, rotate: -30, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}><Crescent size="7vw" /></motion.div>
      <motion.div className="serif" initial={{ opacity: 0, y: 30, letterSpacing: '0.2em' }} animate={{ opacity: 1, y: 0, letterSpacing: '-0.01em' }} transition={{ duration: 1.3, delay: 0.3 }} style={{ color: '#f6efe4', fontSize: '10vw', lineHeight: 1 }}>Sakinah</motion.div>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }} className="serif italic" style={{ color: '#c3c7e6', fontSize: '2vw' }}>Fajr to Isha. For every worshipper.</motion.div>
      <div className="flex gap-[2.5vw] mt-[2.5vw]">
        {PRAYER_ORDER.map((k, i) => (
          <motion.div key={k} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.3 + i * 0.22 }} className="flex flex-col items-center gap-[0.4vw]">
            <span className="rounded-full" style={{ width: '0.7vw', height: '0.7vw', background: PRAYERS[k].bottom }} />
            <span className="uppercase tracking-[0.25em]" style={{ color: '#f6efe4', fontSize: '0.95vw' }}>{PRAYERS[k].name}</span>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
