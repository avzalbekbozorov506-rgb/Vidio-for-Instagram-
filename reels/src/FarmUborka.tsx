import React from 'react';
import {AbsoluteFill, Audio, Easing, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame} from 'remotion';

/**
 * Учебный урок (16:9, 2D, русский): «Генеральная и межсерийная уборка на фармпроизводстве».
 * Не для Instagram. Стиль взят из паспорта канала: приглушённая палитра, тонкий контур, люди без лиц, бумага.
 * Озвучки нет: текст дикторского чтения идёт субтитрами (его же можно озвучить позже).
 * Нормативная опора: Правила GMP ЕАЭС (Решение Совета ЕЭК № 77), Приложение 1, п. 4.33–4.36, 5.4.
 */
const FF = 'MontserratCyr';
let fontsStarted = false;
const loadFarmFonts = () => {
  if (fontsStarted) return; fontsStarted = true;
  const h = delayRender('farm-fonts');
  Promise.all(['500', '700', '800'].map((w) => new FontFace(FF, `url(${staticFile(`fonts/montserrat-cyr-${w}.ttf`)})`, {weight: w}).load().then((ff) => document.fonts.add(ff))))
    .then(() => continueRender(h)).catch((e) => { console.error(e); continueRender(h); });
};
const FPS = 30;
export const W = 1920;
export const H = 1080;

const INK = '#2E2B28';
const PAPER = '#EFE7D4';
const PAPER2 = '#E3D9C0';
const GREEN = '#1E3A2F';
const SAGE = '#6A806E';
const BLUE = '#5E6C79';
const AMBER = '#E5A853';
const AMBER_D = '#C88E2B';
const ROSE = '#B5564E';
const TEAL = '#CFE0DC';
const GOWN = '#E8EEEC';

const ease = Easing.bezier(0.33, 1, 0.68, 1);
const prog = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});

type Scene = {sec: number; kicker: string; title: string; note?: string; bullets?: string[]; narr: string[]; Art: React.FC<{f: number}>};

/* ───────────── общие 2D-блоки ───────────── */
const S = {stroke: INK, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};

/** Человек в чистой одежде, без лица: капюшон, маска-полоса, комбинезон. */
const Worker: React.FC<{x: number; y: number; s?: number; f: number; arm?: number; flip?: boolean}> = ({x, y, s = 1, f, arm = 0, flip}) => {
  const sway = Math.sin(f / 14) * 2;
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <ellipse cx={0} cy={0} rx={70} ry={10} fill="#00000014" />
      <path d={`M-34 -250 Q-44 -140 -38 -20 L-14 -20 L-6 -120 L6 -120 L14 -20 L38 -20 Q44 -140 34 -250 Z`} fill={GOWN} {...S} />
      <path d={`M-34 -250 Q-70 -240 ${-62 + arm * 10} ${-150 + sway} L${-50 + arm * 8} ${-136 + sway}`} fill="none" {...S} strokeWidth={14} stroke={GOWN} />
      <path d={`M-34 -250 Q-70 -240 ${-62 + arm * 10} ${-150 + sway} L${-50 + arm * 8} ${-136 + sway}`} fill="none" {...S} strokeWidth={2} transform="translate(-6 0)" opacity={0} />
      <path d={`M34 -250 Q${70 + arm * 14} ${-230 + arm * 10} ${86 + arm * 34} ${-170 + arm * 6 + sway}`} fill="none" {...S} strokeWidth={14} stroke={GOWN} />
      <circle cx={0} cy={-285} r={34} fill={GOWN} {...S} />
      <path d="M-28 -276 Q0 -250 28 -276" fill={BLUE} opacity={0.75} {...S} strokeWidth={1.5} />
      <path d="M-30 -296 Q0 -312 30 -296" fill="none" {...S} strokeWidth={1.5} opacity={0.5} />
    </g>
  );
};

const Mop: React.FC<{x: number; y: number; f: number; sweep?: number}> = ({x, y, f, sweep = 60}) => {
  const dx = Math.sin(f / 18) * sweep;
  return (
    <g transform={`translate(${x + dx} ${y})`}>
      <line x1={0} y1={0} x2={50} y2={-210} {...S} strokeWidth={6} stroke="#8A6E4A" />
      <rect x={-34} y={-6} width={96} height={18} rx={6} fill={AMBER} {...S} />
      <path d="M-30 12 q4 14 8 0 q4 14 8 0 q4 14 8 0 q4 14 8 0 q4 14 8 0 q4 14 8 0 q4 14 8 0" fill="none" {...S} strokeWidth={1.5} />
    </g>
  );
};

