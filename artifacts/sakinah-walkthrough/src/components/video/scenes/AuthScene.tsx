import { motion } from 'framer-motion';
import { useState } from 'react';
import { useSceneTimer } from '@/lib/video';
import { Mail, Lock, User, ArrowRight, Moon, Sparkles, ShieldCheck } from 'lucide-react';
import { Crescent, sceneMotion } from '../ui';

const EMAIL = 'aisha.rahman@mail.com';
export function AuthScene() {
  const [t, setT] = useState(0);
  useSceneTimer(Array.from({ length: 40 }, (_, k) => ({ time: 500 + k * 105, callback: () => setT(k + 1) })));
  const create = t >= 14;
  const email = EMAIL.slice(0, Math.min(EMAIL.length, t * 2));
  const pw = Math.max(0, t - 20);
  const strength = Math.min(1, pw / 12);
  const field = (icon: React.ReactNode, label: string, val: string, ph: string) => (
    <div>
      <div className="uppercase tracking-[0.2em]" style={{ fontSize: '0.75vw', color: '#9aa3d6', marginBottom: '0.4vw' }}>{label}</div>
      <div className="flex items-center gap-[0.6vw] rounded-[0.7vw] px-[1vw]" style={{ height: '3vw', background: 'rgba(10,13,34,0.6)', border: '1px solid rgba(246,239,228,0.14)', fontSize: '1vw', color: val ? '#f6efe4' : '#6f76a0' }}>{icon}{val || ph}</div>
    </div>
  );
  return (
    <motion.div {...sceneMotion} className="absolute inset-0 flex items-center justify-center">
      <div className="absolute uppercase tracking-[0.3em]" style={{ top: '3vw', left: '6vw', color: '#f0a04b', fontSize: '0.95vw' }}>02 · Animated Sign In & Create Account</div>
      <motion.div initial={{ rotateX: 18, y: 60 }} animate={{ rotateX: 0, y: 0 }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }} className="flex overflow-hidden rounded-[1.6vw]" style={{ width: '74vw', height: '40vw', border: '1px solid rgba(246,239,228,0.14)', boxShadow: '0 3vw 6vw rgba(0,0,0,0.5)' }}>
        <div className="relative p-[3vw] flex flex-col" style={{ width: '45%', background: 'linear-gradient(160deg,#1e2554,#2d3570)' }}>
          <div className="flex items-center gap-[0.8vw]"><Crescent size="2.2vw" /><div><div className="serif" style={{ color: '#f6efe4', fontSize: '1.8vw' }}>Sakinah</div><div className="tracking-[0.3em]" style={{ color: '#9aa3d6', fontSize: '0.6vw' }}>RAMADAN COMPANION</div></div></div>
          <motion.div className="absolute" animate={{ rotate: [0, 8, 0] }} transition={{ duration: 4, repeat: Infinity }} style={{ right: '3vw', top: '2.5vw' }}><Moon style={{ width: '3.5vw', height: '3.5vw', color: '#8a6a6a' }} /></motion.div>
          <div className="serif" style={{ color: '#f6efe4', fontSize: '3.4vw', lineHeight: 1.05, marginTop: '3vw' }}>Your quiet space for Ramadan worship.</div>
          <div className="flex flex-col gap-[0.8vw] mt-auto" style={{ color: '#d7d9ee', fontSize: '1vw' }}>
            <span className="flex gap-[0.6vw] items-center"><Moon size="1.1vw" color="#f0a04b" />Personal 30-day fasting & Qaza companion</span>
            <span className="flex gap-[0.6vw] items-center"><Sparkles size="1.1vw" color="#f0a04b" />Live prayer-time sky & Travel Qasr mode</span>
            <span className="flex gap-[0.6vw] items-center"><ShieldCheck size="1.1vw" color="#f0a04b" />Private account synced across web & mobile</span>
          </div>
        </div>
        <div className="flex-1 p-[3vw] flex flex-col gap-[1.1vw]" style={{ background: '#161b3a' }}>
          <div className="relative flex rounded-[0.9vw] p-[0.35vw]" style={{ background: 'rgba(246,239,228,0.06)' }}>
            <motion.div className="absolute rounded-[0.7vw]" animate={{ left: create ? '50%' : '0.35vw' }} transition={{ type: 'spring', stiffness: 260, damping: 24 }} style={{ top: '0.35vw', bottom: '0.35vw', width: 'calc(50% - 0.35vw)', background: '#0e1330' }} />
            {['Sign In', 'Create Account'].map((x, k) => <div key={x} className="relative flex-1 text-center py-[0.7vw]" style={{ fontSize: '1.05vw', color: (k === 1) === create ? '#f6efe4' : '#9aa3d6' }}>{x}</div>)}
          </div>
          <div className="serif" style={{ fontSize: '2.6vw', color: '#f6efe4' }}>{create ? 'Begin your journey' : 'Welcome back'}</div>
          <motion.div animate={{ height: create ? 'auto' : 0, opacity: create ? 1 : 0 }} style={{ overflow: 'hidden' }}>{field(<User size="1vw" />, 'Full name', create ? 'Aisha Rahman' : '', '')}</motion.div>
          {field(<Mail size="1vw" />, 'Email address', email, 'you@example.com')}
          {field(<Lock size="1vw" />, 'Password', '•'.repeat(pw), 'Enter your password')}
          <motion.div animate={{ opacity: create ? 1 : 0 }} className="flex items-center gap-[0.8vw]">
            <div className="flex-1 h-[0.4vw] rounded-full overflow-hidden" style={{ background: 'rgba(246,239,228,0.1)' }}>
              <motion.div className="h-full origin-left" animate={{ scaleX: strength, backgroundColor: strength < 0.5 ? '#e0704a' : strength < 0.9 ? '#f0a04b' : '#7cc4a4' }} />
            </div>
            <span style={{ fontSize: '0.85vw', color: '#c3c7e6', width: '4vw' }}>{strength < 0.5 ? 'Weak' : strength < 0.9 ? 'Good' : 'Strong'}</span>
          </motion.div>
          <div className="mt-auto flex items-center justify-center gap-[0.6vw] rounded-full" style={{ height: '3.2vw', background: '#f0a04b', color: '#14193a', fontWeight: 600, fontSize: '1.1vw' }}>{create ? 'Create my account' : 'Sign in to Sakinah'}<ArrowRight size="1.1vw" /></div>
        </div>
      </motion.div>
    </motion.div>
  );
}
