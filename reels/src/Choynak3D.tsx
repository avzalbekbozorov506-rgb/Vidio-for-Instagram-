import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Grain, Vignette} from './blocks/Cinematic';
import {loadFonts} from './fonts';
import {tm, kf, blinkAt} from './bog/anim';

/**
 * «Choynak» (мультяшный 3D, без озвучки): чайник каждый вечер ждёт гостя. Только субтитры, звуки и музыка.
 * Стиль: мягкий «глина/Pixar» toon-шейдинг с контуром, объекты-персонажи (без людей и лиц людей).
 */
const FPS = 30, W = 1080, H = 1920, END = 24.4;
export const CHOY_FRAMES = Math.round(END * FPS);
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const ease = (x: number) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };

/* ---------- камера: [t, px,py,pz, lx,ly,lz] ---------- */
const CAM: number[][] = [
  [0.0, 0.15, 0.75, 2.3, -0.1, 0.55, 0], [2.9, 0.0, 0.7, 1.9, -0.1, 0.55, 0],
  [4.2, 0.0, 1.35, 4.0, 0.0, 0.42, 0.25], [8.0, 0.0, 1.3, 3.7, 0.0, 0.42, 0.25],
  [11.4, -0.05, 0.9, 2.9, -0.1, 0.5, 0], [11.8, 0.0, 0.9, 2.9, -0.1, 0.5, 0],
  [12.5, 0.1, 1.15, 4.6, 0.3, 0.7, -0.8], [15.0, 0.1, 1.15, 4.6, 0.3, 0.7, -0.8],
  [16.2, 0.0, 1.0, 3.2, 0.0, 0.4, 0.5], [19.6, 0.0, 0.9, 2.9, 0.05, 0.38, 0.6],
  [21.0, 0.0, 1.3, 4.3, 0.0, 0.5, 0.2], [24.4, 0.0, 1.45, 5.2, 0.0, 0.55, 0.1],
];
const camAt = (t: number) => {
  let i = 0; while (i < CAM.length - 2 && t > CAM[i + 1][0]) i++;
  const a = CAM[i], b = CAM[i + 1];
  const u = b[0] - a[0] < 0.3 ? (t >= b[0] ? 1 : 0) : ease((t - a[0]) / (b[0] - a[0] || 1));
  return a.slice(1).map((v, k) => lerp(v, b[k + 1], u));
};
const Rig: React.FC<{t: number}> = ({t}) => {
  const {camera} = useThree(); const c = camAt(t), bob = Math.sin(t * 0.6) * 0.01;
  camera.position.set(c[0] + bob, c[1] + bob * 0.5, c[2]); camera.lookAt(c[3], c[4], c[5]);
  (camera as THREE.PerspectiveCamera).fov = 36; camera.updateProjectionMatrix(); return null;
};

/* ---------- toon-материалы с контуром ---------- */
let gm: THREE.DataTexture | null = null;
const grad = () => {
  if (gm) return gm;
  const d = new Uint8Array([70, 70, 70, 255, 150, 150, 150, 255, 215, 215, 215, 255, 255, 255, 255, 255]);
  gm = new THREE.DataTexture(d, 4, 1, THREE.RGBAFormat); gm.minFilter = gm.magFilter = THREE.NearestFilter; gm.needsUpdate = true; return gm;
};
type V3 = [number, number, number];
const OUT = '#2b1a14';
const Toon: React.FC<{geo: React.ReactNode; c: string; p?: V3; r?: V3; s?: V3; line?: number; emissive?: string; ei?: number; o?: number; cast?: boolean; side?: THREE.Side; noline?: boolean}> = ({geo, c, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], line = 0.035, emissive = '#000000', ei = 0, o = 1, cast = true, side = THREE.FrontSide, noline = false}) => (
  <group position={p} rotation={r} scale={s}>
    <mesh castShadow={cast && o >= 1} receiveShadow>
      {geo}
      <meshToonMaterial color={c} gradientMap={grad()} emissive={emissive} emissiveIntensity={ei} transparent={o < 1} opacity={o} side={side} />
    </mesh>
    {!noline && o >= 1 && (
      <mesh scale={1 + line}>
        {geo}
        <meshBasicMaterial color={OUT} side={THREE.BackSide} />
      </mesh>
    )}
  </group>
);
const Sph: React.FC<Omit<React.ComponentProps<typeof Toon>, 'geo'> & {rad: number}> = ({rad, ...rest}) => <Toon geo={<sphereGeometry args={[rad, 36, 28]} />} {...rest} />;

const glowTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); t = new THREE.CanvasTexture(c); return t;
  };
})();

/* пар: мягкие спрайты поднимаются и тают */
const Steam: React.FC<{p: V3; t: number; k: number; seed?: number}> = ({p, t, k, seed = 0}) => (
  <group position={p}>
    {Array.from({length: 7}, (_, i) => {
      const ph = ((t * 0.35 + i / 7 + seed) % 1), y = ph * 0.75, sc = 0.16 + ph * 0.28;
      return <sprite key={i} position={[Math.sin(ph * 6 + i * 2 + seed) * 0.07 * (0.5 + ph), y, 0]} scale={[sc, sc, 1]}><spriteMaterial map={glowTex()} color="#ffffff" transparent opacity={k * 0.55 * Math.sin(ph * Math.PI)} depthWrite={false} /></sprite>;
    })}
  </group>
);

/* ---------- персонаж-чайник ---------- */
const Eye: React.FC<{x: number; open: number; look: number; big: number}> = ({x, open, look, big}) => (
  <group position={[x, 0.58, 0.37]}>
    <Sph rad={0.1 * big} c="#ffffff" s={[1, Math.max(0.12, open), 0.6]} line={0.05} />
    <Sph rad={0.05 * big} c="#1c1212" p={[look * 0.035, -0.005, 0.045]} s={[1, Math.max(0.12, open), 0.5]} noline cast={false} />
    <Sph rad={0.014 * big} c="#ffffff" p={[look * 0.035 + 0.02, 0.02 * open, 0.07]} noline cast={false} />
  </group>
);
const Teapot: React.FC<{pos: V3; tilt: number; t: number; mood: number; droop: number; heat: number; look: number; big: number; squash: number; hop: number}> = ({pos, tilt, t, mood, droop, heat, look, big, squash, hop}) => {
  const base = new THREE.Color('#8f9fc6').lerp(new THREE.Color('#ef6a3c'), heat);
  const col = '#' + base.getHexString(), lid = '#' + base.clone().offsetHSL(0, 0, 0.06).getHexString();
  const bl = blinkAt(t, 1), open = Math.max(0.1, (1 - droop * 0.65) * (1 - bl));
  const sm = Math.abs(mood), mouthRot: V3 = [0, 0, mood >= 0 ? Math.PI : 0];
  return (
    <group position={[pos[0], pos[1] + hop, pos[2]]} rotation={[0, 0, tilt]} scale={[1 + (1 - squash) * 0.6, squash, 1 + (1 - squash) * 0.6]}>
      <Sph rad={0.42} c={col} p={[0, 0.45, 0]} s={[1, 0.88, 1]} />
      <Sph rad={0.3} c={lid} p={[0, 0.8, 0]} s={[1, 0.5, 1]} />
      <Sph rad={0.065} c="#ffd76a" p={[0, 0.96, 0]} />
      {/* носик */}
      <group position={[0.34, 0.42, 0]} rotation={[0, 0, -0.85]}>
        <Toon geo={<cylinderGeometry args={[0.055, 0.11, 0.46, 24]} />} c={col} p={[0, 0.2, 0]} />
        <Sph rad={0.058} c="#2b1a14" p={[0, 0.43, 0]} line={0} cast={false} />
      </group>
      {/* ручка */}
      <Toon geo={<torusGeometry args={[0.17, 0.05, 16, 32]} />} c={col} p={[-0.43, 0.5, 0]} r={[0, 0, 0]} />
      {/* лицо */}
      <Eye x={-0.15} open={open} look={look} big={big} /><Eye x={0.15} open={open} look={look} big={big} />
      <Sph rad={0.06} c="#ff9aa8" p={[-0.27, 0.43, 0.34]} s={[1, 0.6, 0.4]} noline cast={false} o={0.99} />
      <Sph rad={0.06} c="#ff9aa8" p={[0.27, 0.43, 0.34]} s={[1, 0.6, 0.4]} noline cast={false} o={0.99} />
      <group position={[0, mood >= 0 ? 0.43 : 0.36, 0.4]} rotation={mouthRot} scale={[1, 0.25 + 0.75 * sm, 1]}>
        <Toon geo={<torusGeometry args={[0.07, 0.016, 8, 20, Math.PI]} />} c="#2b1a14" noline cast={false} />
      </group>
    </group>
  );
};

