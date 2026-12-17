import { useId } from 'react';

interface StarPhotoFrameProps {
  src: string;
  alt: string;
  className?: string;
}

export function StarPhotoFrame({ src, alt, className = '' }: StarPhotoFrameProps) {
  const clipId = useId();

  return (
    <div className={`relative w-28 h-28 sm:w-40 sm:h-40 select-none ${className}`}>
      <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-md">
        <defs>
          <clipPath id={clipId}>
            <path d="M100 12 L124 64 L182 70 L138 110 L150 168 L100 138 L50 168 L62 110 L18 70 L76 64 Z" />
          </clipPath>
        </defs>
        <path
          d="M100 6 L127 61 L188 68 L142 110 L155 172 L100 140 L45 172 L58 110 L12 68 L73 61 Z"
          fill="#F9A8D4"
          stroke="#FFFFFF"
          strokeWidth="6"
          strokeLinejoin="round"
        />
        {src ? (
          <image
            href={src}
            x="16"
            y="12"
            width="168"
            height="168"
            preserveAspectRatio="xMidYMid slice"
            clipPath={`url(#${clipId})`}
          />
        ) : (
          <g clipPath={`url(#${clipId})`}>
            <rect x="0" y="0" width="200" height="200" fill="#FCE7F3" />
            <circle cx="100" cy="84" r="24" fill="#F472B6" opacity="0.5" />
            <path d="M58 156 C66 124 134 124 142 156" fill="#F472B6" opacity="0.5" />
          </g>
        )}
      </svg>
      <span className="sr-only">{alt}</span>
    </div>
  );
}

export function GiftBoxSvg({ variant = 0 }: { variant?: 0 | 1 | 2 | 3 | 4 | 5 }) {
  const ribbonColors = ['#F472B6', '#FB7185', '#EC4899', '#A855F7', '#F59E0B', '#DB2777'];
  const boxColors = ['#FFF1F2', '#FDF2F8', '#FFFBEB', '#FAF5FF', '#FFF7ED', '#FFE4E6'];
  const ribbon = ribbonColors[variant] ?? ribbonColors[0];
  const box = boxColors[variant] ?? boxColors[0];

  return (
    <svg viewBox="0 0 140 130" className="w-14 h-12 sm:w-22 sm:h-20 mx-auto">
      <path
        d="M70 34 C54 14 34 22 44 38 C52 44 66 38 70 34 Z"
        fill={ribbon}
        stroke="#4A2535"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M70 34 C86 14 106 22 96 38 C88 44 74 38 70 34 Z"
        fill={ribbon}
        stroke="#4A2535"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <rect
        x="22"
        y="36"
        width="96"
        height="22"
        rx="6"
        fill={box}
        stroke="#4A2535"
        strokeWidth="3"
      />
      <rect
        x="28"
        y="58"
        width="84"
        height="56"
        rx="8"
        fill={box}
        stroke="#4A2535"
        strokeWidth="3"
      />
      <rect x="62" y="36" width="16" height="78" fill={ribbon} stroke="#4A2535" strokeWidth="2.5" />
      <circle cx="48" cy="84" r="3.5" fill="#4A2535" />
      <circle cx="92" cy="84" r="3.5" fill="#4A2535" />
      <ellipse cx="42" cy="91" rx="4.5" ry="2.5" fill="#F9A8D4" />
      <ellipse cx="98" cy="91" rx="4.5" ry="2.5" fill="#F9A8D4" />
      <path d="M65 90 Q70 95 75 90" fill="none" stroke="#4A2535" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M16 44 L19 38 L22 44 L28 47 L22 50 L19 56 L16 50 L10 47 Z" fill="#F472B6" />
      <path d="M122 24 L124 20 L126 24 L130 26 L126 28 L124 32 L122 28 L118 26 Z" fill="#FBBF24" />
    </svg>
  );
}

