import React, { useState } from 'react';
import { X, Volume2, Vibrate, Eye, Activity, Clock, ShieldAlert } from 'lucide-react';

const StickerToggle = ({ label, icon: Icon, checked, onChange, color = 'bg-coral' }) => (
  <div 
    className="flex items-center justify-between py-3 cursor-pointer group px-2" 
    onClick={() => onChange(!checked)}
  >
    <div className="flex items-center gap-3">
      <div className={`w-8 h-8 rounded-full border-[2.5px] border-ink flex items-center justify-center transition-colors ${checked ? color : 'bg-cream'}`}>
        <Icon className={`w-4 h-4 text-ink stroke-[2.5px] ${!checked && 'opacity-50'}`} />
      </div>
      <span className="font-rubik font-bold text-ink text-[15px] uppercase tracking-wide group-hover:drop-shadow-[1px_1px_0_var(--yellow)] transition-all">
        {label}
      </span>
    </div>
    <div className={`relative w-[52px] h-[30px] border-[3px] border-ink rounded-full transition-colors duration-200 ${checked ? color : 'bg-cream'}`}>
      <div className={`absolute top-1/2 -translate-y-1/2 w-[20px] h-[20px] bg-white border-[3px] border-ink rounded-full shadow-[2px_2px_0_var(--ink)] transition-transform duration-200 ${checked ? 'translate-x-[24px]' : 'translate-x-[4px]'}`} />
    </div>
  </div>
);

export function SettingsModal({ isOpen, onClose, isHost = false }) {
  // Temporary local state for demonstration
  const [name, setName] = useState('PLAYER 1');
  const [avatar, setAvatar] = useState('👾');
  
  const [sfx, setSfx] = useState(true);
  const [haptics, setHaptics] = useState(true);
  
  const [colorblind, setColorblind] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  
  const [blitzMode, setBlitzMode] = useState(false);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-ink/60 backdrop-blur-[4px] cursor-pointer animate-fade-in-backdrop"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative w-full max-w-md bg-white border-[4px] border-ink rounded-[24px] shadow-[8px_8px_0_var(--ink)] flex flex-col max-h-[90vh] animate-slide-up-modal">
        
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b-[4px] border-ink bg-yellow rounded-t-[20px]">
          <h2 className="font-rubik font-black text-ink text-2xl uppercase tracking-wider drop-shadow-[2px_2px_0_white]">
            Options
          </h2>
          <button 
            onClick={onClose}
            className="w-10 h-10 bg-white border-[3px] border-ink rounded-full flex items-center justify-center shadow-[3px_3px_0_var(--ink)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0_var(--ink)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none transition-all"
          >
            <X className="w-6 h-6 text-ink stroke-[3px]" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto overflow-x-hidden flex flex-col gap-8">
          
          {/* Identity Section */}
          <section>
            <h3 className="font-rubik font-black text-ink text-lg uppercase mb-3 inline-block relative">
              Identity
              <span className="absolute bottom-1 left-0 w-full h-[6px] bg-pink -z-10" />
            </h3>
            
            <div className="flex gap-3 mb-4">
              <div className="w-14 h-14 bg-cream border-[3px] border-ink rounded-[12px] flex items-center justify-center text-3xl shadow-[3px_3px_0_var(--ink)] shrink-0">
                {avatar}
              </div>
              <input 
                type="text" 
                value={name}
                onChange={e => setName(e.target.value.toUpperCase())}
                className="w-full h-14 bg-white border-[3px] border-ink rounded-[12px] px-4 font-rubik font-black text-xl text-ink outline-none focus:shadow-[4px_4px_0_var(--coral)] transition-shadow uppercase"
                placeholder="TAG..."
                maxLength={8}
              />
            </div>
            
            <div className="grid grid-cols-6 gap-2">
              {['👾', '💀', '👑', '🤡', '🤖', '🦊'].map(emoji => (
                <button 
                  key={emoji}
                  className={`aspect-square flex items-center justify-center text-2xl border-[3px] border-ink rounded-[10px] transition-all ${
                    avatar === emoji 
                      ? 'bg-yellow shadow-[3px_3px_0_var(--ink)] -translate-y-1' 
                      : 'bg-cream hover:bg-white hover:-translate-y-1'
                  }`}
                  onClick={() => setAvatar(emoji)}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </section>

          {/* Sensory Section */}
          <section>
            <h3 className="font-rubik font-black text-ink text-lg uppercase mb-3 inline-block relative">
              Game Feel
              <span className="absolute bottom-1 left-0 w-full h-[6px] bg-coral -z-10" />
            </h3>
            <div className="flex flex-col gap-1 bg-cream/30 border-[3px] border-ink rounded-[16px] p-2">
              <StickerToggle 
                label="Sound Effects" 
                icon={Volume2} 
                checked={sfx} 
                onChange={setSfx} 
                color="bg-coral"
              />
              <StickerToggle 
                label="Haptic Feedback" 
                icon={Vibrate} 
                checked={haptics} 
                onChange={setHaptics} 
                color="bg-coral"
              />
            </div>
          </section>

          {/* Accessibility Section */}
          <section>
            <h3 className="font-rubik font-black text-ink text-lg uppercase mb-3 inline-block relative">
              Accessibility
              <span className="absolute bottom-1 left-0 w-full h-[6px] bg-yellow -z-10" />
            </h3>
            <div className="flex flex-col gap-1 bg-cream/30 border-[3px] border-ink rounded-[16px] p-2">
              <StickerToggle 
                label="Colorblind Mode" 
                icon={Eye} 
                checked={colorblind} 
                onChange={setColorblind} 
                color="bg-yellow"
              />
              <StickerToggle 
                label="Reduced Motion" 
                icon={Activity} 
                checked={reducedMotion} 
                onChange={setReducedMotion} 
                color="bg-yellow"
              />
            </div>
          </section>

          {/* House Rules (Host Only) */}
          {isHost && (
            <section>
              <h3 className="font-rubik font-black text-coral text-lg uppercase mb-3 flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-coral stroke-[3px]" />
                House Rules
              </h3>
              <div className="flex flex-col gap-1 bg-ink text-cream border-[3px] border-ink rounded-[16px] p-2">
                <p className="px-3 pt-1 text-xs font-space font-bold opacity-80 uppercase tracking-wider mb-2">
                  Only the lobby host can change these settings.
                </p>
                <div className="bg-white rounded-[10px] p-1 border-[2px] border-ink text-ink">
                  <StickerToggle 
                    label="Blitz Timer (30s)" 
                    icon={Clock} 
                    checked={blitzMode} 
                    onChange={setBlitzMode} 
                    color="bg-pink"
                  />
                </div>
              </div>
            </section>
          )}

        </div>
      </div>
    </div>
  );
}