const Room: React.FC<{x?: number; y?: number; w?: number; h?: number; light?: boolean}> = ({x = 0, y = 0, w = 860, h = 620, light}) => (
  <g transform={`translate(${x} ${y})`}>
    <rect width={w} height={h} rx={8} fill={light ? '#F6F2E6' : TEAL} {...S} />
    <rect y={h - 130} width={w} height={130} fill="#C9C2AE" {...S} />
    <line x1={0} y1={h - 130} x2={w} y2={h - 130} {...S} />
    <rect x={w - 200} y={90} width={130} height={170} fill="#F7F4EA" {...S} />
    <line x1={w - 135} y1={90} x2={w - 135} y2={260} {...S} strokeWidth={1.5} />
    <rect x={60} y={24} width={w - 120} height={16} rx={6} fill="#FFF7DC" {...S} strokeWidth={1.5} />
  </g>
);

const Tag: React.FC<{x: number; y: number; text: string; color?: string; w?: number; rot?: number; a?: number}> = ({x, y, text, color = SAGE, w = 190, rot = 0, a = 1}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`} opacity={a}>
    <rect x={0} y={0} width={w} height={64} rx={10} fill={color} {...S} />
    <text x={w / 2} y={43} textAnchor="middle" fontFamily={FF} fontWeight={800} fontSize={30} fill="#fff">{text}</text>
  </g>
);

const Check: React.FC<{x: number; y: number; p: number; r?: number}> = ({x, y, p, r = 22}) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={r} fill={SAGE} opacity={p} {...S} strokeWidth={1.5} />
    <path d={`M${-r * 0.45} 0 L${-r * 0.1} ${r * 0.38} L${r * 0.5} ${-r * 0.35}`} fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={60} strokeDashoffset={60 * (1 - p)} />
  </g>
);

const Cross: React.FC<{x: number; y: number; p: number; r?: number}> = ({x, y, p, r = 22}) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={r} fill={ROSE} opacity={p} {...S} strokeWidth={1.5} />
    <path d={`M${-r * 0.4} ${-r * 0.4} L${r * 0.4} ${r * 0.4} M${r * 0.4} ${-r * 0.4} L${-r * 0.4} ${r * 0.4}`} stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={p} />
  </g>
);

const Arrow: React.FC<{x1: number; y1: number; x2: number; y2: number; p: number; color?: string; w?: number}> = ({x1, y1, x2, y2, p, color = AMBER_D, w = 8}) => {
  const ex = x1 + (x2 - x1) * p, ey = y1 + (y2 - y1) * p;
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const hx = (a: number) => ex - Math.cos(ang + a) * 26, hy = (a: number) => ey - Math.sin(ang + a) * 26;
  return (
    <g opacity={p > 0.02 ? 1 : 0}>
      <line x1={x1} y1={y1} x2={ex} y2={ey} stroke={color} strokeWidth={w} strokeLinecap="round" />
      <path d={`M${hx(0.5)} ${hy(0.5)} L${ex} ${ey} L${hx(-0.5)} ${hy(-0.5)}`} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
};

const Label: React.FC<{x: number; y: number; t: string; size?: number; color?: string; anchor?: 'start' | 'middle' | 'end'; a?: number; weight?: number}> = ({x, y, t, size = 30, color = GREEN, anchor = 'middle', a = 1, weight = 700}) => (
  <text x={x} y={y} textAnchor={anchor} fontFamily={FF} fontWeight={weight} fontSize={size} fill={color} opacity={a}>{t}</text>
);

const Box: React.FC<{x: number; y: number; w?: number; h?: number; color?: string; text?: string}> = ({x, y, w = 130, h = 100, color = '#C9A978', text}) => (
  <g transform={`translate(${x} ${y})`}>
    <rect width={w} height={h} rx={6} fill={color} {...S} />
    <line x1={0} y1={h * 0.3} x2={w} y2={h * 0.3} {...S} strokeWidth={1.5} />
    {text && <Label x={w / 2} y={h * 0.7} t={text} size={24} color={INK} />}
  </g>
);

/* ───────────── иллюстрации сцен (правая часть кадра 960×760) ───────────── */
const ArtTitle: React.FC<{f: number}> = ({f}) => (
  <svg width={960} height={760} viewBox="0 0 960 760">
    <Room x={50} y={60} w={860} h={640} />
    <Worker x={330} y={600} s={1.25} f={f} arm={0.2} />
    <Mop x={640} y={620} f={f} sweep={70} />
    <g opacity={prog(f, 40, 70)}>
      <Tag x={90} y={110} text="ЧИСТО" w={180} />
    </g>
  </svg>
);

const ArtWhy: React.FC<{f: number}> = ({f}) => {
  const dots = Array.from({length: 18}, (_, i) => i);
  return (
    <svg width={960} height={760} viewBox="0 0 960 760">
      <Room x={30} y={60} w={900} h={640} light />
      {/* аппарат серия 1 */}
      <rect x={90} y={330} width={220} height={250} rx={14} fill={BLUE} {...S} />
      <Label x={200} y={470} t="Серия А" size={34} color="#fff" />
      {/* флакон серии Б */}
      <g transform="translate(640 400)">
        <rect x={0} y={0} width={110} height={170} rx={16} fill="#F7F4EA" {...S} />
        <rect x={20} y={-30} width={70} height={36} rx={8} fill={SAGE} {...S} />
        <Label x={55} y={105} t="Б" size={44} color={INK} />
      </g>
      {dots.map((i) => {
        const t = ((f / 120 + i / dots.length) % 1);
        const x = 300 + t * 380 + Math.sin(i * 3 + f / 20) * 14;
        const y = 380 - Math.sin(t * Math.PI) * 150 + (i % 5) * 18;
        return <circle key={i} cx={x} cy={y} r={5 + (i % 3) * 2} fill={AMBER} opacity={0.85 * prog(f, 20, 50)} stroke={INK} strokeWidth={1} />;
      })}
      <Label x={440} y={140} t="перекрёстная контаминация" size={32} color={ROSE} a={prog(f, 60, 90)} weight={800} />
      <Arrow x1={330} y1={470} x2={620} y2={470} p={prog(f, 70, 130)} />
    </svg>
  );
};

const ArtTypes: React.FC<{f: number}> = ({f}) => {
  const cards = [
    {t: 'Текущая', s: 'в течение смены', c: '#D9E4DC', icon: 'sun'},
    {t: 'Межсерийная', s: 'между сериями', c: '#DDE3EA', icon: 'box'},
    {t: 'Генеральная', s: 'по графику', c: '#F1E3C2', icon: 'cal'},
  ];
  return (
    <svg width={960} height={760} viewBox="0 0 960 760">
      {cards.map((c, i) => {
        const p = prog(f, 20 + i * 70, 55 + i * 70);
        return (
          <g key={i} transform={`translate(${40 + i * 300} ${120 + (1 - p) * 60})`} opacity={p}>
            <rect width={270} height={520} rx={22} fill={c.c} {...S} />
            {c.icon === 'sun' && (<g transform="translate(135 150)"><circle r={42} fill={AMBER} {...S} />{Array.from({length: 8}).map((_, k) => <line key={k} x1={Math.cos(k * 0.785) * 56} y1={Math.sin(k * 0.785) * 56} x2={Math.cos(k * 0.785) * 76} y2={Math.sin(k * 0.785) * 76} {...S} />)}</g>)}
            {c.icon === 'box' && (<g transform="translate(40 100)"><Box x={0} y={60} w={90} h={70} color="#C9A978" /><Box x={110} y={60} w={90} h={70} color="#B8946B" /><Arrow x1={20} y1={30} x2={190} y2={30} p={1} w={6} /></g>)}
            {c.icon === 'cal' && (<g transform="translate(55 90)"><rect width={160} height={130} rx={12} fill="#fff" {...S} /><rect width={160} height={34} rx={12} fill={ROSE} {...S} />{Array.from({length: 12}).map((_, k) => <circle key={k} cx={26 + (k % 4) * 36} cy={64 + Math.floor(k / 4) * 22} r={5} fill={k === 9 ? AMBER_D : '#CFC7B2'} />)}</g>)}
            <Label x={135} y={330} t={c.t} size={29} color={GREEN} weight={800} />
            <Label x={135} y={380} t={c.s} size={24} color={INK} weight={500} />
          </g>
        );
      })}
      <Label x={480} y={700} t="периодичность и объём — по СОП предприятия" size={26} color={INK} weight={500} a={prog(f, 220, 250)} />
    </svg>
  );
};

const STEPS = ['Завершить серию, оформить документы', 'Убрать продукт, материалы, этикетки', 'Очистить оборудование и помещение', 'Дезинфекция по СОП', 'Осмотр, при необходимости смывы', 'Этикетка «Чисто», запись, допуск'];
const ArtBatch: React.FC<{f: number}> = ({f}) => (
  <svg width={960} height={760} viewBox="0 0 960 760">
    {STEPS.map((t, i) => {
      const p = prog(f, 40 + i * 190, 70 + i * 190);
      const y = 40 + i * 112;
      return (
        <g key={i} opacity={0.25 + p * 0.75}>
          <rect x={40} y={y} width={880} height={92} rx={16} fill={i === 5 ? '#F1E3C2' : '#F7F2E2'} {...S} />
          <circle cx={100} cy={y + 46} r={26} fill={AMBER} {...S} />
          <Label x={100} y={y + 57} t={String(i + 1)} size={30} color={INK} weight={800} />
          <Label x={150} y={y + 56} t={t} size={29} color={GREEN} anchor="start" weight={700} />
          <Check x={870} y={y + 46} p={p} />
        </g>
      );
    })}
  </svg>
);

const ArtGeneral: React.FC<{f: number}> = ({f}) => {
  const p = prog(f, 360, 900);
  const zones = [['Потолок, светильники', 90], ['Стены, двери', 210], ['Оборудование снаружи', 330], ['Пол, сливы', 470]] as const;
  return (
    <svg width={960} height={760} viewBox="0 0 960 760">
      <Room x={20} y={40} w={920} h={680} />
      <Box x={620} y={400} w={200} h={170} color={BLUE} />
      <Worker x={230} y={640} s={1.1} f={f} arm={0.6} />
      <Arrow x1={880} y1={90} x2={880} y2={640} p={p} />
      {zones.map(([t, y], i) => {
        const a = prog(f, 380 + i * 160, 420 + i * 160);
        return <Label key={i} x={560} y={y + 60} t={`${i + 1}. ${t}`} size={30} color={GREEN} a={a} />;
      })}
      <Label x={480} y={700} t="сверху вниз · от дальнего к выходу" size={26} color={INK} weight={500} a={prog(f, 1000, 1040)} />
    </svg>
  );
};

const ArtRules: React.FC<{f: number}> = ({f}) => (
  <svg width={960} height={760} viewBox="0 0 960 760">
    {[['Сверху вниз', 40, 'v'], ['От чистого к грязному', 340, 'h'], ['Очистка → дезинфекция', 640, 'f']].map(([t, x, k], i) => {
      const p = prog(f, 20 + i * 90, 70 + i * 90);
      return (
        <g key={i} transform={`translate(${x} 80)`} opacity={p}>
          <rect width={280} height={360} rx={20} fill="#F7F2E2" {...S} />
          {k === 'v' && <Arrow x1={140} y1={50} x2={140} y2={260} p={prog(f, 60 + i * 90, 120 + i * 90)} />}
          {k === 'h' && (<g><rect x={30} y={80} width={90} height={90} rx={10} fill={TEAL} {...S} /><rect x={160} y={80} width={90} height={90} rx={10} fill="#CDB892" {...S} /><Arrow x1={60} y1={230} x2={230} y2={230} p={1} /><Label x={75} y={140} t="Ч" size={32} color={GREEN} weight={800} /><Label x={205} y={140} t="Г" size={32} color={INK} weight={800} /></g>)}
          {k === 'f' && (<g><rect x={30} y={70} width={90} height={110} rx={12} fill={AMBER} {...S} /><rect x={160} y={70} width={90} height={110} rx={12} fill={BLUE} {...S} /><Arrow x1={60} y1={240} x2={230} y2={240} p={1} /></g>)}
          <foreignObject x={10} y={270} width={260} height={80}><div style={{fontFamily: FF, fontWeight: 800, fontSize: 24, lineHeight: 1.2, color: GREEN, textAlign: 'center'}}>{t as string}</div></foreignObject>
        </g>
      );
    })}
    <g opacity={prog(f, 330, 380)}>
      <rect x={40} y={500} width={880} height={170} rx={20} fill="#F1E3C2" {...S} />
      <Label x={480} y={560} t="Два и более дезинфектанта с разным механизмом" size={28} color={GREEN} />
      <Label x={480} y={605} t="периодически — спороцидное средство" size={28} color={INK} weight={500} />
      <Label x={480} y={650} t="классы A и B: стерильные средства (Прил. 1, п. 4.33–4.35)" size={24} color={INK} weight={500} />
    </g>
  </svg>
);

const ArtDocs: React.FC<{f: number}> = ({f}) => (
  <svg width={960} height={760} viewBox="0 0 960 760">
    <g transform="translate(60 40) rotate(-2)">
      <rect width={520} height={660} rx={14} fill="#FBF8EE" {...S} />
      <Label x={40} y={70} t="Журнал уборки" size={34} color={GREEN} anchor="start" weight={800} />
      {['Дата, время', 'Помещение', 'Исполнитель', 'Средства, концентрация', 'Подпись проверяющего'].map((t, i) => (
        <g key={i} opacity={prog(f, 20 + i * 40, 50 + i * 40)}>
          <line x1={40} y1={150 + i * 100} x2={480} y2={150 + i * 100} stroke={INK} strokeWidth={1.5} />
          <Label x={40} y={138 + i * 100} t={t} size={26} color={INK} anchor="start" weight={500} />
          <path d={`M${300 + i * 8} ${185 + i * 100} q20 -30 40 0 t40 0`} fill="none" stroke={BLUE} strokeWidth={3} opacity={prog(f, 40 + i * 40, 80 + i * 40)} />
        </g>
      ))}
    </g>
    <g transform="translate(620 180)" opacity={prog(f, 220, 260)}>
      <Tag x={0} y={0} text="ЧИСТО" w={260} color={SAGE} />
      <rect x={0} y={64} width={260} height={150} rx={10} fill="#fff" {...S} strokeWidth={1.5} />
      <Label x={20} y={110} t="Дата, время" size={24} color={INK} anchor="start" weight={500} />
      <Label x={20} y={150} t="Подпись" size={24} color={INK} anchor="start" weight={500} />
      <Label x={20} y={190} t="Серия / продукт" size={24} color={INK} anchor="start" weight={500} />
    </g>
  </svg>
);

const MISTAKES = ['Уборка «на глаз», без СОП', 'Один инвентарь для разных зон', 'Дезинфекция грязной поверхности', 'Нет этикетки и записи'];
const ArtMistakes: React.FC<{f: number}> = ({f}) => (
  <svg width={960} height={760} viewBox="0 0 960 760">
    {MISTAKES.map((t, i) => {
      const p = prog(f, 30 + i * 110, 70 + i * 110);
      const y = 40 + i * 170;
      return (
        <g key={i} opacity={p} transform={`translate(${(1 - p) * 60} 0)`}>
          <rect x={40} y={y} width={880} height={140} rx={18} fill="#F7F2E2" {...S} />
          <Cross x={110} y={y + 70} p={p} r={32} />
          <Label x={170} y={y + 82} t={t} size={36} color={GREEN} anchor="start" weight={700} />
        </g>
      );
    })}
  </svg>
);

const QUIZ = [
  {q: 'В каком порядке убирают помещение при генеральной уборке?', o: ['Снизу вверх', 'Сверху вниз', 'Как удобно'], a: 1},
  {q: 'Что выполняют первым?', o: ['Дезинфекцию', 'Очистку'], a: 1},
  {q: 'Когда можно начинать новую серию?', o: ['Сразу после остановки', 'После этикетки «Чисто», записи и допуска'], a: 1},
];
const ArtQuiz: React.FC<{f: number}> = ({f}) => {
  const per = 300;
  const i = Math.min(2, Math.floor(f / per));
  const lf = f - i * per;
  const q = QUIZ[i];
  const reveal = prog(lf, 190, 210);
  return (
    <svg width={960} height={760} viewBox="0 0 960 760">
      <Label x={480} y={70} t={`Вопрос ${i + 1} из 3`} size={30} color={AMBER_D} weight={800} />
      <foreignObject x={40} y={100} width={880} height={170}>
        <div style={{fontFamily: FF, fontWeight: 800, fontSize: 40, lineHeight: 1.25, color: GREEN, opacity: prog(lf, 0, 20)}}>{q.q}</div>
      </foreignObject>
      {q.o.map((t, k) => {
        const y = 300 + k * 130;
        const right = k === q.a;
        return (
          <g key={k} opacity={prog(lf, 30 + k * 25, 55 + k * 25)}>
            <rect x={40} y={y} width={880} height={104} rx={18} fill={right && reveal > 0.5 ? '#D3E3D0' : '#F7F2E2'} {...S} />
            <Label x={90} y={y + 66} t={`${'АБВ'[k]}.`} size={36} color={AMBER_D} anchor="start" weight={800} />
            <Label x={150} y={y + 66} t={t} size={29} color={GREEN} anchor="start" />
            {right && <Check x={870} y={y + 52} p={reveal} r={26} />}
          </g>
        );
      })}
    </svg>
  );
};

const ArtOutro: React.FC<{f: number}> = ({f}) => (
  <svg width={960} height={760} viewBox="0 0 960 760">
    <Room x={50} y={80} w={860} h={600} light />
    <Worker x={300} y={620} s={1.2} f={f} arm={0.2} />
    <Tag x={560} y={440} text="ЧИСТО" w={220} rot={-4} a={prog(f, 40, 70)} />
    <Check x={760} y={470} p={prog(f, 70, 100)} r={34} />
  </svg>
);

/* ───────────── сценарий урока ───────────── */
const SCENES: Scene[] = [
  {
    sec: 14, kicker: 'Урок · фармацевтическое производство', title: 'Генеральная и межсерийная уборка', Art: ArtTitle,
    narr: ['Урок о двух видах уборки на фармацевтическом производстве: межсерийной и генеральной.', 'Чистота здесь — это не внешний вид, а часть качества и безопасности лекарства.'],
  },
  {
    sec: 28, kicker: 'Зачем это нужно', title: 'Остатки прошлой серии — риск для следующей', Art: ArtWhy,
    bullets: ['Остатки продукта', 'Частицы и пыль', 'Микроорганизмы', 'Остатки дезинфицирующих средств'],
    narr: ['Любой остаток прошлой серии — это потенциальная примесь в следующей.', 'Правила GMP называют это перекрёстной контаминацией: продукт загрязняется остатками другого продукта, частицами или микроорганизмами.', 'Поэтому уборка — это регламентированный и контролируемый процесс.', 'Всё, что делают руками, описано в СОП и подтверждено записью.'],
  },
  {
    sec: 34, kicker: 'Виды уборки', title: 'Три уровня: текущая, межсерийная, генеральная', Art: ArtTypes,
    bullets: ['Текущая — в течение смены: пол, поверхности, отходы', 'Межсерийная — между сериями: убрать всё от прошлой серии', 'Генеральная — по графику: помещение целиком, включая труднодоступные места'],
    narr: ['Есть три уровня уборки. Названия и периодичность задаёт СОП вашего предприятия.', 'Текущая уборка идёт в течение смены: пол, рабочие поверхности, отходы.', 'Межсерийная проводится между сериями: цель — убрать всё, что осталось от предыдущей серии.', 'Генеральная выполняется по графику и охватывает помещение целиком. При смене продукта требования обычно строже, чем между сериями одного продукта.'],
  },
  {
    sec: 42, kicker: 'Межсерийная уборка', title: 'Порядок действий между сериями', note: 'Серия — партия продукции. Названия этапов и их состав определяет СОП предприятия.', Art: ArtBatch,
    narr: ['Межсерийная уборка начинается после завершения серии и оформления документов.', 'Сначала убираем всё лишнее: остатки продукта, материалы, отходы, этикетки и документы прошлой серии.', 'Затем очищаем оборудование и помещение строго по СОП и, если требуется, проводим дезинфекцию.', 'Дальше — осмотр: всё должно быть чисто, а при необходимости это подтверждают смывы и анализ.', 'Только потом ставим этикетку «Чисто», делаем запись в журнале и получаем разрешение на следующую серию.'],
  },
  {
    sec: 42, kicker: 'Генеральная уборка', title: 'Полная уборка по графику', Art: ArtGeneral,
    bullets: ['Освободить помещение, защитить оборудование', 'Работать сверху вниз', 'Не пропускать углы, стыки, основания, решётки', 'После очистки — дезинфекция и контроль'],
    narr: ['Генеральная уборка — полная уборка помещения по графику, обычно с остановкой производства.', 'Сначала освобождаем помещение и защищаем оборудование, которое нельзя мочить.', 'Работаем сверху вниз: потолок и светильники, стены и двери, оборудование снаружи, в конце — пол и сливы.', 'Не забываем места, которые не трогают каждый день: углы, стыки, основания оборудования, решётки.', 'После очистки — дезинфекция, затем контроль: помещение должно быть готово к работе.'],
  },
  {
    sec: 38, kicker: 'Правила, которые не нарушают', title: 'Порядок, средства, остатки', bullets: ['Движение: сверху вниз, от чистого к грязному', 'Сначала очистка, потом дезинфекция', 'Разные дезинфектанты, периодически спороцидное', 'Растворы — только в пределах срока годности'], Art: ArtRules,
    narr: ['Три правила движения: сверху вниз, от чистого к грязному, от дальнего угла к выходу.', 'Сначала очистка, потом дезинфекция: на грязной поверхности дезинфектант работает хуже. Это прямо сказано в требованиях GMP.', 'Одного дезинфектанта недостаточно: берут средства с разным механизмом действия и периодически — спороцидное.', 'После дезинфекции остатки средств удаляют. В зонах классов A и B средства должны быть стерильными.', 'Приготовленные растворы используют только в пределах установленного срока годности.'],
  },
  {
    sec: 30, kicker: 'Документы', title: 'Не записано — значит, не сделано', Art: ArtDocs,
    bullets: ['Журнал: дата, помещение, исполнитель, средства', 'Этикетка статуса «Чисто»', 'Валидация очистки и дезинфекции', 'Контроль службой обеспечения качества'],
    narr: ['Каждая уборка подтверждается записью в журнале: дата, помещение, исполнитель, средства и подпись проверяющего.', 'Статус помещения и оборудования отмечают этикеткой: «Чисто», дата, время и подпись.', 'Процессы очистки и дезинфекции проходят валидацию, а за результатом следит служба обеспечения качества.'],
  },
  {
    sec: 28, kicker: 'Типичные ошибки', title: 'Чего нельзя делать', note: 'Сомневаетесь — остановитесь и сообщите руководителю.', Art: ArtMistakes,
    narr: ['Убирать «на глаз», не по СОП.', 'Использовать один инвентарь в разных зонах.', 'Дезинфицировать грязную поверхность или не удалять остатки дезинфектанта.', 'Забыть про этикетку и запись. Если сомневаетесь — остановитесь и сообщите руководителю.'],
  },
  {
    sec: 30, kicker: 'Проверьте себя', title: 'Мини-тест из трёх вопросов', note: 'Правильный ответ отмечается в конце каждого вопроса.', Art: ArtQuiz,
    narr: ['Вопрос первый: в каком порядке убирают помещение? Правильно — сверху вниз.', 'Вопрос второй: что первым? Очистка, потом дезинфекция.', 'Вопрос третий: когда начинать новую серию? Только после этикетки «Чисто», записи и допуска.'],
  },
  {
    sec: 20, kicker: 'Итоги', title: 'Что запомнить', Art: ArtOutro,
    bullets: ['Межсерийная защищает следующую серию', 'Генеральная возвращает помещению исходную чистоту', 'Работают СОП, порядок, дезинфекция и записи'],
    narr: ['Межсерийная уборка защищает следующую серию от остатков предыдущей.', 'Генеральная возвращает помещению исходное чистое состояние.', 'Обе работают, только если соблюдены СОП, порядок, дезинфекция и записи.'],
  },
];

const starts: number[] = [];
{
  let t = 0;
  for (const s of SCENES) { starts.push(t); t += Math.round(s.sec * FPS); }
}
export const FARM_FRAMES = SCENES.reduce((a, s) => a + Math.round(s.sec * FPS), 0);

/* ───────────── сборка ───────────── */
const Bullets: React.FC<{items: string[]; f: number; dur: number}> = ({items, f, dur}) => (
  <div style={{display: 'flex', flexDirection: 'column', gap: 22, marginTop: 34}}>
    {items.map((t, i) => {
      const p = prog(f, 60 + (i * (dur - 160)) / items.length, 90 + (i * (dur - 160)) / items.length);
      return (
        <div key={i} style={{display: 'flex', gap: 18, alignItems: 'flex-start', opacity: p, transform: `translateX(${(1 - p) * -30}px)`}}>
          <div style={{width: 16, height: 16, borderRadius: 8, background: AMBER, border: `2px solid ${INK}`, marginTop: 14, flex: 'none'}} />
          <div style={{fontFamily: FF, fontWeight: 700, fontSize: 36, lineHeight: 1.3, color: GREEN}}>{t}</div>
        </div>
      );
    })}
  </div>
);

const Subtitle: React.FC<{lines: string[]; f: number; dur: number}> = ({lines, f, dur}) => {
  const per = dur / lines.length;
  const i = Math.min(lines.length - 1, Math.floor(f / per));
  const lf = f - i * per;
  const a = Math.min(prog(lf, 0, 10), 1 - prog(lf, per - 8, per));
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 56, display: 'flex', justifyContent: 'center', opacity: i === lines.length - 1 && lf > per - 8 ? 1 : a}}>
      <div style={{maxWidth: 1540, padding: '16px 44px', borderRadius: 26, background: 'rgba(255,255,255,0.82)', backdropFilter: 'blur(14px)', border: `1.5px solid ${INK}33`, fontFamily: FF, fontWeight: 700, fontSize: 38, lineHeight: 1.3, color: GREEN, textAlign: 'center'}}>{lines[i]}</div>
    </div>
  );
};

const SceneView: React.FC<{sc: Scene; idx: number}> = ({sc, idx}) => {
  const f = useCurrentFrame();
  const dur = Math.round(sc.sec * FPS);
  const fadeIn = prog(f, 0, 14);
  const fadeOut = 1 - prog(f, dur - 12, dur);
  const zoom = 1 + (f / dur) * 0.035;
  const A = sc.Art;
  const hasBullets = !!sc.bullets;
  return (
    <AbsoluteFill style={{opacity: Math.min(fadeIn, fadeOut)}}>
      <div style={{position: 'absolute', left: 90, top: 90, width: hasBullets || idx === 0 ? 800 : 800}}>
        <div style={{fontFamily: FF, fontWeight: 800, fontSize: 28, letterSpacing: 3, textTransform: 'uppercase', color: AMBER_D, opacity: prog(f, 4, 24)}}>{sc.kicker}</div>
        <div style={{fontFamily: FF, fontWeight: 800, fontSize: idx === 0 ? 76 : 58, lineHeight: 1.12, color: GREEN, marginTop: 18, opacity: prog(f, 10, 34), transform: `translateY(${(1 - prog(f, 10, 34)) * 24}px)`}}>{sc.title}</div>
        {sc.note && <div style={{fontFamily: FF, fontWeight: 500, fontSize: 32, lineHeight: 1.4, color: '#4A473E', marginTop: 30, opacity: prog(f, 40, 70)}}>{sc.note}</div>}
        {sc.bullets && <Bullets items={sc.bullets} f={f} dur={dur} />}
      </div>
      <div style={{position: 'absolute', right: 40, top: 100, width: 960, height: 760, transform: `scale(${0.9 * zoom})`, transformOrigin: 'center'}}>
        <A f={f} />
      </div>
      <Subtitle lines={sc.narr} f={f} dur={dur} />
    </AbsoluteFill>
  );
};

export const FarmUborka: React.FC = () => {
  loadFarmFonts();
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: `radial-gradient(ellipse at 30% 20%, ${PAPER} 0%, ${PAPER2} 100%)`}}>
      <AbsoluteFill style={{backgroundImage: `url(${staticFile('noise.png')})`, opacity: 0.12, mixBlendMode: 'multiply'}} />
      <Audio src={staticFile('music/ambient.wav')} volume={0.07} loop />
      {SCENES.map((sc, i) => (
        <Sequence key={i} from={starts[i]} durationInFrames={Math.round(sc.sec * FPS)}>
          <SceneView sc={sc} idx={i} />
        </Sequence>
      ))}
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 14, textAlign: 'center', fontFamily: FF, fontWeight: 500, fontSize: 18, color: '#4A473E', opacity: 0.7}}>
        Учебный материал. Средства, концентрации, время и периодичность — по СОП вашего предприятия. Основа: Правила GMP ЕАЭС (Решение Совета ЕЭК № 77), Приложение 1, п. 4.33–4.36, 5.4.
      </div>
      <AbsoluteFill style={{boxShadow: 'inset 0 0 220px rgba(46,43,40,0.22)', pointerEvents: 'none'}} />
      <div style={{position: 'absolute', left: 0, bottom: 0, height: 6, width: `${(f / FARM_FRAMES) * 100}%`, background: AMBER}} />
    </AbsoluteFill>
  );
};

export const FarmCover: React.FC = () => {
  loadFarmFonts();
  return (
  <AbsoluteFill style={{background: `radial-gradient(ellipse at 30% 20%, ${PAPER} 0%, ${PAPER2} 100%)`}}>
    <div style={{position: 'absolute', left: 90, top: 280, width: 800}}>
      <div style={{fontFamily: FF, fontWeight: 800, fontSize: 30, letterSpacing: 3, color: AMBER_D}}>УРОК · GMP</div>
      <div style={{fontFamily: FF, fontWeight: 800, fontSize: 84, lineHeight: 1.1, color: GREEN, marginTop: 20}}>Генеральная и межсерийная уборка</div>
    </div>
    <div style={{position: 'absolute', right: 40, top: 120, width: 960, height: 760}}><ArtTitle f={30} /></div>
  </AbsoluteFill>
  );
};