/* ---------- пиала ---------- */
const CUP_PTS = [[0.001, 0], [0.11, 0], [0.15, 0.05], [0.18, 0.22], [0.18, 0.24], [0.155, 0.24], [0.135, 0.07], [0.001, 0.06]].map(([x, y]) => new THREE.Vector2(x, y));
const Cup: React.FC<{p: V3; fill: number; steam: number; t: number; seed: number; c: string}> = ({p, fill, steam, t, seed, c}) => (
  <group position={p}>
    <Toon geo={<latheGeometry args={[CUP_PTS, 32]} />} c={c} side={THREE.DoubleSide} />
    <Toon geo={<torusGeometry args={[0.07, 0.022, 10, 20]} />} c={c} p={[0.2, 0.13, 0]} />
    {fill > 0 && <mesh position={[0, 0.07 + fill * 0.14, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.14 + fill * 0.012, 28]} /><meshToonMaterial color="#b8651e" gradientMap={grad()} emissive="#ff8a30" emissiveIntensity={0.25} /></mesh>}
    {steam > 0.01 && <Steam p={[0, 0.28, 0]} t={t} k={steam} seed={seed} />}
  </group>
);

/* ---------- комната ---------- */
const Room: React.FC<{t: number}> = ({t}) => {
  const night = tm(t, 0, 11), door = ease(tm(t, 12.0, 13.4)), shut = ease(tm(t, 22.0, 23.2)) * 0;
  const sky = new THREE.Color('#ff9a5c').lerp(new THREE.Color('#1a2a5c'), night);
  const hall = new THREE.Color('#ffd9a0');
  const aDoor = -1.25 * door;
  return (
    <group>
      {/* пол и стена */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[14, 14]} /><meshToonMaterial color="#b98456" gradientMap={grad()} /></mesh>
      <mesh position={[-1.5, 1.6, -2]} receiveShadow><boxGeometry args={[4.2, 3.2, 0.2]} /><meshToonMaterial color="#7fa8a0" gradientMap={grad()} /></mesh>
      <mesh position={[2.4, 1.6, -2]} receiveShadow><boxGeometry args={[2.6, 3.2, 0.2]} /><meshToonMaterial color="#7fa8a0" gradientMap={grad()} /></mesh>
      <mesh position={[0.75, 2.5, -2]} receiveShadow><boxGeometry args={[0.8, 1.4, 0.2]} /><meshToonMaterial color="#7fa8a0" gradientMap={grad()} /></mesh>
      <mesh position={[0.75, 0.9, -2.2]}><planeGeometry args={[0.9, 1.9]} /><meshBasicMaterial color={hall} /></mesh>
      {/* дверь */}
      <group position={[0.38, 0, -1.92]} rotation={[0, aDoor, 0]}>
        <Toon geo={<boxGeometry args={[0.74, 1.8, 0.08]} />} c="#6b3f26" p={[0.37, 0.9, 0]} line={0.02} />
        <Sph rad={0.04} c="#ffd76a" p={[0.62, 0.9, 0.07]} line={0.1} />
      </group>
      {/* окно */}
      <group position={[-1.1, 1.35, -1.88]}>
        <mesh><planeGeometry args={[0.95, 1.05]} /><meshBasicMaterial color={sky} /></mesh>
        <Sph rad={0.1} c="#fff6d0" p={[0.2, 0.2, 0.01]} s={[1, 1, 0.1]} ei={1} emissive="#fff6c0" noline cast={false} o={0.999 * (night > 0.4 ? 1 : 0.01) + 0.0001} />
        <Toon geo={<boxGeometry args={[1.05, 0.06, 0.1]} />} c="#fff2dc" p={[0, 0.55, 0.04]} line={0.04} />
        <Toon geo={<boxGeometry args={[1.05, 0.06, 0.1]} />} c="#fff2dc" p={[0, -0.55, 0.04]} line={0.04} />
        <Toon geo={<boxGeometry args={[0.06, 1.1, 0.1]} />} c="#fff2dc" p={[-0.5, 0, 0.04]} line={0.04} />
        <Toon geo={<boxGeometry args={[0.06, 1.1, 0.1]} />} c="#fff2dc" p={[0.5, 0, 0.04]} line={0.04} />
        <Toon geo={<boxGeometry args={[0.04, 1.1, 0.1]} />} c="#fff2dc" p={[0, 0, 0.04]} line={0.03} />
        <Toon geo={<boxGeometry args={[1.0, 0.04, 0.1]} />} c="#fff2dc" p={[0, 0, 0.04]} line={0.03} />
      </group>
      {/* стол */}
      <Toon geo={<cylinderGeometry args={[1.0, 1.0, 0.07, 48]} />} c="#d9a066" p={[0, -0.035, 0.3]} line={0.02} />
      <Toon geo={<cylinderGeometry args={[0.12, 0.2, 0.0, 16]} />} c="#d9a066" p={[0, -0.5, 0.3]} noline cast={false} o={0.99} />
      {/* скатерть-салфетка */}
      <Toon geo={<cylinderGeometry args={[0.7, 0.7, 0.012, 48]} />} c="#f4e6cf" p={[0, 0.006, 0.3]} noline />
    </group>
  );
};

