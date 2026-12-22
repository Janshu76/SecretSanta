import React from "react";

/**
 * Organizer Admin Dashboard: Warm Workshop / Lantern Study
 * Deep walnut & evergreen backdrop with soft brass desk-lantern warmth.
 */
export const WorkshopStudyScene: React.FC = () => {
  return (
    <>
      <div className="scene-backdrop" aria-hidden="true">
        <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="wk-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1e1615" />
              <stop offset="50%" stopColor="#281d1a" />
              <stop offset="100%" stopColor="#172822" />
            </linearGradient>
            <radialGradient id="wk-lantern-left" cx="14%" cy="24%" r="38%">
              <stop offset="0%" stopColor="#f5be62" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#f5be62" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="wk-lantern-right" cx="88%" cy="76%" r="38%">
              <stop offset="0%" stopColor="#e59e4c" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#e59e4c" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="1440" height="900" fill="url(#wk-bg)" />
          <rect width="1440" height="900" fill="url(#wk-lantern-left)" />
          <rect width="1440" height="900" fill="url(#wk-lantern-right)" />

          {/* Subtle arched workshop window panes */}
          <g opacity="0.24" stroke="#c39344" strokeWidth="2" fill="none">
            <path d="M 80 620 L 80 260 A 110 110 0 0 1 300 260 L 300 620 Z" />
            <line x1="190" y1="150" x2="190" y2="620" />
            <line x1="80" y1="360" x2="300" y2="360" />

            <path d="M 1140 620 L 1140 260 A 110 110 0 0 1 1360 260 L 1360 620 Z" />
            <line x1="1250" y1="150" x2="1250" y2="620" />
            <line x1="1140" y1="360" x2="1360" y2="360" />
          </g>

          {/* Subtle evergreen boughs in corners */}
          <path d="M0 760 C 120 710 240 730 340 820 L 0 900 Z" fill="#1b3428" opacity="0.72" />
          <path d="M1440 740 C 1320 700 1200 720 1090 830 L 1440 900 Z" fill="#1b3428" opacity="0.72" />
        </svg>
      </div>
      <div
        className="scene-scrim"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(circle at center, rgba(16, 12, 12, 0.08) 0%, rgba(16, 12, 12, 0.34) 100%)",
        }}
      />
    </>
  );
};
