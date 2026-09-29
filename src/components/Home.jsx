import React, { useState } from 'react';

export default function Home({ onCreateRoom, onEnterRoom }) {
  const [activeModal, setActiveModal] = useState(null); // 'how' | 'about' | null

  return (
    <div className="relative min-h-dvh w-screen flex flex-col items-center justify-center bg-[#0B0E10] text-[#EEEEEE] font-space select-none overflow-x-hidden overflow-y-auto">
      {/* ─── Unified Responsive Content Frame ──────────────────────── */}
      {/* Kept cohesively grouped together with controlled gaps so content never separates into 3 parts */}
      {/* on 75% zoom or large displays. On mobile: perfectly centered vertically. */}
      <div className="w-full max-w-[1280px] xl:max-w-[1340px] flex flex-col justify-center items-center my-auto px-5 sm:px-8 md:px-8 lg:px-10 xl:px-10 py-4 sm:py-6 md:py-6 gap-4 md:gap-5 lg:gap-6">

        {/* ─── Top Navigation Bar (desktop only) ────────────────────── */}
        <header className="relative z-10 w-full hidden md:flex shrink-0 items-center justify-between">
          {/* Wordmark — visible on desktop (proportional width), hidden on mobile */}
          <div>
            <img
              src="/cherie-wordmark.svg"
              alt="cherie"
              className="w-[200px] lg:w-[230px] xl:w-[241px] h-auto object-contain object-left select-none pointer-events-none"
              draggable={false}
            />
          </div>

          {/* Nav pills — desktop only, exact Figma dimensions (129x33 and 86x33, r:6px) */}
          <nav className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveModal('how')}
              className="w-[120px] lg:w-[129px] h-[33px] flex items-center justify-center font-space text-[15px] lg:text-[16px] font-normal text-white bg-[rgba(34,34,34,0.54)] border border-[#575757] rounded-[6px] hover:border-[#888888] hover:bg-[rgba(50,50,50,0.6)] transition-all cursor-pointer"
            >
              How it works
            </button>
            <button
              type="button"
              onClick={() => setActiveModal('about')}
              className="w-[80px] lg:w-[86px] h-[33px] flex items-center justify-center font-space text-[15px] lg:text-[16px] font-normal text-white bg-[rgba(34,34,34,0.54)] border border-[#575757] rounded-[6px] hover:border-[#888888] hover:bg-[rgba(50,50,50,0.6)] transition-all cursor-pointer"
            >
              About
            </button>
          </nav>
        </header>

        {/* ─── Hero Section ────────────────────────────────────────── */}
        <main className="relative w-full flex flex-col md:flex-row items-center justify-center md:justify-between py-1 md:py-2 gap-4 lg:gap-6 z-10">

          {/* ── Left Column: Headline, Subtitle, CTAs (and mobile layout) ── */}
          <div className="flex flex-col items-center md:items-start justify-center w-full md:w-auto my-auto shrink-0 z-10">

            {/* Mobile wordmark — centered, matches Figma mobile header */}
            <div className="md:hidden w-full flex justify-center pt-1 pb-1">
              <img
                src="/cherie-wordmark.svg"
                alt="cherie"
                className="w-full max-w-[300px] sm:max-w-[347px] h-auto object-contain select-none pointer-events-none"
                draggable={false}
              />
            </div>

            {/* Headline: Baloo font, exactly 2 lines, responsive scaling */}
            <div className="font-baloo font-extrabold text-center md:text-left tracking-tight mt-2 sm:mt-3 md:mt-0">
              <div className="text-[26px] sm:text-[30px] md:text-[54px] lg:text-[68px] xl:text-[78px] leading-[1.2] md:leading-[1.14] whitespace-nowrap">
                <span className="text-white">Same </span>
                <span className="text-[#F6D56A]">Game.</span>
              </div>
              <div className="text-[26px] sm:text-[30px] md:text-[54px] lg:text-[68px] xl:text-[78px] leading-[1.2] md:leading-[1.14] whitespace-nowrap">
                <span className="text-[#FC4F49]">Different </span>
                <span className="text-white">Places.</span>
              </div>
            </div>

            {/* Subtitle: Space Grotesk 24px (desktop), 16px (mobile) */}
            <p className="font-space font-normal text-[15px] sm:text-[16px] md:text-[20px] lg:text-[24px] text-[#C4C4C4] text-center md:text-left mt-2 md:mt-3.5 max-w-[210px] md:max-w-none capitalize leading-snug">
              Fun little games just for the two of you.
            </p>

            {/* Mobile illustration (between subtitle and CTAs) */}
            <div className="md:hidden w-full flex justify-center items-center my-3 sm:my-4 pointer-events-none">
              <img
                src="/octopus-illustration.svg"
                alt="Two cute creatures leaning together with a heart"
                className="w-full max-w-[340px] sm:max-w-[360px] h-auto object-contain"
                draggable={false}
              />
            </div>

            {/* CTA Buttons: exact dimensions from Figma */}
            <div className="flex flex-col w-full max-w-[324px] md:max-w-[340px] lg:max-w-[367px] gap-2.5 md:gap-3 mt-3 md:mt-6 lg:mt-8 mx-auto md:mx-0">
              <button
                id="home-create-room"
                type="button"
                onClick={onCreateRoom}
                className="w-full h-[54px] md:h-[56px] bg-[#EEEEEE] text-[#FC4F49] font-space font-bold text-[15px] md:text-[16px] uppercase rounded-[8px] transition-all hover:bg-white active:scale-[0.98] cursor-pointer flex items-center justify-center shadow-sm"
              >
                CREATE ROOM
              </button>
              <button
                id="home-enter-room"
                type="button"
                onClick={onEnterRoom}
                className="w-full h-[54px] md:h-[56px] bg-transparent text-[#EEEEEE] font-space font-bold text-[15px] md:text-[16px] uppercase rounded-[8px] border border-[#EEEEEE] transition-all hover:bg-white/10 active:scale-[0.98] cursor-pointer flex items-center justify-center"
              >
                ENTER ROOM
              </button>

              {/* Tagline centered under buttons */}
              <p className="font-space font-normal text-[13px] md:text-[14px] text-[#CACACA] text-center mt-2 md:mt-2.5 uppercase">
                FREE &nbsp;.&nbsp; NO LOGIN &nbsp;.&nbsp; 10+ GAMES
              </p>
            </div>
          </div>

          {/* ── Right Column: Octopus Illustration (desktop only) ── */}
          <div className="hidden md:flex flex-1 min-w-0 items-center justify-center lg:justify-end select-none pointer-events-none">
            <img
              src="/octopus-illustration.svg"
              alt="Two cute creatures leaning together with a heart"
              className="w-full max-w-[500px] lg:max-w-[600px] xl:max-w-[661px] max-h-[50vh] lg:max-h-[398px] h-auto object-contain"
              draggable={false}
            />
          </div>
        </main>

        {/* ─── Feature Strip (desktop only, exact Figma 3-column layout) ── */}
        <footer className="hidden md:flex shrink-0 w-full pt-2 lg:pt-3 items-center justify-between">
          {/* Feature 1: Real-Time Play */}
          <div className="flex items-center gap-3.5 lg:gap-4 flex-1 min-w-0">
            <div className="w-[58px] lg:w-[67px] h-[58px] lg:h-[67px] rounded-[8px] bg-[#1A1C1E] border border-[#343434] flex items-center justify-center shrink-0">
              <svg width="36" height="36" viewBox="0 0 46 46" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M25 3L11 27H23L21 43L35 19H23L25 3Z" fill="#F6D56A" stroke="#F6D56A" strokeWidth="1.5" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="flex flex-col min-w-0">
              <h3 className="font-space font-bold text-[18px] lg:text-[20px] text-white whitespace-nowrap leading-tight">
                Real-Time Play
              </h3>
              <p className="font-space font-light text-[14px] lg:text-[16px] text-white/90 leading-snug mt-0.5 lg:mt-1">
                Play Together, No Matter The Distance.
              </p>
            </div>
          </div>

          {/* Divider */}
          <div className="w-px h-[54px] lg:h-[64px] bg-[#474747] mx-4 lg:mx-8 shrink-0" />

          {/* Feature 2: Private Rooms (Red Key) */}
          <div className="flex items-center gap-3.5 lg:gap-4 flex-1 min-w-0">
            <div className="w-[58px] lg:w-[67px] h-[58px] lg:h-[67px] rounded-[8px] bg-[#1A1C1E] border border-[#343434] flex items-center justify-center shrink-0">
              <svg width="34" height="34" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="13" cy="27" r="6" stroke="#FC4F49" strokeWidth="4" />
                <path d="M17.5 22.5L32 8" stroke="#FC4F49" strokeWidth="4" strokeLinecap="round" />
                <path d="M24 16L28 20" stroke="#FC4F49" strokeWidth="3.5" strokeLinecap="round" />
                <path d="M28.5 11.5L32.5 15.5" stroke="#FC4F49" strokeWidth="3.5" strokeLinecap="round" />
              </svg>
            </div>
            <div className="flex flex-col min-w-0">
              <h3 className="font-space font-bold text-[18px] lg:text-[20px] text-white whitespace-nowrap leading-tight">
                Private Rooms
              </h3>
              <p className="font-space font-light text-[14px] lg:text-[16px] text-white/90 leading-snug mt-0.5 lg:mt-1">
                Just The Two Of You.
              </p>
            </div>
          </div>

          {/* Divider */}
          <div className="w-px h-[54px] lg:h-[64px] bg-[#474747] mx-4 lg:mx-8 shrink-0" />

          {/* Feature 3: Many Games (Pink Pacman) */}
          <div className="flex items-center gap-3.5 lg:gap-4 flex-1 min-w-0">
            <div className="w-[58px] lg:w-[67px] h-[58px] lg:h-[67px] rounded-[8px] bg-[#1A1C1E] border border-[#343434] flex items-center justify-center shrink-0">
              <svg width="36" height="36" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M20 20 L33 11.5 A15 15 0 1 0 33 28.5 Z" fill="#E395B7" />
                <circle cx="21" cy="11.5" r="2.5" fill="#000000" />
              </svg>
            </div>
            <div className="flex flex-col min-w-0">
              <h3 className="font-space font-bold text-[18px] lg:text-[20px] text-white whitespace-nowrap leading-tight">
                Many Games
              </h3>
              <p className="font-space font-light text-[14px] lg:text-[16px] text-white/90 leading-snug mt-0.5 lg:mt-1">
                New Way To Connect
              </p>
            </div>
          </div>
        </footer>
      </div>

      {/* ─── Informational Modals (How it works & About) ──────────── */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#14171A] border border-[#343434] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#25282C]">
              <h2 className="font-baloo text-2xl text-white">
                {activeModal === 'how' ? 'How it works' : 'About Cherie'}
              </h2>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="w-8 h-8 rounded-full bg-[#1F2327] hover:bg-[#2C3136] text-white/70 hover:text-white flex items-center justify-center transition-colors cursor-pointer text-sm"
              >
                ✕
              </button>
            </div>

            <div className="py-5 font-space text-[15px] text-[#C4C4C4] leading-relaxed space-y-3">
              {activeModal === 'how' ? (
                <>
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#FC4F49]/20 text-[#FC4F49] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">1</span>
                    <p><strong className="text-white">Create a Room:</strong> Hit "Create Room" to generate your private 4-character room code.</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#F6D56A]/20 text-[#F6D56A] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">2</span>
                    <p><strong className="text-white">Invite Your Partner:</strong> Share the link or code so they can join instantly from any device.</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#E395B7]/20 text-[#E395B7] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">3</span>
                    <p><strong className="text-white">Play Together:</strong> Choose from 10+ games like Battleship, BombParty, Chess, Checkers, and Wordle Duel!</p>
                  </div>
                </>
              ) : (
                <>
                  <p>
                    <strong className="text-white">Cherie</strong> is a cozy, private games web app built specifically for long-distance couples, partners, and close friends to connect no matter the distance.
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
                className="px-5 py-2 rounded-lg bg-[#EEEEEE] text-[#0B0E10] font-space font-semibold text-sm hover:bg-white transition-colors cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
