import React from 'react';

/**
 * ShipGraphic
 *
 * Renders a continuous, flat-vector SVG ship shape for a given ship class.
 * All vessels are strictly straight-line (classic Battleship rule).
 *
 * Features genuinely distinct vessel silhouettes:
 * 1. Carrier (5): Extra-wide flat-top flight deck, asymmetric starboard island tower, runway striping, catapults & arresting cables.
 * 2. Battleship (4): Heavy armored faceted dreadnought, 3 dual-gun turrets with long projecting barrels, central armored bridge & rangefinder.
 * 3. Cruiser (3): Lean clipper wedge hull, twin raked smokestacks, forward rapid-fire gun turret, midship bridge, and aft missile deck.
 * 4. Submarine (3): Cylindrical cigar hull, rounded sonar dome bulb, ballast limber grates, streamlined conning tower sail with periscope shears, and cruciform stern dive planes/rudder.
 * 5. Destroyer (2): Compact high-speed wedge, single forward naval gun, compact wheelhouse, large single funnel, and aft depth charge racks.
 */

// Helper to convert (u, v) longitudinal/lateral coordinates to SVG coordinates
function p(u, v, isHoriz) {
  return `${isHoriz ? u : v},${isHoriz ? v : u}`;
}

// Helper for rectangles
function R({ u, v, du, dv, isHoriz, rx = 0, ...props }) {
  return (
    <rect
      x={isHoriz ? u : v}
      y={isHoriz ? v : u}
      width={isHoriz ? du : dv}
      height={isHoriz ? dv : du}
      rx={rx}
      {...props}
    />
  );
}

// Helper for circles
function C({ u, v, r, isHoriz, ...props }) {
  return (
    <circle
      cx={isHoriz ? u : v}
      cy={isHoriz ? v : u}
      r={r}
      {...props}
    />
  );
}

// Helper for lines
function L({ u1, v1, u2, v2, isHoriz, ...props }) {
  return (
    <line
      x1={isHoriz ? u1 : v1}
      y1={isHoriz ? v1 : u1}
      x2={isHoriz ? u2 : v2}
      y2={isHoriz ? v2 : u2}
      {...props}
    />
  );
}

