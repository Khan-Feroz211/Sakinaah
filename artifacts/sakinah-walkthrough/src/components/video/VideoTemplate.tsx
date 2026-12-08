import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { VideoCanvas, VideoPausedContext, type VideoAspectRatio, useVideoPlayer } from '@/lib/video';
import { Sky, type PrayerKey } from './ui';
import { OpenScene } from './scenes/OpenScene';
import { PrayerScene } from './scenes/PrayerScene';
import { AuthScene } from './scenes/AuthScene';
import { QiblaScene } from './scenes/QiblaScene';
import { QasrScene } from './scenes/QasrScene';
import { AccessScene } from './scenes/AccessScene';
import { LangScene } from './scenes/LangScene';
import { MasjidScene } from './scenes/MasjidScene';
import { LibraryScene } from './scenes/LibraryScene';
import { PortalScene } from './scenes/PortalScene';
import { OutroScene } from './scenes/OutroScene';

export const SCENE_DURATIONS = {
  open: 5300,
  prayer: 5600,
  auth: 5150,
  qibla: 5450,
  qasr: 4750,
  access: 6150,
  lang: 4450,
  masjid: 5100,
  library: 4100,
  portal: 4250,
  outro: 3700,
};

const SCENE_COMPONENTS: Record<string, React.ComponentType> = {
  open: OpenScene, prayer: PrayerScene, auth: AuthScene, qibla: QiblaScene, qasr: QasrScene,
  access: AccessScene, lang: LangScene, masjid: MasjidScene, library: LibraryScene, portal: PortalScene, outro: OutroScene,
};

// Persistent sky owner: one explicit prayer per scene index.
const SKY_BY_SCENE: PrayerKey[] = ['fajr', 'fajr', 'isha', 'dhuhr', 'asr', 'maghrib', 'isha', 'fajr', 'dhuhr', 'asr', 'isha'];
const ORB_X: number[] = [78, 70, 86, 18, 50, 84, 88, 90, 80, 52, 50];

const VIDEO_ASPECT_RATIO: VideoAspectRatio = '16:9';

const SCENE_START_SEC: Record<string, number> = (() => {
  const out: Record<string, number> = {};
  let c = 0;
  for (const [k, ms] of Object.entries(SCENE_DURATIONS)) { out[k] = c / 1000; c += ms; }
  return out;
})();
const AUDIO_SEEK_EPSILON_SEC = 0.18;

export default function VideoTemplate({
  durations = SCENE_DURATIONS,
  loop = true,
  paused = false,
  muted = false,
  onSceneChange,
}: {
  durations?: Record<string, number>;
  loop?: boolean;
  paused?: boolean;
  muted?: boolean;
  onSceneChange?: (sceneKey: string) => void;
} = {}) {
  const { currentSceneKey } = useVideoPlayer({ durations, loop, paused });
  useEffect(() => { onSceneChange?.(currentSceneKey); }, [currentSceneKey, onSceneChange]);
  const baseSceneKey = currentSceneKey.replace(/_r[12]$/, '');
  const sceneIndex = Object.keys(SCENE_DURATIONS).indexOf(baseSceneKey);
  const SceneComponent = SCENE_COMPONENTS[baseSceneKey];
  const sky = SKY_BY_SCENE[sceneIndex] ?? 'isha';

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastSceneKeyRef = useRef<string | null>(null);
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.5;
    if (paused) { audio.pause(); return; }
    if (lastSceneKeyRef.current !== currentSceneKey) {
      lastSceneKeyRef.current = currentSceneKey;
      const target = SCENE_START_SEC[baseSceneKey] ?? 0;
      if (Math.abs(audio.currentTime - target) > AUDIO_SEEK_EPSILON_SEC) audio.currentTime = target;
    }
    audio.play().catch(() => {});
  }, [currentSceneKey, baseSceneKey, muted, paused]);

  return (
    <VideoPausedContext.Provider value={paused}>
      <VideoCanvas aspectRatio={VIDEO_ASPECT_RATIO} className="grain" style={{ backgroundColor: '#0e1330' }}>
        <AnimatePresence>
          <motion.div key={sky} className="absolute inset-0"><Sky prayer={sky} orbX={ORB_X[sceneIndex] ?? 50} /></motion.div>
        </AnimatePresence>
        <AnimatePresence mode="popLayout">
          {SceneComponent && <SceneComponent key={currentSceneKey} />}
        </AnimatePresence>
        <audio ref={audioRef} src={`${import.meta.env.BASE_URL}audio/bg_music.mp3`} preload="auto" autoPlay muted={muted} />
      </VideoCanvas>
    </VideoPausedContext.Provider>
  );
}