/* ---------- человек-тень: невидимый, отбрасывает только тень ---------- */
const Visitor: React.FC<{t: number}> = ({t}) => {
  const u = ease(tm(t, 13.0, 15.0)), a = tm(t, 12.6, 13.2) * (1 - tm(t, 20.5, 22.0));
  if (a <= 0.01) return null;
  const z = lerp(-1.75, -1.35, u);
  return (
    <group position={[0.75, 0, z]}>
      <mesh position={[0, 0.75, 0]} castShadow><capsuleGeometry args={[0.2, 0.9, 6, 14]} /><meshBasicMaterial colorWrite={false} depthWrite={false} /></mesh>
      <mesh position={[0, 1.52, 0]} castShadow><sphereGeometry args={[0.17, 16, 12]} /><meshBasicMaterial colorWrite={false} depthWrite={false} /></mesh>
    </group>
  );
};

/* ---------- сцена ---------- */
const World: React.FC<{t: number}> = ({t}) => {
  const night = tm(t, 0, 11), door = ease(tm(t, 12.0, 13.4)), joy = ease(tm(t, 12.4, 13.0));
  // настроение чайника
  const mood = kf(t, [[0, 0.5], [3, 0.4], [5.5, 0.0], [8, -0.5], [11, -0.9], [11.9, -0.9], [12.5, 0.9], [20, 1], [24, 1]]);
  const droop = kf(t, [[0, 0], [6, 0.1], [11, 0.9], [11.9, 0.9], [12.4, 0]]);
  const heat = kf(t, [[0, 1], [4, 0.85], [9, 0.25], [11.9, 0.1], [13.5, 0.7], [15, 1], [24, 1]]);
  const look = t < 3 ? 0 : t < 6.3 ? kf(t, [[3, 0], [4.5, 1], [6, 1]]) : t < 12 ? 0.3 : kf(t, [[12, 1], [14, 0.5], [15.5, 0]]);
  const big = 1 + 0.35 * tm(t, 11.95, 12.3) * (1 - tm(t, 13.2, 14));
  const squash = kf(t, [[0, 1], [8, 0.98], [11, 0.9], [11.9, 0.9], [12.4, 1.03], [12.8, 1]]);
  const hopT = t - 12.5, hop = hopT > 0 && hopT < 1.6 ? Math.abs(Math.sin(hopT * 5.2)) * 0.16 * Math.exp(-hopT * 1.7) : 0;
  // путь к пиале и наклон при наливании
  const toCup = ease(tm(t, 15.3, 16.3)) * (1 - ease(tm(t, 20.0, 21.0)));
  const pos: V3 = [lerp(-0.1, -0.38, toCup), lerp(0, 0.16, toCup), lerp(-0.1, 0.7, toCup)];
  const tilt = -0.55 * ease(tm(t, 16.4, 17.0)) * (1 - ease(tm(t, 19.5, 20.0)));
  const pourOn = tm(t, 17.0, 17.15) * (1 - tm(t, 19.4, 19.6));
  const fill = ease(tm(t, 17.2, 19.4));
  const steamT = t < 12 ? 1 - tm(t, 4.5, 10.5) : tm(t, 14.5, 17.5);
  const steamCup1 = t < 12 ? 1 - tm(t, 4.0, 9.5) : tm(t, 14.5, 17.5);
  const steam2 = tm(t, 19.0, 21.0);
  const spotI = door * (1 - tm(t, 20.5, 22.0)) * 5.5;
  return (
    <>
      <ambientLight intensity={lerp(1.4, 0.55, night) + 0.5 * door} color="#fff0e0" />
      <directionalLight castShadow position={[2.2, 3.2, 2.6]} intensity={lerp(2.6, 1.2, night) + 0.5 * door} color={night > 0.5 ? '#ffd9a8' : '#ffc07a'} shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-2} shadow-camera-right={2} shadow-camera-top={2} shadow-camera-bottom={-2} shadow-camera-near={0.5} shadow-camera-far={12} shadow-bias={-0.0006} shadow-radius={4} />
      <pointLight position={[-1.3, 1.1, -1.3]} color="#7a9cff" intensity={1.2 * night} distance={4} />
      {spotI > 0 && <spotLight castShadow position={[0.75, 1.1, -2.0]} target-position={[0.0, 0, 1.2]} angle={0.6} penumbra={0.5} intensity={spotI} color="#ffd8a0" distance={9} shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-bias={-0.0006} />}
      <Room t={t} />
      <Visitor t={t} />
      <Teapot pos={pos} tilt={tilt} t={t} mood={mood} droop={droop} heat={heat} look={look} big={big} squash={squash} hop={hop} />
      {steamT > 0.01 && <Steam p={[pos[0] + 0.0, pos[1] + 1.0, pos[2]]} t={t} k={steamT * (t < 12 ? 1 : 0.9)} seed={0.2} />}
      <Cup p={[-0.42, 0, 0.75]} fill={1} steam={steamCup1} t={t} seed={0.5} c="#f7efe2" />
      <Cup p={[0.42, 0, 0.75]} fill={fill} steam={steam2} t={t} seed={0.1} c="#f7efe2" />
      {pourOn > 0.01 && (
        <mesh position={[0.4 - 0.0, 0.38, 0.75]}>
          <cylinderGeometry args={[0.018, 0.018, 0.36 - fill * 0.1, 10]} />
          <meshToonMaterial color="#c9722a" gradientMap={grad()} emissive="#ff8a30" emissiveIntensity={0.3} transparent opacity={pourOn} />
        </mesh>
      )}
      {joy > 0 && t < 15 && Array.from({length: 6}, (_, i) => {
        const ph = (t - 12.4) * 0.9 + i * 0.5, y = 1.0 + (ph % 1.6) * 0.5;
        return <sprite key={i} position={[-0.5 + i * 0.2, y, 0.3]} scale={[0.08, 0.08, 1]}><spriteMaterial map={glowTex()} color="#ffe08a" transparent opacity={0.9 * (1 - (ph % 1.6) / 1.6)} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>;
      })}
    </>
  );
};

