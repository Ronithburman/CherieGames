import React from 'react';

export default function LeaveButton({ onClick, shadowColor = 'var(--ink)', className = '', children = 'Leave Game' }) {
  return (
    <button
      onClick={onClick}
      style={{ '--btn-shadow': shadowColor }}
      className={`px-4 py-2 rounded-xl border-[3px] border-ink bg-[#FF4757] text-white font-rubik font-black uppercase tracking-wide text-sm hover:bg-[#E63946] transition-colors cursor-pointer shadow-[3px_3px_0_var(--btn-shadow)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--btn-shadow)] shrink-0 ${className}`}
    >
      {children}
    </button>
  );
}
