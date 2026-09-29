import React from 'react';

/**
 * PeekingBlobs:
 * Renders the two cute cuddling creatures (Red & Pink octopus blobs)
 * with a golden heart above them, designed to peek over card borders.
 */
export default function PeekingBlobs({ className = '', isFocused = false }) {
  return (
    <div
      className={`pointer-events-none select-none flex items-end justify-center relative animate-mascot-bob ${isFocused ? 'mascot-focus-peek' : ''} ${className}`}
      aria-hidden="true"
    >
      {/* Floating golden heart between them */}
      <div className="absolute -top-4.5 left-1/2 -translate-x-1/2 z-20 animate-float-heart">
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="drop-shadow-[0_0_12px_rgba(246,213,106,0.85)]"
        >
          <path
            d="M12 21.35L10.55 20.03C5.4 15.36 2 12.28 2 8.5C2 5.42 4.42 3 7.5 3C9.24 3 10.91 3.81 12 5.09C13.09 3.81 14.76 3 16.5 3C19.58 3 22 5.42 22 8.5C22 12.28 18.6 15.36 13.45 20.04L12 21.35Z"
            fill="#F6D56A"
          />
        </svg>
      </div>

      {/* Red Octopus Creature on the left, tilted slightly towards partner */}
      <img
        src="/red-octopus.svg"
        alt=""
        draggable={false}
        className="w-[72px] sm:w-[78px] h-auto object-contain -mr-3 z-10 transform rotate-[6deg] origin-bottom-right drop-shadow-[0_3px_6px_rgba(0,0,0,0.4)]"
      />

      {/* Pink Octopus Creature on the right, leaning into red blob */}
      <img
        src="/pink-octopus.svg"
        alt=""
        draggable={false}
        className="w-[68px] sm:w-[74px] h-auto object-contain -ml-3 z-10 transform -rotate-[6deg] origin-bottom-left drop-shadow-[0_3px_6px_rgba(0,0,0,0.4)]"
      />
    </div>
  );
}