/** Cute strawberry-cream birthday cake slice on a dessert plate */
export function CakeSliceSvg() {
  return (
    <svg viewBox="0 0 120 100" className="w-20 h-16 sm:w-24 sm:h-20 mx-auto shrink-0">
      <ellipse cx="60" cy="84" rx="48" ry="10" fill="#FCE7F3" stroke="#F472B6" strokeWidth="2.5" />
      <path
        d="M28 74 L28 42 L86 24 L92 58 L34 78 Z"
        fill="#FFF1F2"
        stroke="#4A2535"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M29 55 L90 36" stroke="#F9A8D4" strokeWidth="4" />
      <path d="M31 66 L91 47" stroke="#EC4899" strokeWidth="4" />
      <path
        d="M26 42 Q55 32 88 23 Q92 31 82 35 Q74 42 66 36 Q56 46 47 39 Q36 49 26 42 Z"
        fill="#F472B6"
        stroke="#4A2535"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="58" cy="24" r="7" fill="#E11D48" stroke="#4A2535" strokeWidth="2" />
      <circle cx="56" cy="22" r="2" fill="#FFFFFF" opacity="0.85" />
      <path d="M58 17 Q62 9 68 8" fill="none" stroke="#3F6212" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Cute kitten wearing a pink bow and offering a bouquet of pink roses */
export function RoseCatSvg() {
  return (
    <div className="relative w-full max-w-[210px] sm:max-w-[290px] aspect-[825/941] mx-auto overflow-hidden select-none">
      <img
        src="/assets/aistudio/file_0000000002548211ab36fcabc36e488a_117b6851.png"
        alt="Cute kitten wearing a pink bow and holding a bouquet of pink roses"
        className="h-full w-auto max-w-none -translate-x-[30.2%] mix-blend-multiply pointer-events-none"
      />
    </div>
  );
}

/** Tappable Rose Blossom SVG */
export function RoseBudSvg({ color = '#E11D48' }: { color?: string }) {
  return (
    <svg viewBox="0 0 72 88" className="w-11 h-14 sm:w-16 sm:h-18 mx-auto">
      {/* Stem & Leaves */}
      <path d="M36 44 L36 80" stroke="#3F6212" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M36 62 C22 56 18 46 25 44 C32 48 36 54 36 62 Z" fill="#84CC16" stroke="#4A2535" strokeWidth="2" />
      <path d="M36 68 C50 62 54 52 47 50 C40 54 36 60 36 68 Z" fill="#84CC16" stroke="#4A2535" strokeWidth="2" />
      {/* Calyx */}
      <path d="M26 40 L36 48 L46 40 Z" fill="#65A30D" stroke="#4A2535" strokeWidth="2" strokeLinejoin="round" />
      {/* Layered Rose Petals */}
      <circle cx="36" cy="26" r="17" fill={color} stroke="#4A2535" strokeWidth="2.5" />
      <path
        d="M23 22 C23 12 49 12 49 22 C49 34 25 36 25 24 C25 18 43 18 43 24 C43 29 31 30 31 25"
        fill="none"
        stroke="#FFF1F2"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Music staff with cute walking black cat (Video 00:18 top left) */
export function MusicStaffCatSvg() {
  return (
    <svg viewBox="0 0 260 56" className="w-36 h-8 sm:w-52 sm:h-11 text-[#3B1F2B]">
      <line x1="8" y1="24" x2="252" y2="24" stroke="#E5B8C9" strokeWidth="1.5" />
      <line x1="8" y1="32" x2="252" y2="32" stroke="#E5B8C9" strokeWidth="1.5" />
      <line x1="8" y1="40" x2="252" y2="40" stroke="#E5B8C9" strokeWidth="1.5" />
      {/* Musical Notes */}
      <circle cx="34" cy="36" r="4" fill="#4A2535" />
      <path d="M38 36 L38 16 L48 14" fill="none" stroke="#4A2535" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="72" cy="28" r="3.5" fill="#EC4899" />
      <path d="M75.5 28 L75.5 12" fill="none" stroke="#EC4899" strokeWidth="2" />
      {/* Cute Black Cat Silhouette */}
      <g transform="translate(114, 6)">
        <ellipse cx="18" cy="20" rx="10" ry="7" fill="#291D22" />
        <circle cx="28" cy="14" r="6" fill="#291D22" />
        <path d="M24 9 L23 3 L27 8 Z" fill="#291D22" />
        <path d="M29 8 L32 3 L32 9 Z" fill="#291D22" />
        <path d="M8 20 Q2 12 6 8" fill="none" stroke="#291D22" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="13" y1="25" x2="12" y2="32" stroke="#291D22" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="23" y1="25" x2="25" y2="32" stroke="#291D22" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <circle cx="192" cy="34" r="4" fill="#4A2535" />
      <path d="M196 34 L196 15 L212 12 L212 31" fill="none" stroke="#4A2535" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="208" cy="31" r="4" fill="#4A2535" />
    </svg>
  );
}

/** Cute little cat holding heart sticker (Video 00:28 letter corners) */
export function HeartCatStickerSvg() {
  return (
    <svg viewBox="0 0 80 80" className="w-16 h-16">
      <circle cx="40" cy="42" r="24" fill="#FDE68A" stroke="#4A2535" strokeWidth="2.5" />
      <path d="M24 26 L20 12 L34 20 Z" fill="#FDE68A" stroke="#4A2535" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M56 26 L60 12 L46 20 Z" fill="#FDE68A" stroke="#4A2535" strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="32" cy="39" r="3" fill="#4A2535" />
      <circle cx="48" cy="39" r="3" fill="#4A2535" />
      <ellipse cx="26" cy="45" rx="4" ry="2.2" fill="#F472B6" opacity="0.6" />
      <ellipse cx="54" cy="45" rx="4" ry="2.2" fill="#F472B6" opacity="0.6" />
      <path d="M40 62 C31 55 27 49 32 45 C36 42 40 46 40 48 C40 46 44 42 48 45 C53 49 49 55 40 62 Z" fill="#EC4899" stroke="#4A2535" strokeWidth="2" />
    </svg>
  );
}

export function VinylDiscSvg({ spinning }: { spinning: boolean }) {
  return (
    <div className="relative w-32 h-32 sm:w-52 sm:h-52 mx-auto">
      <svg
        viewBox="0 0 220 220"
        className={`w-full h-full drop-shadow-lg ${spinning ? 'animate-vinyl-spin' : ''}`}
      >
        <circle cx="110" cy="110" r="102" fill="#1F191C" stroke="#3B1F2B" strokeWidth="3" />
        <circle cx="110" cy="110" r="88" fill="none" stroke="#3F353A" strokeWidth="1.2" />
        <circle cx="110" cy="110" r="74" fill="none" stroke="#3F353A" strokeWidth="1.2" />
        <circle cx="110" cy="110" r="60" fill="none" stroke="#3F353A" strokeWidth="1.2" />
        <path
          d="M44 64 A80 80 0 0 1 156 44"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.16"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <circle cx="110" cy="110" r="36" fill="#F9A8D4" stroke="#FFFFFF" strokeWidth="2.5" />
        <path
          d="M110 120 C100 112 96 105 102 100 C106 97 110 101 110 103 C110 101 114 97 118 100 C124 105 120 112 110 120 Z"
          fill="#DB2777"
        />
        <circle cx="110" cy="110" r="6" fill="#FFF5F8" stroke="#4A2535" strokeWidth="2" />
      </svg>
    </div>
  );
}

export function EnvelopeBearSvg({ opened }: { opened: boolean }) {
  return (
    <svg viewBox="0 0 240 200" className="w-44 h-36 sm:w-56 sm:h-46 mx-auto">
      <circle cx="88" cy="50" r="12" fill="#FDE68A" stroke="#4A2535" strokeWidth="3" />
      <circle cx="152" cy="50" r="12" fill="#FDE68A" stroke="#4A2535" strokeWidth="3" />
      <circle cx="120" cy="68" r="36" fill="#FEF3C7" stroke="#4A2535" strokeWidth="3" />
      <circle cx="106" cy="64" r="3.5" fill="#4A2535" />
      <circle cx="134" cy="64" r="3.5" fill="#4A2535" />
      <ellipse cx="98" cy="72" rx="5" ry="3" fill="#F9A8D4" />
      <ellipse cx="142" cy="72" rx="5" ry="3" fill="#F9A8D4" />
      <ellipse cx="120" cy="71" rx="7" ry="5" fill="#FDE68A" />
      <circle cx="120" cy="69" r="3" fill="#4A2535" />

      <rect
        x="34"
        y="78"
        width="172"
        height="108"
        rx="14"
        fill="#FBCFE8"
        stroke="#4A2535"
        strokeWidth="3.5"
      />
      <rect
        x="52"
        y={opened ? '44' : '84'}
        width="136"
        height="84"
        rx="8"
        fill="#FFFFFF"
        stroke="#4A2535"
        strokeWidth="2.5"
      />
      <text
        x="120"
        y={opened ? '76' : '118'}
        textAnchor="middle"
        fill="#9D174D"
        fontSize="16"
        fontFamily="Caveat, cursive"
      >
        Happy Birthday
      </text>
      <path
        d="M34 90 L120 144 L206 90 L206 172 C206 180 200 186 192 186 L48 186 C40 186 34 180 34 172 Z"
        fill="#F9A8D4"
        stroke="#4A2535"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M120 152 C108 143 103 134 110 128 C115 124 120 129 120 132 C120 129 125 124 130 128 C137 134 132 143 120 152 Z"
        fill="#EC4899"
        stroke="#FFFFFF"
        strokeWidth="2"
      />
    </svg>
  );
}
