import { toFaDigits } from '../../lib/persian';
import s from './DonutTimer.module.css';

/* The OTP countdown told as a tiny bakery story:
   mix → knead → shape → bake → ready → chocolate glaze.
   `remaining` / `total` are seconds. The story plays in STORY_SECONDS (much
   shorter than the code's life, so people see the donut finished); the bar
   and the clock still follow the real countdown. */

const STORY_SECONDS = 30;

const STAGES = [
  { until: 0.18, key: 'mix', text: 'دارم خمیرشو هم می‌زنم…' },
  { until: 0.36, key: 'knead', text: 'ورزش می‌دم که پف کنه…' },
  { until: 0.52, key: 'shape', text: 'قالبش می‌زنم؛ شکل دونات!' },
  { until: 0.76, key: 'bake', text: 'رفت توی فر، داره طلایی می‌شه…' },
  { until: 0.88, key: 'ready', text: 'پخته شد! ببین چه خوشگله ✨' },
  { until: 1.01, key: 'glaze', text: 'شکلات داغ روش می‌ریزم… 🍫' },
] as const;

const RAW = [243, 223, 193];
const GOLD = [214, 150, 76];
const mix = (t: number) => {
  const c = RAW.map((r, i) => Math.round(r + (GOLD[i] - r) * Math.min(1, Math.max(0, t))));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
};
const shade = (rgb: string, k: number) => rgb.replace(/\d+/g, (v) => String(Math.round(Number(v) * k)));

export function DonutTimer({ remaining, total }: { remaining: number; total: number }) {
  const p = Math.min(1, Math.max(0, 1 - remaining / total)); // the code's life, for the bar
  const expired = remaining <= 0;
  const story = Math.min(1, Math.max(0, (total - remaining) / Math.min(STORY_SECONDS, total)));
  const done = expired || story >= 1; // the donut is finished
  const idx = done ? STAGES.length - 1 : STAGES.findIndex((st) => story < st.until);
  const stage = STAGES[idx];
  const from = idx === 0 ? 0 : STAGES[idx - 1].until;
  const local = done ? 1 : Math.min(1, (story - from) / (stage.until - from)); // progress inside this stage

  const mm = Math.floor(Math.max(0, remaining) / 60);
  const ss = Math.max(0, remaining) % 60;

  return (
    <div className={s.wrap}>
      <div className={s.stageCard} aria-hidden>
        <svg viewBox="0 0 240 170" className={s.scene} key={done ? 'done' : stage.key}>
          {stage.key === 'mix' && <Mix />}
          {stage.key === 'knead' && <Knead />}
          {stage.key === 'shape' && <Shape />}
          {stage.key === 'bake' && <Bake t={local} />}
          {stage.key === 'ready' && <Ready />}
          {stage.key === 'glaze' && <Glaze t={done ? 1 : local} done={done} />}
        </svg>

        <ol className={s.steps}>
          {STAGES.map((st, i) => (
            <li key={st.key} className={i < idx || done ? s.stepDone : i === idx ? s.stepNow : ''} />
          ))}
        </ol>
      </div>

      <p className={s.caption} aria-live="polite">
        {expired ? 'دونات آماده شد، ولی کد منقضی شد! 😅' : done ? 'دوناتت آماده‌ست! 🍩 حالا نوبت کده…' : stage.text}
      </p>

      <div className={s.bar} aria-hidden>
        <span style={{ width: `${p * 100}%` }} />
      </div>
      <p className={s.clock}>
        {expired ? (
          'زمان کد تموم شد'
        ) : (
          <>
            <bdi dir="ltr" className={s.digits}>
              {toFaDigits(`${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`)}
            </bdi>{' '}
            تا انقضای کد
          </>
        )}
      </p>
    </div>
  );
}

/* ---------- pieces ---------- */

const Board = () => <rect x="34" y="138" width="172" height="12" rx="6" fill="#c8915c" stroke="#a06a3a" strokeWidth="1.5" />;

function DonutShape({ cx, cy, color, scale = 1, hole = '#fff8ee' }: { cx: number; cy: number; color: string; scale?: number; hole?: string }) {
  return (
    <g transform={`translate(${cx} ${cy}) scale(${scale})`}>
      <ellipse cx="0" cy="20" rx="40" ry="8" fill="rgba(59,31,26,.12)" />
      <ellipse cx="0" cy="7" rx="42" ry="27" fill={shade(color, 0.82)} />
      <ellipse cx="0" cy="0" rx="42" ry="27" fill={color} />
      <ellipse cx="-12" cy="-9" rx="16" ry="6" fill="rgba(255,255,255,.28)" transform="rotate(-12)" />
      <ellipse cx="0" cy="1" rx="13" ry="8" fill={shade(color, 0.7)} />
      <ellipse cx="0" cy="3" rx="11" ry="6" fill={hole} />
    </g>
  );
}

