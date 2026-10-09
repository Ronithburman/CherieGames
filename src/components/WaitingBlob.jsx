import React from 'react';

/**
 * WaitingBlob:
 * Renders the dashed silhouette creature for the missing partner
 * in the Game Lobby waiting state (matching Column 3 of the Figma reference).
 */
export default function WaitingBlob({ className = '', color = 'pink', style }) {
  const isRed = color === 'red';
  const strokeColor = isRed ? '#FC4F49' : '#E395B7';
  const fillColor = isRed ? 'rgba(252, 79, 73, 0.05)' : 'rgba(227, 149, 183, 0.05)';

  return (
    <svg
      width="395"
      height="354"
      viewBox="0 0 395 354"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
      aria-hidden="true"
    >
      {/* Minimal dashed silhouette body (Empty sticker slot) */}
      <path
        d="M181.781 19.3304C260.34 18.6455 324.58 84.6215 325.262 166.691C325.272 167.87 325.269 169.046 325.253 170.217C325.122 179.496 325.448 188.807 325.525 198.086C325.539 199.645 325.515 201.186 325.459 202.705C325.127 211.665 330.528 220.214 338.261 224.727C363.206 239.285 373.04 268.895 360.229 290.863C347.417 312.832 316.81 318.841 291.864 304.284C278.777 296.646 260.99 293.259 247.616 300.387C246.347 301.064 245.067 301.721 243.776 302.358C239.846 304.299 236.341 306.988 233.169 310.017C221.047 321.595 203.692 328.921 184.362 329.09C164.973 329.258 147.45 322.194 135.129 310.766C131.99 307.855 128.52 305.29 124.65 303.465C123.514 302.93 122.384 302.38 121.265 301.814C108.412 295.329 91.8438 298.661 79.5312 306.134C54.8321 321.125 24.1272 315.65 10.9511 293.909C-2.22347 272.167 7.1176 242.39 31.8167 227.399C37.8578 223.733 41.6848 216.818 40.9749 209.781C40.6758 206.807 40.5058 203.727 40.4789 200.572C40.478 200.32 40.477 200.071 40.4758 199.822C40.4653 189.619 40.8608 179.374 40.7753 169.171C40.0925 87.1023 103.223 20.0157 181.781 19.3304Z"
        fill="transparent"
        stroke="var(--ink)"
        strokeWidth="10"
        strokeDasharray="20 20"
        strokeLinecap="round"
        opacity="0.35"
      />
    </svg>
  );
}
