import React from "react";

/**
 * Inspired by Reference 4: Twilight Town Square & Tree
 * Soft lavender-to-indigo winter sky, towering decorated evergreen town tree,
 * historic bell spire, warm vertical market signs, and strolling silhouettes.
 */
export const TwilightSquareScene: React.FC = () => {
  return (
    <>
      <div className="scene-backdrop" aria-hidden="true">
        <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="ts-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#9d8cb3" />
              <stop offset="44%" stopColor="#b59ebc" />
              <stop offset="78%" stopColor="#777b9c" />
              <stop offset="100%" stopColor="#4f5678" />
            </linearGradient>
            <radialGradient id="ts-halo" cx="50%" cy="46%" r="36%">
              <stop offset="0%" stopColor="#ffe4b5" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#ffe4b5" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="ts-ground" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e8dce6" />
              <stop offset="100%" stopColor="#f5ece8" />
            </linearGradient>
          </defs>

          {/* Soft Lavender-Indigo Sky */}
          <rect width="1440" height="900" fill="url(#ts-sky)" />
          <rect width="1440" height="900" fill="url(#ts-halo)" />

          {/* Background historic buildings (left & right framing the square) */}
          <g fill="#5b6482">
            <rect x="-10" y="130" width="250" height="620" />
            <rect x="210" y="250" width="140" height="500" fill="#6b7290" />
            <rect x="1190" y="170" width="270" height="580" />
            <rect x="1060" y="290" width="160" height="460" fill="#6a718e" />
          </g>

          {/* Historic bell tower spire behind the tree */}
          <g transform="translate(880, 140)" fill="#626989">
            <rect x="0" y="145" width="90" height="410" />
            <polygon points="8,145 45,35 82,145" />
            <circle cx="45" cy="186" r="14" fill="#ffe2a8" opacity="0.7" />
          </g>

          {/* Warm vertical market signs */}
          <g>
            <rect x="242" y="340" width="34" height="110" rx="5" fill="#d95b45" opacity="0.9" />
            <rect x="252" y="356" width="14" height="78" rx="3" fill="#ffdfaa" opacity="0.6" />
            <rect x="1152" y="295" width="42" height="128" rx="5" fill="#e06e44" opacity="0.92" />
            <rect x="1164" y="312" width="18" height="94" rx="3" fill="#ffe6b8" opacity="0.65" />
          </g>

          {/* Warm glowing windows */}
          {[
            [62, 260], [134, 260], [62, 360], [134, 460],
            [1260, 290], [1340, 290], [1260, 410], [1340, 410],
          ].map(([x, y], i) => (
            <rect key={i} x={x} y={y} width="32" height="48" rx="4" fill="#ffcf7a" opacity="0.62" />
          ))}

          {/* Giant Decorated Town Christmas Tree (center focal motif) */}
          <g transform="translate(720, 220)">
            <rect x="-22" y="420" width="44" height="95" fill="#4f3629" />
            <polygon points="0,0 -95,145 95,145" fill="#2d5a4b" />
            <polygon points="0,95 -140,260 140,260" fill="#285043" />
            <polygon points="0,195 -185,375 185,375" fill="#24483c" />
            <polygon points="0,295 -220,465 220,465" fill="#1f3e34" />

            {/* Soft snow tufts on branches */}
            <path d="M-90 142 Q-45 128 -10 142 M18 142 Q55 130 92 142" stroke="#e9e0ee" strokeWidth="8" strokeLinecap="round" fill="none" opacity="0.7" />
            <path d="M-135 256 Q-70 242 0 256 M20 256 Q85 242 135 256" stroke="#e9e0ee" strokeWidth="9" strokeLinecap="round" fill="none" opacity="0.65" />

            {/* Ornaments */}
            {[
              [-28, 92, "#d84c3e"], [36, 118, "#f0c265"], [-58, 178, "#f0c265"],
              [52, 198, "#d84c3e"], [-8, 222, "#e88a5a"], [-102, 290, "#d84c3e"],
              [98, 286, "#f0c265"], [-28, 326, "#f0c265"], [44, 344, "#d84c3e"],
              [-134, 412, "#e88a5a"], [126, 404, "#d84c3e"], [0, 420, "#f0c265"],
              [-66, 434, "#d84c3e"], [68, 432, "#e88a5a"],
            ].map(([cx, cy, color], i) => (
              <circle key={i} cx={cx as number} cy={cy as number} r="10" fill={color as string} />
            ))}

            {/* Tree topper star */}
            <g transform="translate(0, -10)" className="lamp-glow">
              <circle r="28" fill="#ffe7a6" opacity="0.45" />
              <polygon points="0,-20 5,-6 20,-6 8,3 12,18 0,9 -12,18 -8,3 -20,-6 -5,-6" fill="#ffdf8a" />
            </g>
          </g>

          {/* Snowy town square ground */}
          <path d="M0 715 Q 720 695 1440 715 L 1440 900 L 0 900 Z" fill="url(#ts-ground)" />

          {/* Strolling winter silhouettes (inspired by ref 4) */}
          <g fill="#2e2d3d">
            {/* Tall coat figure */}
            <circle cx="515" cy="656" r="14" />
            <path d="M492 674 Q515 668 538 674 L554 780 L482 780 Z" />
            {/* Child beside */}
            <circle cx="600" cy="702" r="10" />
            <path d="M584 714 L616 714 L622 778 L578 778 Z" />
            {/* Little dog silhouette */}
            <ellipse cx="662" cy="770" rx="14" ry="7" />
            <circle cx="676" cy="762" r="6" />
          </g>

          {/* Warm floating bokeh orbs */}
          {[
            [180, 140, 6], [360, 210, 4.5], [520, 120, 5.5], [880, 90, 5],
            [1020, 220, 6], [1280, 150, 5], [430, 380, 4], [1040, 440, 4.5],
          ].map(([cx, cy, r], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} fill="#fff0c9" opacity="0.7" />
          ))}
        </svg>
      </div>
      <div
        className="scene-scrim"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(circle at center, rgba(34, 28, 52, 0.1) 0%, rgba(34, 28, 52, 0.34) 100%)",
        }}
      />
    </>
  );
};