function Mix() {
  return (
    <g>
      <g className={s.puffs}>
        <circle cx="96" cy="70" r="5" fill="#fff" />
        <circle cx="146" cy="66" r="4" fill="#fff" />
        <circle cx="122" cy="60" r="3" fill="#fff" />
      </g>
      <g className={s.whisk} style={{ transformOrigin: '120px 100px' }}>
        <line x1="120" y1="100" x2="150" y2="26" stroke="#8a5a3a" strokeWidth="6" strokeLinecap="round" />
        <path d="M120 100 q-14 -18 6 -30 q20 12 6 30 q-4 -14 -12 0" fill="none" stroke="#b9b2a8" strokeWidth="2.5" />
      </g>
      <path d="M56 96 Q58 152 120 154 Q182 152 184 96 Z" fill="#fff" stroke="#e7d6c3" strokeWidth="2" />
      <ellipse cx="120" cy="96" rx="64" ry="14" fill="#fbf1e3" stroke="#e7d6c3" strokeWidth="2" />
      <ellipse cx="120" cy="98" rx="52" ry="9" fill="#f3dfc1" className={s.batter} />
      <path d="M70 120 q50 14 100 0" fill="none" stroke="#a3243b" strokeWidth="5" opacity=".85" />
      <path d="M74 132 q46 12 92 0" fill="none" stroke="#fcefdc" strokeWidth="4" />
    </g>
  );
}

function Knead() {
  return (
    <g>
      <Board />
      <g className={s.squash} style={{ transformOrigin: '120px 138px' }}>
        <ellipse cx="120" cy="120" rx="36" ry="19" fill="#f3dfc1" />
        <ellipse cx="108" cy="112" rx="12" ry="5" fill="#fff6e8" />
      </g>
      <g className={s.pin}>
        <rect x="58" y="80" width="124" height="16" rx="8" fill="#d8a874" stroke="#a06a3a" strokeWidth="1.5" />
        <rect x="40" y="84" width="22" height="8" rx="4" fill="#a3243b" />
        <rect x="178" y="84" width="22" height="8" rx="4" fill="#a3243b" />
        <line x1="70" y1="85" x2="170" y2="85" stroke="#f0cfa5" strokeWidth="2" strokeLinecap="round" />
      </g>
      <g fill="#fff" className={s.puffs}>
        <circle cx="70" cy="128" r="3" />
        <circle cx="172" cy="126" r="2.5" />
      </g>
    </g>
  );
}

function Shape() {
  return (
    <g>
      <Board />
      <ellipse cx="120" cy="132" rx="66" ry="11" fill="#f3dfc1" />
      <g className={s.newRing}>
        <DonutShape cx={120} cy={120} color="rgb(243,223,193)" scale={0.62} hole="#f3dfc1" />
      </g>
      <g className={s.cutter}>
        <ellipse cx="120" cy="96" rx="30" ry="12" fill="none" stroke="#a3243b" strokeWidth="5" />
        <ellipse cx="120" cy="96" rx="9" ry="4" fill="none" stroke="#a3243b" strokeWidth="3" />
        <rect x="114" y="62" width="12" height="26" rx="5" fill="#a3243b" />
      </g>
    </g>
  );
}