/* ---------- субтитры (капсулы) ---------- */
const SUBS: {from: number; to: number; text: string}[] = [
  {from: 0.4, to: 3.3, text: "Har kech choynak kutadi."},
  {from: 3.8, to: 5.6, text: "Ikkita piyola qo'yildi."},
  {from: 5.8, to: 8.0, text: "Bitta piyola bo'sh."},
  {from: 8.4, to: 11.6, text: "Bug' sekin tugadi."},
  {from: 12.3, to: 15.0, text: "Eshik ochildi."},
  {from: 17.0, to: 20.0, text: "Piyola yana to'ldi."},
  {from: 21.0, to: 24.0, text: "Kutish tugadi."},
];
const Subs: React.FC<{t: number}> = ({t}) => {
  const s = SUBS.find((x) => t >= x.from && t <= x.to); if (!s) return null;
  const a = tm(t, s.from, s.from + 0.18) * (1 - tm(t, s.to - 0.2, s.to));
  return (
    <div style={{position: 'absolute', left: 60, right: 60, top: 1330, display: 'flex', justifyContent: 'center', opacity: a, transform: `translateY(${(1 - a) * 18}px)`}}>
      <div style={{background: 'rgba(32,18,12,.78)', borderRadius: 60, padding: '22px 46px', fontFamily: 'Montserrat, Arial, sans-serif', fontWeight: 800, fontSize: 62, color: '#fff4de', textAlign: 'center', lineHeight: 1.2, boxShadow: '0 10px 30px rgba(0,0,0,.35)'}}>{s.text}</div>
    </div>
  );
};

