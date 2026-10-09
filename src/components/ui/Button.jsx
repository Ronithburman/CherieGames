import React from 'react';
import { gameAudio } from '../../utils/gameAudio.js';

const variantClasses = {
  coral: 'bg-coral',
  pink: 'bg-pink',
  yellow: 'bg-yellow',
  cream: 'bg-cream'
};

const Button = ({
  variant = 'coral',
  icon: Icon,
  children,
  onClick,
  onPointerEnter,
  onPointerDown,
  className = '',
  textClassName = '',
  type = 'button',
  ...props
}) => {
  const bgClass = variantClasses[variant] || variantClasses.coral;

  const handlePointerEnter = (e) => {
    gameAudio.hover();
    if (onPointerEnter) onPointerEnter(e);
  };

  const handlePointerDown = (e) => {
    gameAudio.pop();
    if (onPointerDown) onPointerDown(e);
  };

  return (
    <button
      type={type}
      onClick={onClick}
      onPointerEnter={handlePointerEnter}
      onPointerDown={handlePointerDown}
      disabled={props.disabled}
      className={`group flex items-center h-[62px] w-full ${bgClass} rounded-[16px] border-[3px] border-ink shadow-[5px_5px_0_var(--shadow-btn)] transition-all duration-100 ease-out motion-reduce:transition-none hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[6px_6px_0_var(--shadow-btn)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-[2px_2px_0_var(--shadow-btn)] focus-visible:outline focus-visible:outline-3 focus-visible:outline-yellow focus-visible:outline-offset-3 disabled:opacity-50 disabled:pointer-events-none disabled:shadow-[2px_2px_0_var(--shadow-btn)] disabled:translate-x-[3px] disabled:translate-y-[3px] ${className}`}
      {...props}
    >
      {Icon && (
        <div className="w-[36px] h-[36px] ml-[15px] bg-cream rounded-full border-[3px] border-ink shadow-[2px_2px_0_var(--ink)] flex items-center justify-center shrink-0">
          <Icon className="w-[18px] h-[18px] text-ink stroke-[2.3px] stroke-current" />
        </div>
      )}

      <div className={`flex-1 text-center font-black uppercase [font-size:clamp(18px,6.97vw,28px)] tracking-[0.7px] leading-[32px] ${textClassName || 'text-ink [text-shadow:2px_2px_0_var(--cream)]'} ${Icon ? '' : 'px-4'}`}>
        {children}
      </div>

      {Icon && (
        <div className="w-[36px] mr-[15px] shrink-0" aria-hidden="true" />
      )}
    </button>
  );
};

export default Button;
