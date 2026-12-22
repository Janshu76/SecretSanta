import React from "react";

/**
 * Inspired by Reference 1: Vintage Scrapbook & Sleigh Pass
 * Warm parchment, crimson gingham, hanging stockings, red ribbons,
 * sleigh-ride ticket motifs, pine sprigs, star string lights & candlelight.
 */
export const VintageScrapbookScene: React.FC = () => {
  return (
    <>
      <div className="scene-backdrop" aria-hidden="true">
        <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="vs-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#6c1d20" />
              <stop offset="48%" stopColor="#4f1417" />
              <stop offset="100%" stopColor="#1f3428" />
            </linearGradient>
            <radialGradient id="vs-candle" cx="88%" cy="76%" r="36%">
              <stop offset="0%" stopColor="#ffd788" stopOpacity="0.45" />
              <stop offset="45%" stopColor="#d8923a" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#d8923a" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="vs-topglow" cx="50%" cy="18%" r="48%">
              <stop offset="0%" stopColor="#f5e7c8" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#f5e7c8" stopOpacity="0" />
            </radialGradient>
            <pattern id="vs-gingham" width="44" height="44" patternUnits="userSpaceOnUse">
              <rect width="44" height="44" fill="#6b1d20" />
              <rect width="22" height="44" fill="#8b292c" fillOpacity="0.42" />
              <rect width="44" height="22" fill="#8b292c" fillOpacity="0.42" />
            </pattern>
            <filter id="vs-soft" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2.5" />
            </filter>
          </defs>

          {/* Base gingham & warm festive wash */}
          <rect width="1440" height="900" fill="url(#vs-gingham)" />
          <rect width="1440" height="900" fill="url(#vs-bg)" opacity="0.62" />
          <rect width="1440" height="900" fill="url(#vs-topglow)" />
          <rect width="1440" height="900" fill="url(#vs-candle)" />

          {/* Corner vintage parchment scraps */}
          <g opacity="0.24" transform="rotate(-8 130 220)">
            <rect x="-40" y="90" width="290" height="360" rx="10" fill="#efe2c4" />
            <rect x="-26" y="104" width="262" height="332" rx="6" fill="none" stroke="#8b5a34" strokeWidth="1.5" strokeDasharray="6 6" />
          </g>
          <g opacity="0.2" transform="rotate(7 1310 260)">
            <rect x="1180" y="110" width="300" height="340" rx="10" fill="#efe2c4" />
            <line x1="1208" y1="160" x2="1440" y2="160" stroke="#7d5336" strokeWidth="2" />
            <line x1="1208" y1="188" x2="1420" y2="188" stroke="#7d5336" strokeWidth="2" />
            <line x1="1208" y1="216" x2="1440" y2="216" stroke="#7d5336" strokeWidth="2" />
          </g>

          {/* Hanging pine garland & stockings (top left) */}
          <g transform="translate(52, 0)">
            <path d="M-20 42 Q 160 88 330 34" fill="none" stroke="#1e3c2c" strokeWidth="18" strokeLinecap="round" />
            <path d="M-20 44 Q 160 90 330 36" fill="none" stroke="#2c553f" strokeWidth="10" strokeLinecap="round" strokeDasharray="10 8" />
            {/* Stocking 1 */}
            <g transform="translate(55, 68) rotate(-7)">
              <rect x="0" y="0" width="38" height="72" rx="8" fill="#9c292b" />
              <path d="M0 54 L-16 68 Q-20 82 -2 86 L28 84 Q40 80 38 66 Z" fill="#9c292b" />
              <rect x="-4" y="-6" width="46" height="18" rx="6" fill="#f4ebd4" />
            </g>
            {/* Stocking 2 */}
            <g transform="translate(152, 74) rotate(5)">
              <rect x="0" y="0" width="38" height="76" rx="8" fill="#8d2124" />
              <path d="M0 56 L-18 72 Q-20 86 -2 90 L28 88 Q40 84 38 68 Z" fill="#8d2124" />
              <rect x="-4" y="-6" width="46" height="18" rx="6" fill="#f4ebd4" />
            </g>
            {/* Crimson bow */}
            <g transform="translate(248, 56)">
              <path d="M0 0 C -26 -24 -44 6 -12 10 Z" fill="#b43133" />
              <path d="M0 0 C 26 -24 44 6 12 10 Z" fill="#b43133" />
              <path d="M-6 8 L-24 58 L-8 48 L2 60 Z" fill="#9c2629" />
              <path d="M6 8 L24 58 L8 48 L-2 60 Z" fill="#8b2023" />
              <circle cx="0" cy="4" r="7" fill="#d04542" />
            </g>
          </g>

          {/* Top right pine garland & vintage star string lights */}
          <path d="M 1030 22 Q 1240 120 1470 50" fill="none" stroke="#221915" strokeWidth="2.2" opacity="0.7" />
          {[
            [1090, 52],
            [1160, 74],
            [1235, 84],
            [1310, 82],
            [1385, 68],
          ].map(([cx, cy], idx) => (
            <g key={idx} transform={`translate(${cx}, ${cy})`} className="lamp-glow">
              <circle r="16" fill="#ffd98a" opacity="0.22" filter="url(#vs-soft)" />
              <polygon
                points="0,-10 3,-3 10,-3 4,2 6,9 0,5 -6,9 -4,2 -10,-3 -3,-3"
                fill="#ffdfa0"
              />
            </g>
          ))}

          {/* Sleigh Ride vintage ticket motif (bottom left) */}
          <g transform="translate(64, 610) rotate(-11)" opacity="0.9">
            <rect width="236" height="92" rx="8" fill="#efe2c4" stroke="#8a282b" strokeWidth="3" />
            <rect x="8" y="8" width="220" height="76" rx="5" fill="none" stroke="#8a282b" strokeWidth="1.5" strokeDasharray="5 4" />
            <text x="118" y="42" textAnchor="middle" fill="#6b1d20" fontFamily="Cormorant Garamond, Georgia, serif" fontWeight="700" fontSize="22" letterSpacing="2">
              SLEIGH PASS
            </text>
            <text x="118" y="64" textAnchor="middle" fill="#5b463c" fontFamily="Plus Jakarta Sans, sans-serif" fontWeight="600" fontSize="11" letterSpacing="3">
              NO. 742126 • DEC 25
            </text>
            <circle cx="0" cy="46" r="10" fill="#4f1417" />
            <circle cx="236" cy="46" r="10" fill="#4f1417" />
          </g>

          {/* Pine branch silhouette (bottom left corner) */}
          <g transform="translate(-10, 720)" fill="#1d3829">
            <path d="M0 180 C 60 110 130 90 220 70 C 160 130 120 155 40 200 Z" opacity="0.9" />
            <path d="M20 190 C 90 150 180 140 270 150 C 190 185 110 200 20 210 Z" fill="#254634" />
          </g>

          {/* Warm brass candle & holly (bottom right) */}
          <g transform="translate(1248, 610)">
            {/* Pine sprigs behind candle */}
            <path d="M90 200 C 150 150 190 120 210 60 C 180 140 160 180 110 220 Z" fill="#203d2e" />
            <path d="M60 210 C 10 180 -20 150 -30 100 C 10 150 40 175 80 210 Z" fill="#274936" />
            {/* Holly berries */}
            <circle cx="102" cy="186" r="7" fill="#b42d31" />
            <circle cx="116" cy="192" r="6" fill="#9c2427" />
            <circle cx="108" cy="200" r="6" fill="#c7393b" />
            {/* Candle holder */}
            <rect x="40" y="172" width="60" height="14" rx="5" fill="#b98a3c" />
            <rect x="52" y="160" width="36" height="16" rx="3" fill="#c99c4a" />
            {/* Wax candle */}
            <rect x="56" y="76" width="28" height="86" rx="4" fill="#f5ead2" />
            <path d="M56 88 Q 62 110 68 94 Q 74 108 84 86 L 84 76 L 56 76 Z" fill="#fffaf0" />
            {/* Flame */}
            <g className="lamp-glow">
              <circle cx="70" cy="54" r="34" fill="#ffd98a" opacity="0.28" filter="url(#vs-soft)" />
              <path d="M70 30 C 80 46 80 62 70 68 C 60 62 60 46 70 30 Z" fill="#ffb84d" />
              <path d="M70 42 C 75 51 75 60 70 63 C 65 60 65 51 70 42 Z" fill="#fff6cc" />
            </g>
          </g>

          {/* Subtle vintage snow speckles */}
          {[
            [180, 290, 2.5], [340, 140, 2], [470, 520, 2], [960, 180, 2.4],
            [1110, 320, 2], [1290, 220, 2.8], [260, 480, 2], [1080, 610, 2.2],
          ].map(([cx, cy, r], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} fill="#f7edd6" opacity="0.35" />
          ))}
        </svg>
      </div>
      <div
        className="scene-scrim"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(circle at center, rgba(35, 14, 14, 0.14) 0%, rgba(28, 12, 12, 0.42) 100%)",
        }}
      />
    </>
  );
};