function Bake({ t }: { t: number }) {
  return (
    <g>
      <g className={s.heat} fill="none" stroke="#d9773a" strokeWidth="3" strokeLinecap="round">
        <path d="M92 30 q6 -8 0 -16 q-6 -8 0 -16" />
        <path d="M120 28 q6 -8 0 -16 q-6 -8 0 -16" />
        <path d="M148 30 q6 -8 0 -16 q-6 -8 0 -16" />
      </g>
      <rect x="52" y="38" width="136" height="112" rx="16" fill="#5a2d1e" />
      <rect x="52" y="38" width="136" height="16" rx="8" fill="#a3243b" />
      <circle cx="72" cy="46" r="4" fill="#fcefdc" />
      <circle cx="88" cy="46" r="4" fill="#fcefdc" />
      <circle cx="168" cy="46" r="5" fill="#f6c42f" className={s.lamp} />
      <rect x="70" y="62" width="100" height="72" rx="12" fill="#2b130b" />
      <defs>
        <radialGradient id="oven-glow" cx="50%" cy="80%" r="70%">
          <stop offset="0" stopColor="#ffb357" stopOpacity=".85" />
          <stop offset="1" stopColor="#ff7a2f" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="70" y="62" width="100" height="72" rx="12" fill="url(#oven-glow)" className={s.windowGlow} />
      <DonutShape cx={120} cy={100} color={mix(t)} scale={0.72} hole="#3a1a0f" />
      <rect x="70" y="62" width="100" height="72" rx="12" fill="none" stroke="#fcefdc" strokeWidth="3" />
      <line x1="84" y1="70" x2="100" y2="70" stroke="rgba(255,255,255,.35)" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

function Sparkle({ x, y, d }: { x: number; y: number; d: number }) {
  return (
    <path
      d={`M${x} ${y - 8} L${x + 2} ${y - 2} L${x + 8} ${y} L${x + 2} ${y + 2} L${x} ${y + 8} L${x - 2} ${y + 2} L${x - 8} ${y} L${x - 2} ${y - 2} Z`}
      fill="#f6c42f"
      className={s.sparkle}
      style={{ animationDelay: `${d}s` }}
    />
  );
}

function Ready() {
  return (
    <g>
      <g className={s.pop} style={{ transformOrigin: '120px 110px' }}>
        <DonutShape cx={120} cy={100} color={mix(1)} />
      </g>
      <Sparkle x={62} y={60} d={0} />
      <Sparkle x={180} y={54} d={0.4} />
      <Sparkle x={190} y={118} d={0.8} />
      <Sparkle x={52} y={122} d={1.1} />
    </g>
  );
}

const SPRINKLES = [
  [-22, -10, 20, '#e8485a'],
  [18, -14, -30, '#5ab4e6'],
  [28, 4, 60, '#f6c42f'],
  [-30, 6, -50, '#78c878'],
  [-6, -18, 10, '#fff'],
  [8, 12, 80, '#be78dc'],
  [-18, 14, 35, '#f6c42f'],
  [32, -6, -10, '#e8485a'],
] as const;

function Glaze({ t, done }: { t: number; done: boolean }) {
  const cover = Math.min(1, t * 1.25); // glaze reaches the edge a bit before the end
  const n = Math.round(SPRINKLES.length * Math.max(0, (t - 0.55) / 0.45));
  return (
    <g className={done ? s.wiggle : ''} style={{ transformOrigin: '120px 110px' }}>
      <DonutShape cx={120} cy={104} color={mix(1)} />
      <defs>
        <clipPath id="glaze-pour">
          <rect x="70" y="74" width="100" height={10 + 52 * cover} />
        </clipPath>
      </defs>
      <g clipPath="url(#glaze-pour)">
        <path
          d="M80 98 C80 80 160 80 160 98 C160 106 156 112 152 110 C150 118 146 120 144 112 C138 118 132 116 130 110 C124 120 116 120 112 110 C106 118 100 116 98 110 C94 118 88 116 86 108 C82 110 80 104 80 98 Z"
          fill="#4a2418"
        />
        <ellipse cx="120" cy="98" rx="13" ry="8" fill="#3a1a0f" />
        <ellipse cx="120" cy="100" rx="11" ry="6" fill="#fff8ee" />
        <ellipse cx="104" cy="90" rx="10" ry="3" fill="rgba(255,255,255,.25)" transform="rotate(-10 104 90)" />
      </g>
      {!done && cover < 1 && (
        <g>
          <rect x="118.5" y="30" width="5" height={44 + 10 * cover} rx="2.5" fill="#4a2418" className={s.stream} />
          <g transform="rotate(-28 121 30)">
            <path d="M118 30 L126 30 L132 20 L160 20 L158 46 Q157 52 151 52 L137 52 Q131 52 130 46 Z" fill="#a3243b" />
            <ellipse cx="146" cy="20" rx="14" ry="4" fill="#4a2418" />
            <path d="M160 26 q10 2 8 12 q-2 8 -10 6" fill="none" stroke="#a3243b" strokeWidth="4" />
            <path d="M136 30 h18" stroke="#fcefdc" strokeWidth="3" strokeLinecap="round" />
          </g>
        </g>
      )}
      {SPRINKLES.slice(0, n).map(([x, y, r, c], i) => (
        <g key={i} transform={`rotate(${r} ${120 + x} ${98 + y})`}>
          <rect x={120 + x - 4} y={98 + y - 1.5} width="8" height="3" rx="1.5" fill={c} className={s.sprinkle} />
        </g>
      ))}
    </g>
  );
}