export default function ShipGraphic({ ship, className = '' }) {
  if (!ship) return null;

  const { id, size, isHorizontal = true, isSunk = false } = ship;
  const isHoriz = isHorizontal;

  // ViewBox matching exact cell bounds (each cell = 100 x 100)
  const viewBox = isHoriz
    ? `0 0 ${size * 100} 100`
    : `0 0 100 ${size * 100}`;

  // Theme colors strictly based on app brand tokens
  const theme = isSunk
    ? {
        hullFill: '#23161A',
        hullStroke: '#CF005A', // Brand Pink
        deckFill: '#1A1014',
        deckStroke: '#CF005A',
        superstructure: '#3D1524',
        accent: '#CF005A',
        lineColor: '#6B1B36',
        filter: 'drop-shadow(0 0 6px rgba(207,0,90,0.5))',
      }
    : {
        hullFill: '#EFE7DB', // Warm Cream token
        hullStroke: '#191919', // Dark base/border
        deckFill: '#DFD6C8', // Subtle shaded cream
        deckStroke: '#191919',
        superstructure: '#2A2622',
        accent: '#D6F24C', // Neon Lime Accent token
        accentMuted: '#38BDF8', // Sage Blue token
        lineColor: '#5C5449',
        filter: 'drop-shadow(1px 2px 2px rgba(0,0,0,0.5))',
      };

  return (
    <svg
      viewBox={viewBox}
      className={`w-full h-full pointer-events-none select-none ${className}`}
      style={{ filter: theme.filter }}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* 1. CARRIER (Size 5: 500x100) — Extra-wide floating airfield */}
      {id === 'carrier' && (
        <g>
          {/* Main Flight Deck: Extra-wide beam (v = 12..88) */}
          <path
            d={`M ${p(14, 22, isHoriz)}
                L ${p(24, 12, isHoriz)}
                L ${p(440, 12, isHoriz)}
                L ${p(490, 42, isHoriz)}
                Q ${p(494, 50, isHoriz)} ${p(490, 58, isHoriz)}
                L ${p(440, 88, isHoriz)}
                L ${p(24, 88, isHoriz)}
                L ${p(14, 78, isHoriz)}
                Z`}
            fill={theme.hullFill}
            stroke={theme.hullStroke}
            strokeWidth="3"
            strokeLinejoin="round"
          />

          {/* Inset Flight Deck Area */}
          <path
            d={`M ${p(22, 18, isHoriz)}
                L ${p(432, 18, isHoriz)}
                L ${p(478, 50, isHoriz)}
                L ${p(432, 82, isHoriz)}
                L ${p(22, 82, isHoriz)}
                Z`}
            fill={theme.deckFill}
            stroke={theme.deckStroke}
            strokeWidth="1.5"
          />

          {/* Runway Border Guidelines */}
          <L u1={30} v1={32} u2={435} v2={32} isHoriz={isHoriz} stroke={theme.lineColor} strokeWidth="1.5" />
          <L u1={30} v1={68} u2={435} v2={68} isHoriz={isHoriz} stroke={theme.lineColor} strokeWidth="1.5" />

          {/* Runway Centerline (Bold dashed line) */}
          <L
            u1={35}
            v1={50}
            u2={455}
            v2={50}
            isHoriz={isHoriz}
            stroke={isSunk ? theme.lineColor : '#FFFFFF'}
            strokeWidth="3.5"
            strokeDasharray="18,10"
            strokeLinecap="round"
          />

          {/* Angled Touchdown Strip Marking */}
          <L
            u1={30}
            v1={78}
            u2={280}
            v2={22}
            isHoriz={isHoriz}
            stroke={theme.accentMuted || '#38BDF8'}
            strokeWidth="2"
            strokeDasharray="10,6"
          />

          {/* Catapult Launch Tracks at Bow */}
          <L u1={360} v1={40} u2={450} v2={40} isHoriz={isHoriz} stroke={theme.hullStroke} strokeWidth="3" />
          <L u1={360} v1={60} u2={450} v2={60} isHoriz={isHoriz} stroke={theme.hullStroke} strokeWidth="3" />
          <R u={356} v={38} du={8} dv={5} isHoriz={isHoriz} fill={theme.accent} />
          <R u={356} v={58} du={8} dv={5} isHoriz={isHoriz} fill={theme.accent} />

          {/* Deck Aircraft Elevators */}
          <R u={130} v={72} du={42} dv={14} isHoriz={isHoriz} fill={theme.superstructure} stroke={theme.hullStroke} strokeWidth="1.5" rx={1} />
          <R u={365} v={14} du={42} dv={14} isHoriz={isHoriz} fill={theme.superstructure} stroke={theme.hullStroke} strokeWidth="1.5" rx={1} />

          {/* Asymmetric Starboard Island Command Tower (v = 13..29, u = 240..315) */}
          <R
            u={240}
            v={13}
            du={75}
            dv={16}
            isHoriz={isHoriz}
            fill={theme.superstructure}
            stroke={theme.hullStroke}
            strokeWidth="2.5"
            rx={3}
          />
          {/* Island Primary Mast & Radar Tower */}
          <R u={268} v={8} du={20} dv={8} isHoriz={isHoriz} fill={theme.superstructure} stroke={theme.hullStroke} strokeWidth="1.5" rx={1} />
          <L u1={278} v1={8} u2={278} v2={2} isHoriz={isHoriz} stroke={theme.hullStroke} strokeWidth="2.5" />
          <L u1={270} v1={4} u2={286} v2={4} isHoriz={isHoriz} stroke={theme.hullStroke} strokeWidth="2" />
          <C u={278} v={2} r={2} isHoriz={isHoriz} fill={theme.accent} />

          {/* Flight Control Windows */}
          <R u={275} v={17} du={32} dv={5} isHoriz={isHoriz} fill={theme.accent} rx={1} />

          {/* 4 Stern Arrestor Cables */}
          <L u1={42} v1={24} u2={42} v2={76} isHoriz={isHoriz} stroke={theme.hullStroke} strokeWidth="2" />
          <L u1={56} v1={24} u2={56} v2={76} isHoriz={isHoriz} stroke={theme.hullStroke} strokeWidth="2" />
          <L u1={70} v1={24} u2={70} v2={76} isHoriz={isHoriz} stroke={theme.hullStroke} strokeWidth="2" />
          <L u1={84} v1={24} u2={84} v2={76} isHoriz={isHoriz} stroke={theme.hullStroke} strokeWidth="2" />
        </g>
      )}

      {/* 2. BATTLESHIP (Size 4: 400x100) — Armored dreadnought with 3 heavy gun turrets */}
      {id === 'battleship' && (
        <g>
          {/* Heavy Armored Hull: Faceted armor belt, sharp clipper bow (v = 17..83) */}
          <path
            d={`M ${p(15, 32, isHoriz)}
                Q ${p(8, 50, isHoriz)} ${p(15, 68, isHoriz)}
                L ${p(110, 80, isHoriz)}
                L ${p(280, 80, isHoriz)}
                L ${p(325, 74, isHoriz)}
                Q ${p(368, 68, isHoriz)} ${p(394, 50, isHoriz)}
                Q ${p(368, 32, isHoriz)} ${p(325, 26, isHoriz)}
                L ${p(280, 20, isHoriz)}
                L ${p(110, 20, isHoriz)}
                Z`}
            fill={theme.hullFill}
            stroke={theme.hullStroke}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />

          {/* Inset Armored Citadel Deck */}
          <path
            d={`M ${p(25, 34, isHoriz)}
                L ${p(105, 26, isHoriz)}
                L ${p(285, 26, isHoriz)}
                Q ${p(340, 32, isHoriz)} ${p(372, 50, isHoriz)}
                Q ${p(340, 68, isHoriz)} ${p(285, 74, isHoriz)}
                L ${p(105, 74, isHoriz)}
                L ${p(25, 66, isHoriz)}
                Z`}
            fill={theme.deckFill}
            stroke={theme.deckStroke}
            strokeWidth="1.5"
          />

          {/* Side Armor Belt Plating Lines */}
          <L u1={110} v1={20} u2={280} v2={20} isHoriz={isHoriz} stroke={theme.hullStroke} strokeWidth="3" />
          <L u1={110} v1={80} u2={280} v2={80} isHoriz={isHoriz} stroke={theme.hullStroke} strokeWidth="3" />

          {/* Central Armored Citadel Superstructure */}
          <R
            u={140}
            v={32}
            du={105}
            dv={36}
            isHoriz={isHoriz}
            fill={theme.superstructure}
            stroke={theme.hullStroke}
            strokeWidth="2.5"
            rx={4}
          />
          {/* Heavy Armored Smokestack */}
          <R u={148} v={40} du={22} dv={20} isHoriz={isHoriz} fill="#141210" stroke={theme.hullStroke} strokeWidth="1.5" rx={3} />
          {/* Conning Tower Bridge */}
          <R
            u={180}
            v={38}
            du={46}
            dv={24}
            isHoriz={isHoriz}
            fill={theme.hullFill}
            stroke={theme.hullStroke}
            strokeWidth="2"
            rx={3}
          />
          {/* Conning Tower Slit Windows */}
          <R u={204} v={42} du={16} dv={16} isHoriz={isHoriz} fill={theme.accent} rx={1} />
          {/* Optical Rangefinder Bar */}
          <L u1={192} v1={24} u2={192} v2={76} isHoriz={isHoriz} stroke={theme.hullStroke} strokeWidth="3" />
          <C u={192} v={24} r={3} isHoriz={isHoriz} fill={theme.accent} />
          <C u={192} v={76} r={3} isHoriz={isHoriz} fill={theme.accent} />

          {/* Forward Turret 1 (Bow, Heaviest) */}
          <g>
            <R u={328} v={44} du={48} dv={4.5} isHoriz={isHoriz} fill={theme.hullStroke} rx={1} />
            <R u={328} v={51.5} du={48} dv={4.5} isHoriz={isHoriz} fill={theme.hullStroke} rx={1} />
            <C u={328} v={50} r={14} isHoriz={isHoriz} fill={theme.superstructure} stroke={theme.hullStroke} strokeWidth="2.5" />
            <C u={328} v={50} r={6} isHoriz={isHoriz} fill={theme.hullFill} />
          </g>

          {/* Forward Turret 2 (Superfiring, stepped behind Turret 1) */}
          <g>
            <R u={275} v={44} du={46} dv={4.5} isHoriz={isHoriz} fill={theme.hullStroke} rx={1} />
            <R u={275} v={51.5} du={46} dv={4.5} isHoriz={isHoriz} fill={theme.hullStroke} rx={1} />
            <C u={276} v={50} r={15} isHoriz={isHoriz} fill={theme.superstructure} stroke={theme.hullStroke} strokeWidth="2.5" />
            <C u={276} v={50} r={6.5} isHoriz={isHoriz} fill={theme.hullFill} />
          </g>

          {/* Aft Turret (Pointing toward Stern) */}
          <g>
            <R u={26} v={44} du={46} dv={4.5} isHoriz={isHoriz} fill={theme.hullStroke} rx={1} />
            <R u={26} v={51.5} du={46} dv={4.5} isHoriz={isHoriz} fill={theme.hullStroke} rx={1} />
            <C u={72} v={50} r={14} isHoriz={isHoriz} fill={theme.superstructure} stroke={theme.hullStroke} strokeWidth="2.5" />
            <C u={72} v={50} r={6} isHoriz={isHoriz} fill={theme.hullFill} />
          </g>
        </g>
      )}

      {/* 3. CRUISER (Size 3: 300x100) — Fast surface warship with twin raked funnels & bridge */}
      {id === 'cruiser' && (
        <g>
          {/* Sleek, Narrow Clipper Hull (v = 24..76) */}
          <path
            d={`M ${p(12, 34, isHoriz)}
                Q ${p(8, 50, isHoriz)} ${p(12, 66, isHoriz)}
                L ${p(228, 76, isHoriz)}
                Q ${p(266, 68, isHoriz)} ${p(294, 50, isHoriz)}
                Q ${p(266, 32, isHoriz)} ${p(228, 24, isHoriz)}
                Z`}
            fill={theme.hullFill}
            stroke={theme.hullStroke}
            strokeWidth="3"
            strokeLinejoin="round"
          />

          {/* Inset Teak Deck */}
          <path
            d={`M ${p(20, 36, isHoriz)}
                Q ${p(14, 50, isHoriz)} ${p(20, 64, isHoriz)}
                L ${p(220, 70, isHoriz)}
                Q ${p(255, 64, isHoriz)} ${p(278, 50, isHoriz)}
                Q ${p(255, 36, isHoriz)} ${p(220, 30, isHoriz)}
                Z`}
            fill={theme.deckFill}
            stroke={theme.deckStroke}
            strokeWidth="1.5"
          />

          {/* Forward Rapid-Fire Naval Gun Turret */}
          <g>
            <R u={235} v={46} du={40} dv={3.5} isHoriz={isHoriz} fill={theme.hullStroke} rx={1} />
            <R u={235} v={51} du={40} dv={3.5} isHoriz={isHoriz} fill={theme.hullStroke} rx={1} />
            <C u={236} v={50} r={11} isHoriz={isHoriz} fill={theme.superstructure} stroke={theme.hullStroke} strokeWidth="2" />
            <C u={236} v={50} r={4.5} isHoriz={isHoriz} fill={theme.hullFill} />
          </g>

          {/* Bridge & Wheelhouse Superstructure */}
          <R
            u={160}
            v={35}
            du={50}
            dv={30}
            isHoriz={isHoriz}
            fill={theme.superstructure}
            stroke={theme.hullStroke}
            strokeWidth="2"
            rx={3}
          />
          {/* Panoramic Wheelhouse Observation Windows */}
          <R u={186} v={40} du={20} dv={20} isHoriz={isHoriz} fill={theme.accent} rx={2} />
          <L u1={196} v1={32} u2={196} v2={68} isHoriz={isHoriz} stroke={theme.hullStroke} strokeWidth="2" />

          {/* DISTINCTIVE TWIN RAKED SMOKESTACKS / FUNNELS */}
          <g>
            {/* Forward Funnel */}
            <R u={130} v={41} du={18} dv={18} isHoriz={isHoriz} fill="#141210" stroke={theme.hullStroke} strokeWidth="1.5" rx={3} />
            <R u={133} v={44} du={12} dv={12} isHoriz={isHoriz} fill={theme.lineColor} rx={1} />
            {/* Aft Funnel */}
            <R u={98} v={41} du={18} dv={18} isHoriz={isHoriz} fill="#141210" stroke={theme.hullStroke} strokeWidth="1.5" rx={3} />
            <R u={101} v={44} du={12} dv={12} isHoriz={isHoriz} fill={theme.lineColor} rx={1} />
          </g>

          {/* Aft Missile Launcher / Depth Deck */}
          <g>
            <R u={42} v={38} du={32} dv={24} isHoriz={isHoriz} fill={theme.superstructure} stroke={theme.hullStroke} strokeWidth="1.5" rx={2} />
            <R u={46} v={44} du={24} dv={12} isHoriz={isHoriz} fill={theme.accentMuted || '#38BDF8'} rx={1} />
            <C u={58} v={50} r={4} isHoriz={isHoriz} fill="#141210" />
          </g>
        </g>
      )}

      {/* 4. SUBMARINE (Size 3: 300x100) — Stealth cylindrical hull with periscope sail & dive planes */}
      {id === 'submarine' && (
        <g>
          {/* Cylindrical Submarine Hull: Rounded bow bulb, no boat deck, tapered tail */}
          <path
            d={`M ${p(14, 44, isHoriz)}
                L ${p(14, 56, isHoriz)}
                L ${p(44, 76, isHoriz)}
                L ${p(245, 76, isHoriz)}
                C ${p(274, 76, isHoriz)} ${p(292, 66, isHoriz)} ${p(292, 50, isHoriz)}
                C ${p(292, 34, isHoriz)} ${p(274, 24, isHoriz)} ${p(245, 24, isHoriz)}
                L ${p(44, 24, isHoriz)}
                Z`}
            fill={theme.hullFill}
            stroke={theme.hullStroke}
            strokeWidth="3.5"
            strokeLinejoin="round"
          />

          {/* Recessed Submarine Casing Deck */}
          <path
            d={`M ${p(48, 32, isHoriz)}
                L ${p(240, 32, isHoriz)}
                Q ${p(272, 34, isHoriz)} ${p(276, 50, isHoriz)}
                Q ${p(272, 66, isHoriz)} ${p(240, 68, isHoriz)}
                L ${p(48, 68, isHoriz)}
                Z`}
            fill={theme.deckFill}
            stroke={theme.deckStroke}
            strokeWidth="1.5"
          />

          {/* Stern Cruciform Diving Planes / Rudder Assembly */}
          <R u={14} v={16} du={18} dv={68} isHoriz={isHoriz} fill={theme.superstructure} stroke={theme.hullStroke} strokeWidth="2.5" rx={2} />
          {/* Propeller Boss & Screw Hub */}
          <R u={5} v={44} du={9} dv={12} isHoriz={isHoriz} fill="#141210" stroke={theme.hullStroke} strokeWidth="1.5" rx={2} />

          {/* Limber Holes / Ballast Flood Grates (Port & Starboard) */}
          <L u1={65} v1={40} u2={125} v2={40} isHoriz={isHoriz} stroke={theme.lineColor} strokeWidth="3" strokeDasharray="6,4" />
          <L u1={190} v1={40} u2={250} v2={40} isHoriz={isHoriz} stroke={theme.lineColor} strokeWidth="3" strokeDasharray="6,4" />
          <L u1={65} v1={60} u2={125} v2={60} isHoriz={isHoriz} stroke={theme.lineColor} strokeWidth="3" strokeDasharray="6,4" />
          <L u1={190} v1={60} u2={250} v2={60} isHoriz={isHoriz} stroke={theme.lineColor} strokeWidth="3" strokeDasharray="6,4" />

          {/* Bow Torpedo Tubes Hatch Marks */}
          <C u={265} v={42} r={4.5} isHoriz={isHoriz} fill={theme.superstructure} stroke={theme.hullStroke} strokeWidth="1.5" />
          <C u={265} v={58} r={4.5} isHoriz={isHoriz} fill={theme.superstructure} stroke={theme.hullStroke} strokeWidth="1.5" />

          {/* Streamlined Central Conning Tower (Sail) */}
          <R
            u={132}
            v={36}
            du={60}
            dv={28}
            isHoriz={isHoriz}
            fill={theme.superstructure}
            stroke={theme.hullStroke}
            strokeWidth="2.5"
            rx={10}
          />
          {/* Attack Periscope & Snorkel Masts */}
          <C u={150} v={50} r={4} isHoriz={isHoriz} fill={theme.accent} />
          <C u={166} v={50} r={3} isHoriz={isHoriz} fill="#FFFFFF" />
          <R u={142} v={45} du={12} dv={10} isHoriz={isHoriz} fill="#141210" rx={2} />
        </g>
      )}

      {/* 5. DESTROYER (Size 2: 200x100) — Compact, high-speed wedge escort with depth charges */}
      {id === 'destroyer' && (
        <g>
          {/* Compact Wedge Hull, Flat Transom Stern (v = 22..78) */}
          <path
            d={`M ${p(10, 30, isHoriz)}
                L ${p(10, 70, isHoriz)}
                L ${p(130, 78, isHoriz)}
                Q ${p(172, 72, isHoriz)} ${p(195, 50, isHoriz)}
                Q ${p(172, 28, isHoriz)} ${p(130, 22, isHoriz)}
                Z`}
            fill={theme.hullFill}
            stroke={theme.hullStroke}
            strokeWidth="3"
            strokeLinejoin="round"
          />

          {/* Inset Deck */}
          <path
            d={`M ${p(18, 34, isHoriz)}
                L ${p(18, 66, isHoriz)}
                L ${p(126, 72, isHoriz)}
                Q ${p(162, 66, isHoriz)} ${p(182, 50, isHoriz)}
                Q ${p(162, 34, isHoriz)} ${p(126, 28, isHoriz)}
                Z`}
            fill={theme.deckFill}
            stroke={theme.deckStroke}
            strokeWidth="1.5"
          />

          {/* Forward Gun Turret (Prominent single heavy naval gun) */}
          <g>
            <R u={142} v={47.5} du={38} dv={5} isHoriz={isHoriz} fill={theme.hullStroke} rx={1} />
            <C u={144} v={50} r={11} isHoriz={isHoriz} fill={theme.superstructure} stroke={theme.hullStroke} strokeWidth="2" />
            <C u={144} v={50} r={4.5} isHoriz={isHoriz} fill={theme.hullFill} />
          </g>

          {/* Compact Wheelhouse / Bridge */}
          <R
            u={86}
            v={36}
            du={44}
            dv={28}
            isHoriz={isHoriz}
            fill={theme.superstructure}
            stroke={theme.hullStroke}
            strokeWidth="2"
            rx={3}
          />
          {/* Bridge Glass Windows */}
          <R u={110} v={41} du={16} dv={18} isHoriz={isHoriz} fill={theme.accent} rx={1.5} />

          {/* Single Large Funnel */}
          <R u={58} v={41} du={20} dv={18} isHoriz={isHoriz} fill="#141210" stroke={theme.hullStroke} strokeWidth="1.5" rx={3} />

          {/* Stern Depth Charge Racks */}
          <g>
            <R u={14} v={34} du={18} dv={10} isHoriz={isHoriz} fill={theme.superstructure} stroke={theme.hullStroke} strokeWidth="1.5" rx={1} />
            <R u={14} v={56} du={18} dv={10} isHoriz={isHoriz} fill={theme.superstructure} stroke={theme.hullStroke} strokeWidth="1.5" rx={1} />
            <C u={20} v={39} r={3} isHoriz={isHoriz} fill={theme.accentMuted || '#38BDF8'} />
            <C u={20} v={61} r={3} isHoriz={isHoriz} fill={theme.accentMuted || '#38BDF8'} />
          </g>
        </g>
      )}
    </svg>
  );
}
