// ===== Anime-style avatars (big eyes, colorful hair, anime expressions) =====
const SKIN = { pale:'#FFE0CC', fair:'#FFD4B8', warm:'#F4C0A0', tan:'#D9A380', brown:'#B07C56', dark:'#7A4E36' };

const CONFIGS = {
  av1:  { bg:'#FFE4E9', skin:SKIN.pale, hair:'#FF6B9D', hairStyle:'long',    eye:'#6D28D9', shirt:'#F472B6', expr:'smile',   acc:'hairpin' },
  av2:  { bg:'#DBEAFE', skin:SKIN.fair, hair:'#1E40AF', hairStyle:'spiky',   eye:'#0EA5E9', shirt:'#3B82F6', expr:'determined', acc:'headband', accColor:'#EF4444' },
  av3:  { bg:'#FEF3C7', skin:SKIN.warm, hair:'#F59E0B', hairStyle:'long',    eye:'#B45309', shirt:'#FBBF24', expr:'happy',   acc:'catEars', accColor:'#D97706' },
  av4:  { bg:'#E0E7FF', skin:SKIN.pale, hair:'#C7D2FE', hairStyle:'long',    eye:'#6366F1', shirt:'#A5B4FC', expr:'closed',  acc:'halo', accColor:'#FCD34D' },
  av5:  { bg:'#FCE7F3', skin:SKIN.fair, hair:'#EC4899', hairStyle:'twin',    eye:'#BE185D', shirt:'#F9A8D4', expr:'wink',    acc:'bow', accColor:'#831843' },
  av6:  { bg:'#DCFCE7', skin:SKIN.warm, hair:'#16A34A', hairStyle:'short',   eye:'#15803D', shirt:'#22C55E', expr:'smile',   acc:'none' },
  av7:  { bg:'#F3E8FF', skin:SKIN.fair, hair:'#A855F7', hairStyle:'long',    eye:'#7E22CE', shirt:'#C084FC', expr:'happy',   acc:'hairpin', accColor:'#FCD34D' },
  av8:  { bg:'#1E293B', skin:SKIN.pale, hair:'#F8FAFC', hairStyle:'spiky',   eye:'#F43F5E', shirt:'#334155', expr:'determined', acc:'eyepatch', accColor:'#111' },
  av9:  { bg:'#FFEDD5', skin:SKIN.tan,  hair:'#7C2D12', hairStyle:'short',   eye:'#B45309', shirt:'#F97316', expr:'smile',   acc:'none' },
  av10: { bg:'#E0F2FE', skin:SKIN.fair, hair:'#0EA5E9', hairStyle:'long',    eye:'#0369A1', shirt:'#38BDF8', expr:'happy',   acc:'hairpin', accColor:'#F472B6' },
  av11: { bg:'#FEE2E2', skin:SKIN.pale, hair:'#DC2626', hairStyle:'twin',    eye:'#991B1B', shirt:'#EF4444', expr:'smile',   acc:'catEars', accColor:'#111' },
  av12: { bg:'#F0FDF4', skin:SKIN.fair, hair:'#84CC16', hairStyle:'long',    eye:'#4D7C0F', shirt:'#A3E635', expr:'wink',    acc:'headband', accColor:'#65A30D' },
  av13: { bg:'#312E81', skin:SKIN.pale, hair:'#C4B5FD', hairStyle:'long',    eye:'#E879F9', shirt:'#8B5CF6', expr:'happy',   acc:'halo', accColor:'#FCD34D' },
  av14: { bg:'#FEF3C7', skin:SKIN.warm, hair:'#EA580C', hairStyle:'short',   eye:'#9A3412', shirt:'#FB923C', expr:'determined', acc:'headband', accColor:'#FCD34D' },
  av15: { bg:'#FCE7F3', skin:SKIN.pale, hair:'#FBCFE8', hairStyle:'twin',    eye:'#DB2777', shirt:'#F9A8D4', expr:'closed',  acc:'bow', accColor:'#EC4899' },
  av16: { bg:'#E0E7FF', skin:SKIN.fair, hair:'#4338CA', hairStyle:'long',    eye:'#6366F1', shirt:'#818CF8', expr:'smile',   acc:'hairpin', accColor:'#F472B6' },
  av17: { bg:'#1E1B4B', skin:SKIN.pale, hair:'#000000', hairStyle:'spiky',   eye:'#EF4444', shirt:'#4C1D95', expr:'determined', acc:'catEars', accColor:'#1F2937' },
  av18: { bg:'#ECFCCB', skin:SKIN.warm, hair:'#65A30D', hairStyle:'short',   eye:'#365314', shirt:'#84CC16', expr:'happy',   acc:'halo', accColor:'#FCD34D' },
  av19: { bg:'#FFE4E6', skin:SKIN.fair, hair:'#E11D48', hairStyle:'long',    eye:'#BE123C', shirt:'#F43F5E', expr:'wink',    acc:'catEars', accColor:'#111' },
  av20: { bg:'#CFFAFE', skin:SKIN.pale, hair:'#22D3EE', hairStyle:'twin',    eye:'#0891B2', shirt:'#67E8F9', expr:'smile',   acc:'bow', accColor:'#F472B6' }
};

