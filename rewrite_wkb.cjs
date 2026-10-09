const fs = require('fs');

const file = 'src/components/games/WhoKnowsBetter.jsx';
let content = fs.readFileSync(file, 'utf8');

// 1. Add framer-motion import
content = content.replace(
  "import Confetti from 'react-confetti';",
  "import Confetti from 'react-confetti';\nimport { motion, AnimatePresence } from 'framer-motion';"
);

// 2. Replace the return block
const newReturn = `  return (
    <div className="flex min-h-dvh flex-col bg-[#7DF9FF] text-ink font-rubik select-none relative overflow-x-hidden">
      {/* Background Grid Pattern Overlay */}
      <div className="absolute inset-0 z-0 opacity-40 pointer-events-none" style={{ backgroundImage: 'var(--grid-pattern)' }}></div>
      
      {/* Celebration confetti on correct guess or game end */}
      <AnimatePresence>
        {((showConfetti && isCorrect) || (showConfetti && stage === 'ended')) && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 pointer-events-none"
          >
            <Confetti
              width={windowDim.width}
              height={windowDim.height}
              recycle={false}
              numberOfPieces={stage === 'ended' ? 250 : 80}
              gravity={0.15}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Info Button */}
      <motion.button
        whileHover={{ scale: 1.05, x: -2, y: -2, boxShadow: '6px 6px 0 var(--ink)' }}
        whileTap={{ scale: 0.95, x: 2, y: 2, boxShadow: '0px 0px 0 var(--ink)' }}
        onClick={() => setShowInfoModal(true)}
        className="absolute bottom-4 left-4 w-12 h-12 bg-yellow border-[3px] border-ink rounded-full flex items-center justify-center shadow-[4px_4px_0_var(--ink)] z-40 cursor-pointer transition-colors"
        aria-label="How to play"
      >
        <Info size={24} className="text-ink" strokeWidth={2.5} />
      </motion.button>

      {/* Info Modal */}
      <AnimatePresence>
        {showInfoModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 backdrop-blur-sm p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20, rotate: -2 }}
              animate={{ scale: 1, y: 0, rotate: 0 }}
              exit={{ scale: 0.9, y: 20, opacity: 0 }}
              className="w-full max-w-sm rounded-2xl bg-cream border-[4px] border-ink p-6 shadow-[12px_12px_0_var(--ink)] font-rubik relative"
            >
              <motion.button
                whileHover={{ scale: 1.1, rotate: 90 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setShowInfoModal(false)}
                className="absolute -top-4 -right-4 w-12 h-12 bg-brand-pink border-[3px] border-ink rounded-full flex items-center justify-center text-white font-black hover:bg-coral shadow-[4px_4px_0_var(--ink)] cursor-pointer z-10"
                aria-label="Close"
              >
                <X size={24} strokeWidth={3} />
              </motion.button>
              <h3 className="text-3xl font-black uppercase text-ink tracking-tighter mb-5 flex items-center gap-3 border-b-[3px] border-ink pb-3">
                <span className="text-3xl">🧠</span> How to Play
              </h3>
              <div className="space-y-4 text-base font-bold text-ink/80 leading-relaxed">
                <p>🎯 <strong className="text-ink">Take turns:</strong> One person answers truthfully about themselves, the other guesses what they picked.</p>
                <p>🤫 <strong className="text-ink">Lock it in:</strong> Both players lock in their choices secretly.</p>
                <p>✨ <strong className="text-ink">Reveal:</strong> See if the guesser truly knows their partner! Swap roles next round.</p>
              </div>
              <motion.button
                whileHover={{ scale: 1.02, x: -2, y: -2, boxShadow: '6px 6px 0 var(--ink)' }}
                whileTap={{ scale: 0.98, x: 2, y: 2, boxShadow: '0px 0px 0 var(--ink)' }}
                onClick={() => setShowInfoModal(false)}
                className="mt-8 w-full py-4 bg-yellow border-[3px] border-ink text-ink text-lg font-black uppercase tracking-widest rounded-xl shadow-[4px_4px_0_var(--ink)] cursor-pointer"
              >
                Got it!
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-1 relative z-10 w-full max-w-md mx-auto">
        <AnimatePresence mode="wait">
          
          {/* ========================================= */}
          {/* 1. SETUP STAGE */}
          {/* ========================================= */}
          {stage === 'setup' && (
            <motion.div 
              key="setup"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.3 }}
              className="absolute inset-0 flex flex-col p-4 overflow-y-auto pb-24"
            >
              <div className="w-full space-y-6">
                
                <header className="flex items-center justify-between mb-2">
                  <h1 className="text-4xl font-black text-ink uppercase tracking-tighter drop-shadow-sm leading-none">
                    Who Knows Better
                  </h1>
                  <motion.button 
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={onExit} 
                    className="bg-coral border-[3px] border-ink px-3 py-1.5 rounded-full text-ink font-black text-xs uppercase tracking-widest shadow-[2px_2px_0_var(--ink)] cursor-pointer flex items-center gap-1 shrink-0"
                  >
                    <X size={14} strokeWidth={3} /> Leave
                  </motion.button>
                </header>

                {/* Category Selection */}
                <div className="bg-cream border-[4px] border-ink p-5 shadow-[8px_8px_0_var(--ink)] rounded-2xl space-y-4 relative">
                  <div className="absolute -top-3 -left-3 bg-brand-pink border-2 border-ink w-8 h-8 rounded-full flex items-center justify-center text-white font-black shadow-[2px_2px_0_var(--ink)] rotate-12">1</div>
                  <div className="border-b-[3px] border-ink/10 pb-2">
                    <span className="text-xl font-black text-ink uppercase tracking-widest">
                      Categories
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    {CATEGORIES.map((cat) => {
                      const isSelected = selectedCategories.includes(cat.id);
                      return (
                        <motion.button
                          key={cat.id}
                          whileHover={isSelected ? {} : { scale: 1.02, x: -2, y: -2, boxShadow: '4px 4px 0 var(--ink)' }}
                          whileTap={{ scale: 0.98, x: 2, y: 2, boxShadow: '0px 0px 0 var(--ink)' }}
                          type="button"
                          onClick={() => handleToggleCategory(cat.id)}
                          className={\`flex items-center justify-between p-3.5 rounded-xl border-[3px] border-ink cursor-pointer \${
                            isSelected
                              ? 'bg-yellow text-ink shadow-[4px_4px_0_var(--ink)] -translate-x-[2px] -translate-y-[2px]'
                              : 'bg-white text-ink shadow-[2px_2px_0_var(--ink)]'
                          }\`}
                        >
                          <div className="flex items-center gap-3 text-left">
                            <span className="text-3xl">{cat.emoji}</span>
                            <div className="leading-tight">
                              <div className="text-base font-black uppercase tracking-tight text-ink">
                                {cat.label}
                              </div>
                            </div>
                          </div>
                          {isSelected && (
                            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="bg-ink text-white rounded-full p-1">
                              <Check size={16} strokeWidth={4} />
                            </motion.div>
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Session Length Selection */}
                <div className="bg-cream border-[4px] border-ink p-5 shadow-[8px_8px_0_var(--ink)] rounded-2xl space-y-4 relative">
                  <div className="absolute -top-3 -left-3 bg-brand-pink border-2 border-ink w-8 h-8 rounded-full flex items-center justify-center text-white font-black shadow-[2px_2px_0_var(--ink)] -rotate-12">2</div>
                  <span className="text-xl font-black text-ink uppercase tracking-widest block border-b-[3px] border-ink/10 pb-2">
                    Session Length
                  </span>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { label: '10 Qs', val: 10 },
                      { label: '20 Qs', val: 20 },
                      { label: '30 Qs', val: 30 },
                    ].map((opt) => (
                      <motion.button
                        key={opt.label}
                        whileHover={roundLimit === opt.val ? {} : { scale: 1.05, y: -2, boxShadow: '4px 4px 0 var(--ink)' }}
                        whileTap={{ scale: 0.95, y: 2, boxShadow: '0px 0px 0 var(--ink)' }}
                        type="button"
                        onClick={() => handleChangeRoundLimit(opt.val)}
                        className={\`py-3.5 px-1 rounded-xl border-[3px] border-ink text-center cursor-pointer \${
                          roundLimit === opt.val
                            ? 'bg-yellow text-ink shadow-[4px_4px_0_var(--ink)] -translate-x-[2px] -translate-y-[2px]'
                            : 'bg-white text-ink shadow-[2px_2px_0_var(--ink)]'
                        }\`}
                      >
                        <div className="text-sm font-black uppercase tracking-tight">{opt.label}</div>
                      </motion.button>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-3 pt-4 pb-6">
                  <div className="flex justify-center mb-2 relative z-10">
                    <span className="text-xs text-ink font-black uppercase tracking-widest bg-white border-[3px] border-ink px-4 py-2 rounded-xl shadow-[4px_4px_0_var(--ink)] flex items-center gap-2">
                      <span className="inline-block w-3 h-3 rounded-full bg-brand-pink border-2 border-ink animate-pulse" />
                      Synced with {opponentName}
                    </span>
                  </div>
                  <motion.button
                    whileHover={selectedCategories.length === 0 ? {} : { scale: 1.02, x: -2, y: -2, boxShadow: '12px 12px 0 var(--ink)' }}
                    whileTap={selectedCategories.length === 0 ? {} : { scale: 0.98, x: 4, y: 4, boxShadow: '0px 0px 0 var(--ink)' }}
                    onClick={handleStartSession}
                    disabled={selectedCategories.length === 0}
                    className="w-full py-5 rounded-2xl bg-brand-pink border-[4px] border-ink text-white font-black text-2xl shadow-[8px_8px_0_var(--ink)] uppercase tracking-widest cursor-pointer disabled:opacity-50 disabled:grayscale flex items-center justify-center gap-3"
                  >
                    <Target size={28} strokeWidth={3} />
                    <span>TEST OUR BOND 💕</span>
                  </motion.button>
                </div>
              </div>
            </motion.div>
          )}

          {/* ========================================= */}
          {/* 2. IN-GAME STAGE (Playing / Revealed)     */}
          {/* ========================================= */}
          {(stage === 'playing' || stage === 'revealed') && (
            <motion.div 
              key="playing"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.3 }}
              className="absolute inset-0 flex flex-col"
            >
              {/* Top Navigation Bar */}
              <header className="border-b-[4px] border-ink bg-cream px-4 py-3 sticky top-0 z-20 shadow-sm">
                <div className="max-w-md mx-auto flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-black text-ink uppercase tracking-widest bg-white border-2 border-ink px-2 py-1 rounded shadow-[2px_2px_0_var(--ink)]">
                      {roundLimit === 'endless'
                        ? \`Q\${roundIndex + 1}\`
                        : \`Q\${roundIndex + 1}/\${roundLimit}\`}
                    </span>
                    
                    {/* Running Score Pill */}
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded bg-brand-pink border-2 border-ink text-xs text-white font-black uppercase tracking-widest shadow-[2px_2px_0_var(--ink)]">
                      <Target size={14} strokeWidth={3} />
                      <span>
                        {(scores.p1GuessesCorrect || 0) + (scores.p2GuessesCorrect || 0)}/
                        {scores.totalAnswered || 0}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={onExit}
                      className="bg-coral border-[3px] border-ink px-3 py-1 rounded-full text-ink font-black text-xs uppercase tracking-widest shadow-[2px_2px_0_var(--ink)] cursor-pointer flex items-center gap-1"
                    >
                      <X size={14} strokeWidth={3} /> Leave
                    </motion.button>
                  </div>
                </div>
              </header>

              {/* Main Playing Area */}
              <main className="flex-1 flex flex-col justify-between max-w-md w-full mx-auto p-4 sm:p-5 pb-24 overflow-y-auto">
                <div className="pt-2 text-center space-y-5">
                  {/* Active Role Indicator */}
                  <div className="flex flex-col items-center justify-center gap-2">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={isMyTurnToAnswer ? 'answer' : 'guess'}
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.8, opacity: 0 }}
                        className={\`inline-flex items-center gap-2 px-4 py-2 rounded-xl border-[3px] border-ink text-sm font-black shadow-[4px_4px_0_var(--ink)] uppercase tracking-wider \${
                          isMyTurnToAnswer ? 'bg-yellow text-ink' : 'bg-white text-ink'
                        }\`}
                      >
                        {isMyTurnToAnswer ? <UserCheck size={18} strokeWidth={3} /> : <Target size={18} strokeWidth={3} />}
                        <span>{isMyTurnToAnswer ? 'Your Turn to Answer' : \`Guess \${opponentName}'s Choice\`}</span>
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  {/* Question Text */}
                  <AnimatePresence mode="wait">
                    <motion.div 
                      key={roundIndex}
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -20, opacity: 0 }}
                      className="bg-cream border-[4px] border-ink p-6 rounded-2xl shadow-[8px_8px_0_var(--ink)] relative"
                    >
                      <div className="absolute -top-3 left-4 bg-white border-[3px] border-ink px-2.5 py-0.5 text-xs font-black rounded-lg shadow-[2px_2px_0_var(--ink)] flex items-center gap-1">
                        <span>{currentCatInfo.emoji}</span>
                        <span className="uppercase">{currentCatInfo.label}</span>
                      </div>
                      <h2 className="text-2xl sm:text-3xl font-black text-ink tracking-tight leading-snug mt-3">
                        {currentQuestion?.question}
                      </h2>
                      <div className="mt-4">
                        <span className="text-xs sm:text-sm font-black text-ink/70 bg-yellow/20 px-3 py-1.5 rounded-md border-2 border-dashed border-ink/20 uppercase tracking-widest">
                          {isMyTurnToAnswer
                            ? \`Pick truthfully. \${opponentName} is guessing!\`
                            : \`Predict what \${opponentName} will choose!\`}
                        </span>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Options List */}
                <div className="py-6 space-y-4 w-full">
                  <AnimatePresence mode="wait">
                    <motion.div key={roundIndex} className="space-y-3">
                      {currentQuestion?.options.map((optText, idx) => {
                        const label = optionLabels[idx] || \`\${idx + 1}\`;
                        const isSelectedByMe = myPick === idx;
                        const isAnswerPick = isRevealed && revealedResult?.answer === idx;
                        const isGuesserPick = isRevealed && revealedResult?.guess === idx;

                        let cardClasses = 'bg-white border-[4px] border-ink text-ink shadow-[4px_4px_0_var(--ink)]';
                        let scaleConfig = { scale: 1 };
                        let zIndex = 1;

                        if (!isRevealed) {
                          if (isSelectedByMe) {
                            cardClasses = 'bg-yellow border-[4px] border-ink text-ink shadow-[2px_2px_0_var(--ink)]';
                            scaleConfig = { scale: 0.98, x: -2, y: -2 };
                          }
                        } else {
                          if (isAnswerPick && isGuesserPick) {
                            cardClasses = 'bg-[#4ade80] border-[4px] border-ink text-ink shadow-[8px_8px_0_var(--ink)] relative';
                            scaleConfig = { scale: 1.05 };
                            zIndex = 10;
                          } else if (isAnswerPick) {
                            cardClasses = 'bg-brand-pink border-[4px] border-ink text-white shadow-[4px_4px_0_var(--ink)]';
                            scaleConfig = { scale: 1.02 };
                          } else if (isGuesserPick) {
                            cardClasses = 'bg-white border-[4px] border-ink border-dashed text-ink/50 shadow-none';
                            scaleConfig = { scale: 0.98 };
                          } else {
                            cardClasses = 'bg-white/50 border-[3px] border-ink text-ink/40 shadow-none';
                            scaleConfig = { scale: 0.95 };
                          }
                        }

                        return (
                          <motion.button
                            key={idx}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0, ...scaleConfig, zIndex }}
                            transition={{ delay: idx * 0.05 }}
                            whileHover={(!myPick && !isRevealed) ? { scale: 1.02, x: -2, y: -2, boxShadow: '8px 8px 0 var(--ink)' } : {}}
                            whileTap={(!myPick && !isRevealed) ? { scale: 0.98, x: 2, y: 2, boxShadow: '0px 0px 0 var(--ink)' } : {}}
                            disabled={myPick !== null || isRevealed}
                            onClick={() => handlePickOption(idx)}
                            className={\`w-full text-left p-4 sm:p-5 rounded-2xl cursor-pointer flex flex-col gap-2 \${cardClasses}\`}
                          >
                            <div className="flex items-start justify-between gap-3 w-full">
                              <div className="flex items-start gap-3">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-[3px] border-ink bg-white text-ink text-base font-black shadow-[2px_2px_0_var(--ink)]">
                                  {label}
                                </span>
                                <span className="text-base sm:text-lg font-black leading-snug pt-1.5 tracking-tight">
                                  {optText}
                                </span>
                              </div>

                              {/* Status Indicator Icon */}
                              <div className="shrink-0 pt-1">
                                {!isRevealed && isSelectedByMe && (
                                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="flex items-center gap-1.5 text-xs font-black bg-white px-2 py-1 border-2 border-ink rounded shadow-[2px_2px_0_var(--ink)]">
                                    <Lock size={14} strokeWidth={3} />
                                    <span className="hidden sm:inline uppercase">Locked</span>
                                  </motion.div>
                                )}
                                {isRevealed && isAnswerPick && isGuesserPick && (
                                  <motion.div initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} className="flex items-center gap-1 text-xs font-black bg-white px-2 py-1 border-2 border-ink rounded shadow-[2px_2px_0_var(--ink)]">
                                    <CheckCircle2 size={18} strokeWidth={3} className="text-[#4ade80]" />
                                  </motion.div>
                                )}
                              </div>
                            </div>

                            {/* Badges on Reveal */}
                            <AnimatePresence>
                              {isRevealed && (isAnswerPick || isGuesserPick) && (
                                <motion.div 
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  className="flex flex-wrap items-center gap-2 pt-2 pl-[3.25rem]"
                                >
                                  {isAnswerPick && isGuesserPick && (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded border-2 border-ink text-xs font-black uppercase bg-white text-ink shadow-[2px_2px_0_var(--ink)]">
                                      🎯 Match!
                                    </span>
                                  )}
                                  {isAnswerPick && !isGuesserPick && (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded border-2 border-ink text-xs font-black uppercase bg-white text-ink shadow-[2px_2px_0_var(--ink)]">
                                      ✍️ {answererName}'s Pick
                                    </span>
                                  )}
                                  {isGuesserPick && !isAnswerPick && (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded border-2 border-ink text-xs font-black uppercase bg-white text-ink shadow-[2px_2px_0_var(--ink)]">
                                      🔮 {guesserName}'s Guess
                                    </span>
                                  )}
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </motion.button>
                        );
                      })}
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Bottom Feedback & Navigation Section */}
                <div className="space-y-4">
                  <AnimatePresence mode="wait">
                    {/* Waiting / Locked Status Banner */}
                    {!isRevealed && (
                      <motion.div 
                        key="waiting"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="rounded-2xl border-[4px] border-ink bg-white p-5 text-center shadow-[6px_6px_0_var(--ink)]"
                      >
                        {myPick === null ? (
                          <div className="flex items-center justify-center gap-3 text-base font-black text-ink uppercase tracking-wide">
                            <span className="inline-block w-4 h-4 rounded-full bg-brand-pink border-[3px] border-ink animate-pulse" />
                            <span>
                              {isMyTurnToAnswer
                                ? 'Choose your secret answer...'
                                : \`Predict \${opponentName}'s answer...\`}
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center justify-center gap-2 text-base font-black uppercase tracking-wide">
                            {partnerLocked ? (
                              <span className="text-ink flex items-center gap-2">
                                <Lock size={20} strokeWidth={3} />
                                <span>{opponentName} locked in! Revealing...</span>
                              </span>
                            ) : (
                              <span className="text-ink/60 flex items-center gap-2">
                                <Lock size={20} strokeWidth={3} className="text-brand-pink" />
                                <span>You are locked! Waiting for {opponentName}...</span>
                              </span>
                            )}
                          </div>
                        )}
                      </motion.div>
                    )}

                    {/* Reveal Outcome Banner & Next Action */}
                    {isRevealed && (
                      <motion.div 
                        key="revealed"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="space-y-4"
                      >
                        <div
                          className={\`p-5 rounded-2xl border-[4px] border-ink text-center shadow-[6px_6px_0_var(--ink)] \${
                            isCorrect
                              ? 'bg-yellow text-ink'
                              : 'bg-white text-ink'
                          }\`}
                        >
                          <div className="text-base font-black uppercase tracking-wider flex flex-col sm:flex-row items-center justify-center gap-3">
                            {isCorrect ? (
                              <>
                                <motion.span initial={{ scale: 0 }} animate={{ scale: 1, rotate: [0, 15, -15, 0] }} transition={{ delay: 0.2 }} className="text-3xl">🎯</motion.span>
                                <span>
                                  {isMyTurnToGuess
                                    ? \`Nailed it! You know \${opponentName}!\`
                                    : \`\${opponentName} predicted you perfectly!\`}
                                </span>
                              </>
                            ) : (
                              <>
                                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="text-3xl">💔</motion.span>
                                <span>
                                  {isMyTurnToGuess
                                    ? \`Missed! \${opponentName} picked \${optionLabels[revealedResult?.answer]}.\`
                                    : \`\${opponentName} incorrectly guessed \${optionLabels[revealedResult?.guess]}.\`}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Next Question / Finish Button */}
                        <motion.button
                          whileHover={isAdvancing ? {} : { scale: 1.02, x: -2, y: -2, boxShadow: '8px 8px 0 var(--ink)' }}
                          whileTap={isAdvancing ? {} : { scale: 0.98, x: 2, y: 2, boxShadow: '0px 0px 0 var(--ink)' }}
                          disabled={isAdvancing}
                          onClick={handleNextQuestion}
                          className="w-full py-5 px-4 rounded-2xl bg-brand-pink border-[4px] border-ink text-white font-black text-xl uppercase tracking-widest flex items-center justify-center gap-3 cursor-pointer shadow-[6px_6px_0_var(--ink)]"
                        >
                          <span>{isLastQuestion ? 'View Final Results' : 'Next Question'}</span>
                          <ArrowRight size={24} strokeWidth={3} />
                        </motion.button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </main>
            </motion.div>
          )}

          {/* ========================================= */}
          {/* 3. END GAME STAGE                         */}
          {/* ========================================= */}
          {stage === 'ended' && (
            <motion.div 
              key="ended"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ type: "spring", damping: 20 }}
              className="absolute inset-0 flex flex-col justify-center p-4 pb-24 overflow-y-auto"
            >
              <div className="bg-cream border-[4px] border-ink rounded-3xl p-6 sm:p-8 shadow-[12px_12px_0_var(--ink)] text-center space-y-8 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-4 bg-[var(--grid-pattern)] opacity-30"></div>
                <div className="space-y-3 relative z-10 pt-2">
                  <motion.h2 
                    initial={{ y: -20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="text-4xl sm:text-5xl font-black uppercase text-ink tracking-tighter"
                  >
                    Game Over!
                  </motion.h2>
                  <p className="text-base font-bold text-ink/70">
                    Let's see how well you know each other.
                  </p>
                </div>

                {/* Combined Match Score */}
                <motion.div 
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.3, type: "spring" }}
                  className="bg-white border-[4px] border-ink rounded-3xl p-6 shadow-[6px_6px_0_var(--ink)] relative"
                >
                  <div className="absolute -top-4 -right-4 bg-yellow w-12 h-12 rounded-full border-[3px] border-ink flex items-center justify-center text-2xl shadow-[2px_2px_0_var(--ink)] rotate-12">
                    {combinedPercentage > 75 ? '🔥' : combinedPercentage > 50 ? '👍' : '😅'}
                  </div>
                  <div className="text-base font-black uppercase text-ink tracking-widest mb-2">
                    Total Match Score
                  </div>
                  <div className="text-7xl font-black text-brand-pink drop-shadow-md mb-4 flex justify-center items-end gap-1">
                    {combinedPercentage}<span className="text-4xl pb-2">%</span>
                  </div>
                  
                  <div className="w-full bg-cream border-[4px] border-ink h-8 rounded-full overflow-hidden shadow-inner relative">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: \`\${combinedPercentage}%\` }}
                      transition={{ duration: 1.5, ease: "easeOut", delay: 0.5 }}
                      className="bg-brand-pink h-full border-r-[4px] border-ink relative"
                    >
                      {/* Stripes effect */}
                      <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'linear-gradient(45deg, #000 25%, transparent 25%, transparent 50%, #000 50%, #000 75%, transparent 75%, transparent)', backgroundSize: '20px 20px' }}></div>
                    </motion.div>
                  </div>
                </motion.div>

                {/* Individual Stats */}
                <div className="grid grid-cols-2 gap-4">
                  <motion.div 
                    initial={{ x: -20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: 0.6 }}
                    className="bg-yellow border-[4px] border-ink rounded-2xl p-4 sm:p-5 shadow-[4px_4px_0_var(--ink)] text-left"
                  >
                    <div className="text-xs font-black uppercase tracking-widest text-ink/80 mb-2 truncate">
                      You Guessed
                    </div>
                    <div className="text-3xl font-black text-ink mb-1">
                      {myCorrect}<span className="text-xl text-ink/60">/{myGuessesCount}</span>
                    </div>
                    <div className="text-sm font-bold text-ink/80 bg-white inline-block px-2 py-0.5 rounded border-2 border-ink">{myAccuracy}% Acc</div>
                  </motion.div>

                  <motion.div 
                    initial={{ x: 20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: 0.7 }}
                    className="bg-coral border-[4px] border-ink rounded-2xl p-4 sm:p-5 shadow-[4px_4px_0_var(--ink)] text-left"
                  >
                    <div className="text-xs font-black uppercase tracking-widest text-ink/80 mb-2 truncate">
                      {opponentName} Guessed
                    </div>
                    <div className="text-3xl font-black text-ink mb-1">
                      {oppCorrect}<span className="text-xl text-ink/60">/{oppGuessesCount}</span>
                    </div>
                    <div className="text-sm font-bold text-ink/80 bg-white inline-block px-2 py-0.5 rounded border-2 border-ink">{oppAccuracy}% Acc</div>
                  </motion.div>
                </div>

                <motion.div 
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.9 }}
                  className="flex flex-col gap-3 pt-4"
                >
                  <motion.button
                    whileHover={{ scale: 1.02, x: -2, y: -2, boxShadow: '8px 8px 0 var(--ink)' }}
                    whileTap={{ scale: 0.98, x: 2, y: 2, boxShadow: '0px 0px 0 var(--ink)' }}
                    onClick={handleStartSession}
                    className="w-full py-5 rounded-2xl bg-brand-pink border-[4px] border-ink text-white font-black text-xl uppercase tracking-widest cursor-pointer flex items-center justify-center gap-3 shadow-[6px_6px_0_var(--ink)]"
                  >
                    <RotateCcw size={24} strokeWidth={3} />
                    <span>Play Again</span>
                  </motion.button>
                  <div className="flex gap-3">
                    <motion.button
                      whileHover={{ scale: 1.02, x: -2, y: -2, boxShadow: '6px 6px 0 var(--ink)' }}
                      whileTap={{ scale: 0.98, x: 2, y: 2, boxShadow: '0px 0px 0 var(--ink)' }}
                      onClick={handleReturnToSetup}
                      className="flex-1 py-4 rounded-2xl bg-white border-[4px] border-ink text-ink font-black text-sm shadow-[4px_4px_0_var(--ink)] uppercase tracking-widest cursor-pointer"
                    >
                      Setup
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.02, x: -2, y: -2, boxShadow: '6px 6px 0 var(--ink)' }}
                      whileTap={{ scale: 0.98, x: 2, y: 2, boxShadow: '0px 0px 0 var(--ink)' }}
                      onClick={onExit}
                      className="flex-1 py-4 rounded-2xl bg-coral border-[4px] border-ink text-ink font-black text-sm shadow-[4px_4px_0_var(--ink)] uppercase tracking-widest cursor-pointer flex items-center justify-center gap-2"
                    >
                      <X size={18} strokeWidth={3} /> Leave
                    </motion.button>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
`;

const startIndex = content.indexOf('  return (\n    <div className="flex min-h-dvh');
if (startIndex !== -1) {
  content = content.substring(0, startIndex) + newReturn + '\n}\n';
  fs.writeFileSync(file, content);
  console.log('Successfully updated WhoKnowsBetter.jsx');
} else {
  console.error('Could not find the start of the return block.');
}
