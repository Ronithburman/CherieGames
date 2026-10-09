import React, { useState } from 'react';
import { Plus, KeyRound, Volume2, VolumeX, Lock, Zap } from 'lucide-react';
import { gameAudio } from '../utils/gameAudio.js';
import { games } from '../data/gameList.js';
import Button from './ui/Button';

import logoSvg from '../assets/home/logo-v3.svg';
import mascotsSvg from '../assets/home/blobs-v3.svg';
import starCreamSvg from '../assets/home/whitestar-v3.svg';
import starYellowSvg from '../assets/home/yellowstar-v3.svg';

export default function Home({ onCreateRoom, onEnterRoom }) {
  const [isMuted, setIsMuted] = useState(gameAudio.isMuted());
  const [activeModal, setActiveModal] = useState(null);

  const handleToggleSound = () => {
    gameAudio.hover();
    const next = gameAudio.toggleMute();
    setIsMuted(next);
  };

  const gameCount = games.length;

  return (
    <>
      <div className="fixed inset-0 w-full overflow-y-auto flex flex-col font-rubik bg-bg text-ink">
        {/* Global Background Stars */}
        <div className="absolute inset-0 pointer-events-none z-0">
          <img src={starCreamSvg} alt="" className="absolute" style={{ left: '18%', top: '85%', width: '16px', transform: 'rotate(-15deg)' }} />
          <img src={starCreamSvg} alt="" className="absolute hidden lg:block" style={{ left: '82%', top: '15%', width: '16px', transform: 'rotate(-15deg)' }} />
          <img src={starCreamSvg} alt="" className="absolute" style={{ left: '5%', top: '65%', width: '16px', transform: 'rotate(-15deg)' }} />
          <img src={starCreamSvg} alt="" className="absolute hidden lg:block" style={{ left: '45%', top: '75%', width: '16px', transform: 'rotate(-15deg)' }} />
          <img src={starCreamSvg} alt="" className="absolute" style={{ left: '92%', top: '60%', width: '16px', transform: 'rotate(-15deg)' }} />
          <img src={starCreamSvg} alt="" className="absolute" style={{ left: '12%', top: '8%', width: '16px', transform: 'rotate(-15deg)' }} />

          <img src={starYellowSvg} alt="" className="absolute" style={{ left: '8%', top: '30%', width: '22px', transform: 'rotate(20deg)' }} />
          <img src={starYellowSvg} alt="" className="absolute" style={{ left: '75%', top: '35%', width: '22px', transform: 'rotate(20deg)' }} />
          <img src={starYellowSvg} alt="" className="absolute" style={{ left: '60%', top: '90%', width: '22px', transform: 'rotate(20deg)' }} />
          <img src={starYellowSvg} alt="" className="absolute hidden lg:block" style={{ left: '80%', top: '5%', width: '22px', transform: 'rotate(20deg)' }} />
          <img src={starYellowSvg} alt="" className="absolute hidden lg:block" style={{ left: '40%', top: '12%', width: '22px', transform: 'rotate(20deg)' }} />
        </div>

        {/* Main Container */}
        <div className="mx-auto w-full lg:max-w-[1440px] min-h-[100dvh] flex flex-col pt-[max(env(safe-area-inset-top),24px)] pb-[max(env(safe-area-inset-bottom),24px)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] lg:px-6 xl:px-8 relative z-10">

          {/* ========================================= */}
          {/* MOBILE & TABLET LAYOUT (Hidden on lg)     */}
          {/* ========================================= */}
          <div className="flex flex-col lg:hidden w-full h-full min-h-min justify-center flex-1">

            {/* Header */}
            <header className="flex justify-between items-center px-[26px] md:px-8 relative z-10 shrink-0 w-full pt-2 mx-auto max-w-[800px]">
              <img src={logoSvg} alt="Cherie Games" className="w-[119px] h-auto" />
              <button
                onClick={handleToggleSound}
                className="w-[44px] h-[44px] rounded-full bg-yellow border-[3px] border-ink flex items-center justify-center shadow-[3px_3px_0_var(--shadow-toggle)] transition-all duration-100 ease-out hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[4px_4px_0_var(--shadow-toggle)] active:translate-x-[3px] active:translate-y-[3px] active:shadow-[0px_0px_0_var(--shadow-toggle)]"
                aria-label={isMuted ? "Turn sound on" : "Mute sound"}
              >
                {isMuted ? (
                  <VolumeX className="w-[22px] h-[22px] text-ink stroke-[2.3px]" />
                ) : (
                  <Volume2 className="w-[22px] h-[22px] text-ink stroke-[2.3px]" />
                )}
              </button>
            </header>

            {/* Headline */}
            <div className="w-full px-[26px] mt-8 shrink-0 flex justify-center mx-auto max-w-[640px]">
              <h1 className="text-center uppercase leading-[1.05] font-black text-[clamp(28px,8.95vw,48px)] font-rubik text-headline tracking-tight w-full">
                <span className="whitespace-nowrap">Same Game.</span><br />
                <span className="whitespace-nowrap">Different Places.</span>
              </h1>
            </div>

            {/* Ghost Illustration */}
            <div className="w-full flex items-center justify-center relative z-10 py-[4vh] shrink-0 overflow-x-clip">
              <img
                src={mascotsSvg}
                alt=""
                className="w-[122vw] max-w-[550px] h-auto shrink-0"
                aria-hidden="true"
              />
            </div>

            {/* Action Area */}
            <div className="w-full px-[26px] flex flex-col gap-[14px] shrink-0 relative z-10 pb-6 mx-auto max-w-[640px]">
              <Button variant="coral" icon={Plus} onClick={() => { gameAudio.pop(); onCreateRoom(); }}>
                Create Room
              </Button>
              <Button variant="pink" icon={KeyRound} onClick={() => { gameAudio.pop(); onEnterRoom(); }}>
                Enter Room
              </Button>
            </div>

            {/* Pill / Badge */}
            <div className="px-[26px] flex justify-center shrink-0 relative z-10 pb-6 mx-auto max-w-[640px]">
              <div className="bg-cream border-[2px] border-ink rounded-[6px] px-[14px] py-[6px] flex items-center justify-center gap-2 shadow-[3px_3px_0_var(--ink)] transform -rotate-[3deg] -skew-x-[1.67deg] transition-all duration-100 hover:scale-105">
                <Lock className="w-[14px] h-[14px] text-ink stroke-[2.3px] shrink-0" />
                <span className="font-black uppercase text-ink text-[clamp(11px,3.73vw,15px)] tracking-[0.55px] leading-[14px] pt-[2px] whitespace-nowrap">
                  FREE &middot; NO LOGIN &middot; {gameCount}+ GAMES
                </span>
              </div>
            </div>

          </div>


          {/* ========================================= */}
          {/* DESKTOP LAYOUT (Hidden on mobile/tablet)  */}
          {/* ========================================= */}
          <div className="hidden lg:flex flex-col w-full flex-1 max-h-[850px] my-auto">

          {/* Desktop Header */}
          <header className="hidden lg:flex justify-between items-center pt-8 pb-6 w-full shrink-0">
            <img src={logoSvg} alt="Cherie Games" className="w-[119px] h-auto" />

            <div className="flex gap-[23px] items-center">
              <button
                onClick={handleToggleSound}
                className="w-[53px] h-[53px] rounded-full bg-cream border-[3px] border-ink flex items-center justify-center shadow-[3px_3px_0_#FC4F49] transition-all duration-100 ease-out hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[4px_4px_0_#FC4F49] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#FC4F49]"
                aria-label={isMuted ? "Turn sound on" : "Mute sound"}
              >
                {isMuted ? (
                  <VolumeX className="w-[22px] h-[22px] text-ink stroke-[2.3px]" />
                ) : (
                  <Volume2 className="w-[22px] h-[22px] text-ink stroke-[2.3px]" />
                )}
              </button>
              <button
                onClick={() => setActiveModal('how')}
                className="w-[182px] h-[53px] rounded-[16px] bg-cream border-[3px] border-ink font-bold uppercase text-[20px] text-ink shadow-[4px_4px_0_#FC4F49] transition-all hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[5px_5px_0_#FC4F49] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#FC4F49]">
                How it works
              </button>
              <button
                onClick={() => setActiveModal('about')}
                className="w-[182px] h-[53px] rounded-[16px] bg-cream border-[3px] border-ink font-bold uppercase text-[20px] text-ink shadow-[4px_4px_0_#FC4F49] transition-all hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[5px_5px_0_#FC4F49] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#FC4F49]">
                About
              </button>
            </div>
          </header>

          {/* Desktop Hero Section */}
          <div className="hidden lg:flex items-center w-full shrink-0 relative mt-[2vh] lg:mt-[4vh] xl:mt-[6vh] z-10">

            {/* Left Column: Content */}
            <div className="flex flex-col items-start z-10 relative">
              {/* Pill */}
              <div className="bg-cream border-[2px] border-ink rounded-[10px] px-[12px] py-[4px] flex items-center gap-[6px] shadow-[3px_3px_0_#E395B7] mb-6 shrink-0 transition-transform hover:scale-105 ml-[4px]">
                <Lock className="w-[14px] h-[14px] text-ink stroke-[2.5px] shrink-0" />
                <span className="font-black uppercase text-ink text-[15px] tracking-[0.5px] pt-[1px] leading-[14px]">
                  FREE &middot; NO LOGIN &middot; {gameCount}+ GAMES
                </span>
              </div>

              {/* Headline */}
              <h1 className="text-left uppercase leading-[1.05] font-black text-[clamp(42px,5vw,64px)] font-rubik text-headline tracking-tight shrink-0 max-w-[700px] mb-2">
                <span className="whitespace-nowrap">Same Game.</span> <span className="whitespace-nowrap text-white">Different Places.</span>
              </h1>

              {/* Subheading */}
              <p className="font-bold text-[clamp(20px,2vw,24px)] text-yellow mt-2 mb-10 shrink-0 font-space">
                Fun little games just for the two of you.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-col gap-[14px] w-[390px] p-[12px_20px_8px] shrink-0 bg-transparent -ml-[20px]">
                <Button variant="coral" icon={Plus} onClick={() => { gameAudio.pop(); onCreateRoom(); }}>
                  Create Room
                </Button>
                <Button variant="pink" icon={KeyRound} onClick={() => { gameAudio.pop(); onEnterRoom(); }}>
                  Enter Room
                </Button>
              </div>
            </div>

            {/* Right Column: Visuals */}
            <div className="absolute right-0 top-[40%] -translate-y-1/2 z-0 pointer-events-none w-[52%] max-w-[661px]">
              <img
                src={mascotsSvg}
                alt="Cherie Mascots"
                className="w-full h-auto object-contain transition-transform duration-1000 animate-[mascot-bob_4s_ease-in-out_infinite]"
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Desktop Footer Features */}
          <div className="hidden lg:flex justify-between items-center pt-8 pb-12 mt-auto w-full shrink-0 z-10 relative">
            {/* Feature 1 */}
            <div className="flex-1 flex justify-center items-center gap-5">
              <div className="w-[85px] h-[75px] rounded-[16px] bg-cream border-[3px] border-ink flex items-center justify-center shrink-0 shadow-[5px_5px_0_#F6D56A]">
                <Zap className="w-10 h-10 text-ink fill-transparent stroke-[2.5px]" />
              </div>
              <div className="flex flex-col justify-center">
                <h3 className="font-bold text-[20px] capitalize text-headline leading-tight font-space">Real-Time Play</h3>
                <p className="text-[16px] text-[#C4C4C4] font-space font-light mt-[4px] whitespace-nowrap leading-[1.28]">Play together, no matter<br />the distance.</p>
              </div>
            </div>

            <div className="w-[1px] h-[94px] bg-[#474747] shrink-0 mx-2" />

            {/* Feature 2 */}
            <div className="flex-1 flex justify-center items-center gap-5">
              <div className="w-[85px] h-[75px] rounded-[16px] bg-cream border-[3px] border-ink flex items-center justify-center shrink-0 shadow-[5px_5px_0_#F6D56A]">
                <KeyRound className="w-10 h-10 text-ink stroke-[2.5px]" />
              </div>
              <div className="flex flex-col justify-center">
                <h3 className="font-bold text-[20px] capitalize text-headline leading-tight font-space">Private Rooms</h3>
                <p className="text-[16px] text-[#C4C4C4] font-space font-light mt-[4px] whitespace-nowrap leading-[1.28]">Just the two of you.</p>
              </div>
            </div>

            <div className="w-[1px] h-[94px] bg-[#474747] shrink-0 mx-2" />

            {/* Feature 3 */}
            <div className="flex-1 flex justify-center items-center gap-5">
              <div className="w-[85px] h-[75px] rounded-[16px] bg-cream border-[3px] border-ink flex items-center justify-center shrink-0 shadow-[5px_5px_0_#F6D56A]">
                <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M20 20 L33 11.5 A15 15 0 1 0 33 28.5 Z" fill="#000000" />
                  <circle cx="21" cy="11.5" r="3" fill="#FFF" />
                </svg>
              </div>
              <div className="flex flex-col justify-center">
                <h3 className="font-bold text-[20px] capitalize text-headline leading-tight font-space">Many Games</h3>
                <p className="text-[16px] text-[#C4C4C4] font-space font-light mt-[4px] whitespace-nowrap leading-[1.28]">New way to connect</p>
              </div>
            </div>
          </div>
          </div>
        </div>
      </div>

      {/* ─── Informational Modals (How it works & About) ──────────── */}
      {activeModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-bg border-[3px] border-ink p-6 shadow-[8px_8px_0_#FC4F49]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b-[3px] border-ink">
              <h2 className="font-rubik font-black uppercase text-2xl text-headline tracking-tight">
                {activeModal === 'how' ? 'How it works' : 'About Cherie'}
              </h2>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-8 h-8 rounded-full border-[2px] border-ink bg-cream hover:bg-yellow text-ink flex items-center justify-center transition-all cursor-pointer text-sm shadow-[2px_2px_0_#FFCB47] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[3px_3px_0_#FFCB47] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
              >
                ✕
              </button>
            </div>

            <div className="py-5 font-space text-[15px] text-white leading-relaxed space-y-4">
              {activeModal === 'how' ? (
                <>
                  <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-coral border-[2px] border-ink text-ink text-sm font-black flex items-center justify-center shrink-0 mt-0.5 shadow-[2px_2px_0_var(--ink)]">1</span>
                    <p><strong className="text-white">Create a Room:</strong> Hit &quot;Create Room&quot; to generate your private 4-character room code.</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-yellow border-[2px] border-ink text-ink text-sm font-black flex items-center justify-center shrink-0 mt-0.5 shadow-[2px_2px_0_var(--ink)]">2</span>
                    <p><strong className="text-white">Invite Your Partner:</strong> Share the link or code so they can join instantly from any device.</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-pink border-[2px] border-ink text-ink text-sm font-black flex items-center justify-center shrink-0 mt-0.5 shadow-[2px_2px_0_var(--ink)]">3</span>
                    <p><strong className="text-white">Play Together:</strong> Choose from 10+ games like Battleship, BombParty, Chess, and Checkers!</p>
                  </div>
                </>
              ) : (
                <>
                  <p>
                    <strong className="text-yellow">Cherie</strong> is a cozy, private games web app built specifically for long-distance couples, partners, and close friends to connect no matter the distance.
                  </p>
                  <p>
                    Everything runs in real time directly in your browser. No accounts, no logins, no app store downloads required — just pure connection and fun together.
                  </p>
                </>
              )}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-6 py-2 rounded-xl bg-cream border-[3px] border-ink text-ink font-rubik font-black uppercase tracking-wide text-sm hover:bg-coral transition-all cursor-pointer shadow-[4px_4px_0_#38BDF8] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[5px_5px_0_#38BDF8] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
