import React from "react";

/**
 * Inspired by References 2 & 3: Lantern-Lit Winter Street
 * Dusk navy-to-twilight sky, glowing amber streetlamps, warm lit shop windows,
 * snow-dusted gabled rooftops, crimson baubles & pine garlands.
 */
export const WinterStreetScene: React.FC = () => {
  return (
    <>
      <div className="scene-backdrop" aria-hidden="true">
        <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="ws-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f1e36" />
              <stop offset="46%" stopColor="#203558" />
              <stop offset="76%" stopColor="#3c4368" />
              <stop offset="100%" stopColor="#564a6c" />
            </linearGradient>
            <radialGradient id="ws-horizon" cx="50%" cy="62%" r="48%">
              <stop offset="0%" stopColor="#f0a875" stopOpacity="0.36" />
              <stop offset="55%" stopColor="#c47775" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#1e2d4a" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="ws-lampglow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffe7a3" stopOpacity="0.85" />
              <stop offset="35%" stopColor="#f7b654" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#f7b654" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="ws-road" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#b8c7dc" />
              <stop offset="100%" stopColor="#dbe4f0" />
            </linearGradient>
          </defs>

          {/* Twilight Sky */}
          <rect width="1440" height="900" fill="url(#ws-sky)" />
          <rect width="1440" height="900" fill="url(#ws-horizon)" />

          {/* Stars */}
          {[
            [120, 70, 1.8], [260, 110, 1.2], [410, 55, 2], [580, 130, 1.4],
            [720, 68, 2.2], [890, 95, 1.5], [1040, 62, 1.8], [1220, 118, 1.6],
            [1350, 74, 2.1], [320, 180, 1.3], [960, 165, 1.2], [1160, 185, 1.5],
          ].map(([cx, cy, r], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} fill="#fff4d6" opacity="0.72" />
          ))}

          {/* Distant snowy mountains */}
          <path d="M0 560 L 180 450 L 360 530 L 560 440 L 760 520 L 960 450 L 1180 515 L 1440 430 L 1440 680 L 0 680 Z" fill="#2c3a5c" opacity="0.72" />

          {/* Distant cathedral spire */}
          <g transform="translate(690, 290)" fill="#2a3552">
            <rect x="0" y="130" width="46" height="190" />
            <polygon points="-4,130 23,20 50,130" />
            <rect x="14" y="148" width="18" height="28" rx="9" fill="#ffd27d" opacity="0.75" />
          </g>

          {/* Left timber-frame snowy buildings */}
          <g>
            <rect x="-20" y="340" width="230" height="390" fill="#2a222b" />
            <polygon points="-40,350 95,245 230,350" fill="#222a40" />
            <polygon points="-40,350 95,245 230,350 220,362 95,264 -30,362" fill="#d9e3f0" />
            {/* Warm windows */}
            {[
              [28, 390], [118, 390], [28, 490], [118, 490],
            ].map(([x, y], i) => (
              <g key={i}>
                <rect x={x} y={y} width="56" height="66" rx="4" fill="#ffc96b" opacity="0.88" />
                <line x1={x + 28} y1={y} x2={x + 28} y2={y + 66} stroke="#3a281d" strokeWidth="3" />
                <line x1={x} y1={y + 33} x2={x + 56} y2={y + 33} stroke="#3a281d" strokeWidth="3" />
              </g>
            ))}

            {/* Secondary left building */}
            <rect x="196" y="420" width="180" height="310" fill="#3a2626" />
            <polygon points="180,428 286,338 392,428" fill="#1e283e" />
            <path d="M180 428 L286 338 L392 428 L384 438 L286 355 L188 438 Z" fill="#d4dfec" />
            <rect x="234" y="468" width="46" height="58" rx="4" fill="#ffd27d" opacity="0.85" />
            <rect x="298" y="468" width="46" height="58" rx="4" fill="#f7b654" opacity="0.8" />
          </g>

          {/* Right timber-frame snowy buildings */}
          <g>
            <rect x="1068" y="390" width="190" height="340" fill="#342529" />
            <polygon points="1050,398 1163,305 1276,398" fill="#202a42" />
            <path d="M1050 398 L1163 305 L1276 398 L1268 408 L1163 322 L1058 408 Z" fill="#d7e1ef" />
            <rect x="1102" y="446" width="48" height="60" rx="4" fill="#ffd074" opacity="0.85" />
            <rect x="1168" y="446" width="48" height="60" rx="4" fill="#ffb854" opacity="0.8" />

            <rect x="1232" y="310" width="230" height="420" fill="#242029" />
            <polygon points="1210,320 1348,218 1470,320" fill="#1c253a" />
            <path d="M1210 320 L1348 218 L1470 320 L1462 332 L1348 236 L1220 332 Z" fill="#dbe5f2" />
            {/* Glowing ground shopfront */}
            <rect x="1264" y="540" width="150" height="120" rx="6" fill="#ffcf72" opacity="0.86" />
            <line x1="1314" y1="540" x2="1314" y2="660" stroke="#36241a" strokeWidth="4" />
            <line x1="1364" y1="540" x2="1364" y2="660" stroke="#36241a" strokeWidth="4" />
          </g>

          {/* Snow-covered cobblestone lane */}
          <path d="M0 680 Q 480 650 720 665 Q 1080 680 1440 650 L 1440 900 L 0 900 Z" fill="url(#ws-road)" opacity="0.9" />
          <ellipse cx="320" cy="740" rx="220" ry="38" fill="#f7be69" opacity="0.26" />
          <ellipse cx="1140" cy="730" rx="240" ry="42" fill="#f7be69" opacity="0.3" />

          {/* Pine branch with crimson ornaments (top left) */}
          <g transform="translate(0, 120)">
            <path d="M-20 40 C 120 10 210 80 280 120 C 160 120 80 160 -20 180 Z" fill="#142b23" />
            <circle cx="95" cy="118" r="11" fill="#c73936" />
            <circle cx="165" cy="108" r="9" fill="#d9453e" />
            <circle cx="215" cy="136" r="10" fill="#b42b2a" />
          </g>

          {/* Glowing Vintage Streetlamp Left */}
          <g transform="translate(278, 300)">
            <rect x="-7" y="90" width="14" height="360" fill="#181b24" />
            <rect x="-18" y="425" width="36" height="30" rx="4" fill="#181b24" />
            <polygon points="-24,35 24,35 16,90 -16,90" fill="#ffe194" opacity="0.95" />
            <polygon points="-30,35 0,10 30,35" fill="#181b24" />
            <circle cx="0" cy="60" r="110" fill="url(#ws-lampglow)" className="lamp-glow" />
          </g>

          {/* Glowing Vintage Streetlamp Right */}
          <g transform="translate(1152, 340)">
            <rect x="-6" y="74" width="12" height="320" fill="#181b24" />
            <rect x="-16" y="370" width="32" height="28" rx="4" fill="#181b24" />
            <polygon points="-20,28 20,28 13,74 -13,74" fill="#ffe194" opacity="0.95" />
            <polygon points="-25,28 0,6 25,28" fill="#181b24" />
            <circle cx="0" cy="50" r="96" fill="url(#ws-lampglow)" className="lamp-glow" />
          </g>

          {/* Distant strolling silhouettes */}
          <g fill="#2d334c" opacity="0.82">
            <circle cx="670" cy="638" r="6" />
            <path d="M662 645 L678 645 L681 678 L659 678 Z" />
            <circle cx="712" cy="642" r="5.5" />
            <path d="M705 648 L719 648 L722 678 L702 678 Z" />
          </g>
        </svg>
      </div>
      <div
        className="scene-scrim"
        aria-hidden="true"
        style={{
          background:
            "linear-gradient(180deg, rgba(12, 20, 38, 0.25) 0%, rgba(12, 20, 38, 0.36) 100%)",
        }}
      />
    </>
  );
};