export const AVATAR_IDS = Object.keys(CONFIGS);

function BackHair(cfg) {
  const { hairStyle, hair } = cfg;
  if (hairStyle === 'long') return (
    <path d="M 20 55 Q 15 30 30 22 Q 50 15 70 22 Q 85 30 80 55 Q 82 70 80 85 L 72 85 Q 78 65 74 50 L 26 50 Q 22 65 28 85 L 20 85 Q 18 70 20 55 Z" fill={hair}/>
  );
  if (hairStyle === 'twin') return (<g>
    <ellipse cx="16" cy="55" rx="12" ry="18" fill={hair}/>
    <ellipse cx="84" cy="55" rx="12" ry="18" fill={hair}/>
    <path d="M 22 50 Q 22 26 50 24 Q 78 26 78 50 Q 74 34 50 34 Q 26 34 22 50 Z" fill={hair}/>
  </g>);
  return null;
}

function FrontHair(cfg) {
  const { hairStyle, hair } = cfg;
  if (hairStyle === 'spiky') return (
    <path d="M 22 50 L 26 40 L 30 46 L 34 28 L 40 40 L 44 22 L 48 36 L 52 18 L 56 36 L 60 22 L 64 40 L 68 28 L 72 46 L 76 40 L 78 50 Q 76 30 50 26 Q 24 30 22 50 Z" fill={hair}/>
  );
  if (hairStyle === 'short') return (
    <path d="M 22 50 Q 22 24 50 22 Q 78 24 78 50 L 74 50 Q 74 32 50 32 Q 26 32 26 50 Z" fill={hair}/>
  );
  if (hairStyle === 'twin') return (
    <path d="M 24 50 Q 24 26 50 24 Q 76 26 76 50 Q 74 38 66 34 Q 60 42 50 40 Q 40 42 34 34 Q 26 38 24 50 Z" fill={hair}/>
  );
  // long
  return (
    <path d="M 22 55 Q 20 30 50 24 Q 80 30 78 55 L 74 55 Q 70 40 62 36 Q 58 44 50 42 Q 42 44 38 36 Q 30 40 26 55 Z" fill={hair}/>
  );
}

function AnimeEyes(cfg) {
  const { eye, expr } = cfg;
  if (expr === 'closed') return (<g>
    <path d="M 32 48 Q 38 44 46 48" stroke="#222" strokeWidth="2.2" fill="none" strokeLinecap="round"/>
    <path d="M 54 48 Q 62 44 68 48" stroke="#222" strokeWidth="2.2" fill="none" strokeLinecap="round"/>
  </g>);
  if (expr === 'wink') return (<g>
    <ellipse cx="38" cy="48" rx="6" ry="7" fill="#fff" stroke="#222" strokeWidth="1.5"/>
    <ellipse cx="38" cy="49" rx="4.2" ry="5.5" fill={eye}/>
    <ellipse cx="39" cy="47" rx="1.5" ry="1.8" fill="#fff"/>
    <path d="M 56 48 Q 61 44 66 48" stroke="#222" strokeWidth="2.2" fill="none" strokeLinecap="round"/>
  </g>);
  return (<g>
    <ellipse cx="38" cy="48" rx="6" ry="7" fill="#fff" stroke="#222" strokeWidth="1.5"/>
    <ellipse cx="62" cy="48" rx="6" ry="7" fill="#fff" stroke="#222" strokeWidth="1.5"/>
    <ellipse cx="38" cy="49" rx="4.2" ry="5.5" fill={eye}/>
    <ellipse cx="62" cy="49" rx="4.2" ry="5.5" fill={eye}/>
    <ellipse cx="39.2" cy="46.5" rx="1.8" ry="2" fill="#fff"/>
    <ellipse cx="63.2" cy="46.5" rx="1.8" ry="2" fill="#fff"/>
    <circle cx="36.5" cy="51" r="0.8" fill="#fff"/>
    <circle cx="60.5" cy="51" r="0.8" fill="#fff"/>
  </g>);
}