const SND: [string, number, number, number][] = [
  ['sfx/pop', 3.8, 0.3, 40], ['sfx/pop', 5.8, 0.25, 40],
  ['sfx/tick', 7.0, 0.2, 20], ['sfx/tick', 8.0, 0.2, 20], ['sfx/tick', 9.0, 0.2, 20], ['sfx/tick', 10.0, 0.2, 20], ['sfx/tick', 11.0, 0.2, 20],
  ['sfx2/crickets', 6.0, 0.18, 200], ['sfx2/wind', 8.5, 0.12, 100],
  ['sfx2/creak', 11.9, 0.4, 90], ['sfx2/shimmer', 12.4, 0.3, 60], ['sfx/pop', 12.5, 0.35, 30], ['sfx/pop', 13.0, 0.25, 30],
  ['sfx/whoosh', 15.3, 0.2, 40], ['sfx2/splash', 17.1, 0.22, 90], ['sfx2/drip', 18.6, 0.2, 40],
  ['sfx2/shimmer', 19.6, 0.3, 60], ['sfx/ding', 20.9, 0.3, 60], ['sfx/chime', 21.4, 0.25, 90],
];

export const Choynak3D: React.FC = () => {
  loadFonts();
  const frame = useCurrentFrame(), t = frame / FPS;
  const fade = tm(t, 0, 0.4) * (1 - tm(t, END - 0.6, END));
  return (
    <AbsoluteFill style={{background: '#1a1018'}}>
      <div style={{position: 'absolute', inset: 0, opacity: fade, filter: 'saturate(1.12) contrast(1.05)'}}>
        <ThreeCanvas width={W} height={H} shadows camera={{position: [0, 0.75, 2.3], fov: 36, near: 0.05, far: 40}} style={{position: 'absolute', left: 0, top: 0}} gl={{antialias: true, toneMapping: THREE.NoToneMapping}}>
          <color attach="background" args={['#2a1c26']} />
          <Rig t={t} /><World t={t} />
        </ThreeCanvas>
      </div>
      <Vignette strength={0.45} />
      <Grain opacity={0.03} />
      <Subs t={t} />
      <Audio src={staticFile('music/ambient.wav')} volume={0.07 * fade} />
      {SND.map(([f, at, v, d], i) => <Sequence key={i} from={Math.round(at * FPS)} durationInFrames={d}><Audio src={staticFile(`${f}.wav`)} volume={v} /></Sequence>)}
    </AbsoluteFill>
  );
};

export const ChoynakCover: React.FC = () => {
  loadFonts();
  return (
    <AbsoluteFill style={{background: '#2a1c26'}}>
      <ThreeCanvas width={W} height={H} shadows camera={{position: [0, 0.8, 2.6], fov: 36, near: 0.05, far: 40}} style={{position: 'absolute', left: 0, top: 0}} gl={{antialias: true}}>
        <color attach="background" args={['#2a1c26']} />
        <Rig t={0.0} /><World t={21.5} />
      </ThreeCanvas>
      <Vignette strength={0.45} />
      <div style={{position: 'absolute', left: 40, right: 40, top: 170, textAlign: 'center', fontFamily: 'Montserrat, Arial, sans-serif', fontWeight: 800}}>
        <div style={{fontSize: 130, lineHeight: 1.0, color: '#fff4de', textShadow: '0 8px 30px rgba(0,0,0,.6)'}}>CHOYNAK</div>
        <div style={{fontSize: 56, marginTop: 16, color: '#ffc27a'}}>har kech kutadi</div>
      </div>
    </AbsoluteFill>
  );
};