function AnimeMouth(cfg) {
  const { expr } = cfg;
  if (expr === 'happy') return (
    <path d="M 42 60 Q 50 68 58 60 Q 50 64 42 60 Z" fill="#E11D48"/>
  );
  if (expr === 'determined') return (
    <path d="M 44 62 L 56 62" stroke="#222" strokeWidth="2.5" strokeLinecap="round"/>
  );
  return (
    <path d="M 44 60 Q 50 65 56 60" stroke="#222" strokeWidth="2.2" fill="none" strokeLinecap="round"/>
  );
}

function Accessory(cfg) {
  const { acc, accColor } = cfg;
  if (acc === 'catEars') return (<g>
    <path d="M 24 30 L 20 16 L 34 24 Z" fill={accColor || '#222'}/>
    <path d="M 76 30 L 80 16 L 66 24 Z" fill={accColor || '#222'}/>
    <path d="M 26 28 L 23 20 L 31 25 Z" fill="#F9A8D4"/>
    <path d="M 74 28 L 77 20 L 69 25 Z" fill="#F9A8D4"/>
  </g>);
  if (acc === 'halo') return (
    <ellipse cx="50" cy="16" rx="16" ry="4" fill="none" stroke={accColor || '#FCD34D'} strokeWidth="3"/>
  );
  if (acc === 'bow') return (<g>
    <path d="M 66 30 L 60 22 L 60 38 Z" fill={accColor || '#EC4899'}/>
    <path d="M 66 30 L 72 22 L 72 38 Z" fill={accColor || '#EC4899'}/>
    <circle cx="66" cy="30" r="2.5" fill={accColor || '#EC4899'}/>
  </g>);
  if (acc === 'hairpin') return (
    <path d="M 68 34 L 76 34" stroke={accColor || '#FCD34D'} strokeWidth="2.5" strokeLinecap="round"/>
  );
  if (acc === 'headband') return (
    <path d="M 24 36 Q 50 28 76 36 L 76 41 Q 50 33 24 41 Z" fill={accColor || '#EF4444'}/>
  );
  if (acc === 'eyepatch') return (<g>
    <ellipse cx="62" cy="48" rx="8" ry="9" fill={accColor || '#111'}/>
    <path d="M 54 48 L 46 40 M 70 48 L 78 40" stroke={accColor || '#111'} strokeWidth="2"/>
  </g>);
  return null;
}

function Blush() {
  return (<g opacity="0.6">
    <ellipse cx="28" cy="58" rx="5" ry="3" fill="#FCA5A5"/>
    <ellipse cx="72" cy="58" rx="5" ry="3" fill="#FCA5A5"/>
  </g>);
}

export default function Avatar({ id, size = 40 }) {
  const cfg = CONFIGS[id] || CONFIGS.av1;
  return (
    <svg viewBox="0 0 100 100" style={{ width: size, height: size, display: 'block' }}>
      <defs>
        <radialGradient id={`bg-${id}`} cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.3"/>
          <stop offset="100%" stopColor={cfg.bg} stopOpacity="1"/>
        </radialGradient>
      </defs>
      <rect width="100" height="100" fill={cfg.bg}/>
      <rect width="100" height="100" fill={`url(#bg-${id})`}/>
      <BackHair cfg={cfg}/>
      {/* shoulders / shirt */}
      <path d="M 20 100 Q 20 82 50 82 Q 80 82 80 100 Z" fill={cfg.shirt}/>
      <path d="M 46 82 L 50 92 L 54 82" fill={cfg.skin} opacity="0.9"/>
      {/* neck */}
      <rect x="44" y="72" width="12" height="14" fill={cfg.skin}/>
      {/* face */}
      <ellipse cx="50" cy="52" rx="25" ry="27" fill={cfg.skin}/>
      {/* shadow under chin */}
      <ellipse cx="50" cy="72" rx="14" ry="3" fill={cfg.skin} opacity="0.6"/>
      <FrontHair cfg={cfg}/>
      <AnimeEyes cfg={cfg}/>
      <Blush/>
      <AnimeMouth cfg={cfg}/>
      <Accessory cfg={cfg}/>
    </svg>
  );
}