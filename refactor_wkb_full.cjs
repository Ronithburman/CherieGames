const fs = require('fs');
const path = 'src/components/games/WhoKnowsBetter.jsx';

let content = fs.readFileSync(path, 'utf8');

const renderSplitStr = "// ─── Render: Setup Stage ──────────────────────────────────────────────────";
const parts = content.split(renderSplitStr);

if (parts.length < 2) {
  console.log("Could not find the Render split string!");
  process.exit(1);
}

const head = parts[0];

// We will construct the entire unified render output.
const unifiedRender = `// ─── Unified Render ───────────────────────────────────────────────────────
  const isRevealed = stage === 'revealed';
  const isCorrect = isRevealed && Boolean(revealedResult?.correct);
  const optionLabels = ['A', 'B', 'C', 'D'];

  return (
    <div className="flex min-h-dvh flex-col bg-[#7DF9FF] text-ink font-sans select-none relative overflow-x-hidden">
      {/* Background Grid Pattern Overlay */}
      <div className="absolute inset-0 z-0 opacity-40 pointer-events-none" style={{ backgroundImage: 'var(--grid-pattern)' }}></div>
      
      {/* Celebration confetti on correct guess or game end */}
      {(showConfetti && isCorrect) || (showConfetti && stage === 'ended') ? (
        <div className="fixed inset-0 z-50 pointer-events-none">
          <Confetti
            width={windowDim.width}
            height={windowDim.height}
            recycle={false}
            numberOfPieces={stage === 'ended' ? 160 : 65}
          />
        </div>
      ) : null}

      {/* ========================================= */}
      {/* 1. SETUP STAGE */}
      {/* ========================================= */}
      {stage === 'setup' && (
        <div className="flex-1 flex flex-col max-w-md mx-auto w-full p-4 z-10 overflow-y-auto pb-24">
          <div className="w-full space-y-6">
            
            <header className="flex items-center justify-between mb-2">
              <h1 className="text-3xl font-black text-ink uppercase tracking-tighter drop-shadow-sm">
                Who Knows Better
              </h1>
              <button onClick={onExit} className="bg-coral border-[3px] border-ink px-3 py-1 rounded-full text-ink font-black text-xs uppercase tracking-widest shadow-[2px_2px_0_var(--ink)] hover:bg-brand-pink hover:-translate-y-0.5 hover:-translate-x-0.5 hover:shadow-[4px_4px_0_var(--ink)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none transition-all cursor-pointer flex items-center gap-1 shrink-0">
                <X size={14} strokeWidth={3} /> Leave
              </button>
            </header>
            
            <p className="text-sm font-bold text-ink/80 leading-relaxed bg-white border-[3px] border-ink p-3 shadow-[4px_4px_0_var(--ink)] rounded-xl">
              Secretly answer about yourself while your partner predicts your choice. Reveal together to see how well you truly know each other!
            </p>

            {/* Category Selection */}
            <div className="bg-cream border-[4px] border-ink p-5 shadow-[8px_8px_0_var(--ink)] rounded-2xl space-y-4">
              <div className="border-b-[3px] border-ink/10 pb-2">
                <span className="text-lg font-black text-ink uppercase tracking-widest">
                  Categories
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {CATEGORIES.map((cat) => {
                  const isSelected = selectedCategories.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleToggleCategory(cat.id)}
                      className={\`flex items-center justify-between p-3 rounded-xl border-[3px] border-ink transition-all cursor-pointer \${
                        isSelected
                          ? 'bg-yellow text-ink shadow-[4px_4px_0_var(--ink)] translate-x-[-2px] translate-y-[-2px]'
                          : 'bg-white text-ink hover:bg-cream shadow-[2px_2px_0_var(--ink)]'
                      }\`}
                    >
                      <div className="flex items-center gap-3 text-left">
                        <span className="text-3xl">{cat.emoji}</span>
                        <div className="leading-tight">
                          <div className="text-sm font-black uppercase tracking-tight text-ink">
                            {cat.label}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Session Length Selection */}
            <div className="bg-cream border-[4px] border-ink p-5 shadow-[8px_8px_0_var(--ink)] rounded-2xl space-y-4">
              <span className="text-lg font-black text-ink uppercase tracking-widest block border-b-[3px] border-ink/10 pb-2">
                Session Length
              </span>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: '10 Qs', val: 10 },
                  { label: '20 Qs', val: 20 },
                  { label: '30 Qs', val: 30 },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => handleChangeRoundLimit(opt.val)}
                    className={\`py-3 px-1 rounded-xl border-[3px] border-ink text-center transition-all cursor-pointer \${
                      roundLimit === opt.val
                        ? 'bg-yellow text-ink font-black shadow-[4px_4px_0_var(--ink)] translate-x-[-2px] translate-y-[-2px]'
                        : 'bg-white text-ink font-bold hover:bg-cream shadow-[2px_2px_0_var(--ink)]'
                    }\`}
                  >
                    <div className="text-sm uppercase tracking-tight">{opt.label}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-3 pt-2 pb-6">
              <div className="flex justify-center mb-2 relative z-10">
                <span className="text-xs text-ink font-black uppercase tracking-widest bg-white border-[3px] border-ink px-4 py-2 rounded-xl shadow-[4px_4px_0_var(--ink)] flex items-center gap-2">
                  <span className="inline-block w-3 h-3 rounded-full bg-brand-pink border-2 border-ink animate-pulse" />
                  Synced with {opponentName}
                </span>
              </div>
              <button
                onClick={handleStartSession}
                disabled={selectedCategories.length === 0}
                className="w-full py-5 rounded-2xl bg-brand-pink border-[4px] border-ink text-white font-black text-xl transition-all shadow-[8px_8px_0_var(--ink)] hover:-translate-y-1 hover:-translate-x-1 hover:shadow-[12px_12px_0_var(--ink)] active:translate-y-1 active:translate-x-1 active:shadow-none uppercase tracking-widest cursor-pointer disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-3"
              >
                <Target size={24} strokeWidth={3} />
                <span>START PREDICTING</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================= */}
      {/* 2. IN-GAME STAGE (Playing / Revealed)     */}
      {/* ========================================= */}
      {(stage === 'playing' || stage === 'revealed') && (
        <div className="flex-1 flex flex-col z-10">
          {/* Top Navigation Bar */}
          <header className="border-b-[4px] border-ink bg-cream px-4 py-3 sticky top-0 z-20 shadow-sm">
            <div className="max-w-md mx-auto flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-sm font-black text-ink uppercase tracking-widest bg-white border-2 border-ink px-2 py-0.5 rounded shadow-[2px_2px_0_var(--ink)]">
                  {roundLimit === 'endless'
                    ? \`Q\${roundIndex + 1}\`
                    : \`Q\${roundIndex + 1}/\${roundLimit}\`}
                </span>
                
                {/* Running Score Pill */}
                <div className="flex items-center gap-1.5 px-3 py-1 rounded bg-brand-pink border-2 border-ink text-xs text-white font-black uppercase tracking-widest shadow-[2px_2px_0_var(--ink)]">
                  <Target size={14} strokeWidth={3} />
                  <span>
                    {(scores.p1GuessesCorrect || 0) + (scores.p2GuessesCorrect || 0)}/
                    {scores.totalAnswered || 0} Correct
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={onExit}
                  className="text-xs bg-coral border-2 border-ink font-black text-ink hover:bg-brand-pink transition-colors px-3 py-1 rounded shadow-[2px_2px_0_var(--ink)] uppercase cursor-pointer"
                >
                  Leave
                </button>
              </div>
            </div>
          </header>

          {/* Main Playing Area */}
          <main className="flex-1 flex flex-col justify-between max-w-md w-full mx-auto p-4 sm:p-5 pb-24">
            {/* Top Role Banner & Question Card */}
            <div className="pt-2 text-center space-y-4">
              {/* Active Role Indicator */}
              <div className="flex flex-col items-center justify-center gap-2">
                {isMyTurnToAnswer ? (
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-yellow border-[3px] border-ink text-sm font-black text-ink shadow-[4px_4px_0_var(--ink)] uppercase tracking-wider">
                    <UserCheck size={18} strokeWidth={3} />
                    <span>Your Turn to Answer</span>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border-[3px] border-ink text-sm font-black text-ink shadow-[4px_4px_0_var(--ink)] uppercase tracking-wider">
                    <Target size={18} strokeWidth={3} />
                    <span>Guess {opponentName}'s Choice</span>
                  </div>
                )}
              </div>

              {/* Question Text */}
              <div className="bg-cream border-[4px] border-ink p-5 rounded-2xl shadow-[8px_8px_0_var(--ink)] relative">
                <div className="absolute -top-3 left-4 bg-white border-2 border-ink px-2 py-0.5 text-xs font-black rounded-lg shadow-[2px_2px_0_var(--ink)] flex items-center gap-1">
                  <span>{currentCatInfo.emoji}</span>
                  <span className="uppercase">{currentCatInfo.label}</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-ink tracking-tight leading-snug mt-2">
                  {currentQuestion?.question}
                </h2>
                <p className="text-xs sm:text-sm font-bold text-ink/70 mt-2 bg-yellow/20 inline-block px-2 py-1 rounded">
                  {isMyTurnToAnswer
                    ? \`Pick what is truly you. \${opponentName} is guessing!\`
                    : \`Predict what \${opponentName} will choose!\`}
                </p>
              </div>
            </div>

            {/* Options List */}
            <div className="my-auto py-6 space-y-3 w-full">
              {currentQuestion?.options.map((optText, idx) => {
                const label = optionLabels[idx] || \`\${idx + 1}\`;
                const isSelectedByMe = myPick === idx;
                const isAnswerPick = isRevealed && revealedResult?.answer === idx;
                const isGuesserPick = isRevealed && revealedResult?.guess === idx;

                // Determine styling
                let cardClasses = 'bg-white border-[4px] border-ink text-ink shadow-[4px_4px_0_var(--ink)] hover:bg-cream hover:-translate-y-1 hover:-translate-x-1 hover:shadow-[8px_8px_0_var(--ink)] active:translate-y-1 active:translate-x-1 active:shadow-none';

                if (!isRevealed) {
                  if (isSelectedByMe) {
                    cardClasses = 'bg-yellow border-[4px] border-ink text-ink shadow-[2px_2px_0_var(--ink)] translate-x-[-2px] translate-y-[-2px]';
                  }
                } else {
                  // Revealed styling
                  if (isAnswerPick && isGuesserPick) {
                    // Correct guess match!
                    cardClasses = 'bg-coral border-[4px] border-ink text-ink shadow-[6px_6px_0_var(--ink)] scale-105 z-10 relative';
                  } else if (isAnswerPick) {
                    // Answerer's true pick
                    cardClasses = 'bg-brand-pink border-[4px] border-ink text-white shadow-[4px_4px_0_var(--ink)]';
                  } else if (isGuesserPick) {
                    // Guesser's missed guess
                    cardClasses = 'bg-white border-[4px] border-ink border-dashed text-ink/50 shadow-none opacity-80';
                  } else {
                    // Not picked
                    cardClasses = 'bg-white/50 border-[3px] border-ink text-ink/40 shadow-none opacity-50';
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={myPick !== null || isRevealed}
                    onClick={() => handlePickOption(idx)}
                    className={\`w-full text-left p-4 sm:p-5 rounded-2xl transition-all cursor-pointer flex flex-col gap-2 \${cardClasses}\`}
                  >
                    <div className="flex items-start justify-between gap-3 w-full">
                      <div className="flex items-start gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-white text-ink text-sm font-black shadow-[2px_2px_0_var(--ink)]">
                          {label}
                        </span>
                        <span className="text-sm sm:text-base font-black leading-snug pt-1 uppercase tracking-tight">
                          {optText}
                        </span>
                      </div>

                      {/* Status Indicator Icon */}
                      <div className="shrink-0 pt-1">
                        {!isRevealed && isSelectedByMe && (
                          <div className="flex items-center gap-1.5 text-xs font-black bg-white px-2 py-1 border-2 border-ink rounded shadow-[2px_2px_0_var(--ink)]">
                            <Lock size={14} strokeWidth={3} />
                            <span className="hidden sm:inline uppercase">Locked</span>
                          </div>
                        )}
                        {isRevealed && isAnswerPick && isGuesserPick && (
                          <div className="flex items-center gap-1 text-xs font-black bg-white px-2 py-1 border-2 border-ink rounded shadow-[2px_2px_0_var(--ink)]">
                            <CheckCircle2 size={16} strokeWidth={3} className="text-green-600" />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Badges on Reveal */}
                    {isRevealed && (isAnswerPick || isGuesserPick) && (
                      <div className="flex flex-wrap items-center gap-2 pt-2 pl-11">
                        {isAnswerPick && isGuesserPick && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded border-2 border-ink text-[11px] font-black uppercase bg-white text-ink shadow-[2px_2px_0_var(--ink)]">
                            🎯 Match!
                          </span>
                        )}
                        {isAnswerPick && !isGuesserPick && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded border-2 border-ink text-[11px] font-black uppercase bg-white text-ink shadow-[2px_2px_0_var(--ink)]">
                            ✍️ {answererName}'s Pick
                          </span>
                        )}
                        {isGuesserPick && !isAnswerPick && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded border-2 border-ink text-[11px] font-black uppercase bg-white text-ink shadow-[2px_2px_0_var(--ink)]">
                            🔮 {guesserName}'s Guess
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Bottom Feedback & Navigation Section */}
            <div className="space-y-4">
              {/* Waiting / Locked Status Banner */}
              {!isRevealed && (
                <div className="rounded-xl border-[4px] border-ink bg-white p-4 text-center shadow-[4px_4px_0_var(--ink)]">
                  {myPick === null ? (
                    <div className="flex items-center justify-center gap-2 text-sm font-black text-ink uppercase tracking-wide">
                      <span className="inline-block w-3 h-3 rounded-full bg-brand-pink border-2 border-ink animate-pulse" />
                      <span>
                        {isMyTurnToAnswer
                          ? 'Choose your secret answer...'
                          : \`Predict \${opponentName}'s answer...\`}
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-2 text-sm font-black uppercase tracking-wide">
                      {partnerLocked ? (
                        <span className="text-ink flex items-center gap-2">
                          <Lock size={16} strokeWidth={3} />
                          <span>{opponentName} locked in! Revealing...</span>
                        </span>
                      ) : (
                        <span className="text-ink/60 flex items-center gap-2">
                          <Lock size={16} strokeWidth={3} className="text-brand-pink" />
                          <span>You are locked! Waiting for {opponentName}...</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Reveal Outcome Banner & Next Action */}
              {isRevealed && (
                <div className="space-y-4 animate-in slide-in-from-bottom-4">
                  <div
                    className={\`p-4 rounded-xl border-[4px] border-ink text-center shadow-[4px_4px_0_var(--ink)] \${
                      isCorrect
                        ? 'bg-yellow text-ink'
                        : 'bg-white text-ink'
                    }\`}
                  >
                    <div className="text-sm font-black uppercase tracking-wider flex flex-col sm:flex-row items-center justify-center gap-2">
                      {isCorrect ? (
                        <>
                          <span className="text-xl">🎯</span>
                          <span>
                            {isMyTurnToGuess
                              ? \`Nailed it! You know \${opponentName}!\`
                              : \`\${opponentName} predicted you perfectly!\`}
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="text-xl">💔</span>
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
                  <button
                    type="button"
                    disabled={isAdvancing}
                    onClick={handleNextQuestion}
                    className="w-full py-4 px-4 rounded-2xl bg-brand-pink border-[4px] border-ink text-white font-black text-lg transition-all uppercase tracking-widest flex items-center justify-center gap-3 cursor-pointer shadow-[6px_6px_0_var(--ink)] hover:-translate-y-1 hover:-translate-x-1 hover:shadow-[8px_8px_0_var(--ink)] active:translate-y-1 active:translate-x-1 active:shadow-none"
                  >
                    <span>{isLastQuestion ? 'View Final Results' : 'Next Question'}</span>
                    <ArrowRight size={20} strokeWidth={3} />
                  </button>
                </div>
              )}
            </div>
          </main>
        </div>
      )}

      {/* ========================================= */}
      {/* 3. END GAME STAGE                         */}
      {/* ========================================= */}
      {stage === 'ended' && (
        <div className="flex-1 flex flex-col justify-center max-w-md mx-auto w-full p-4 z-10 pb-24">
          <div className="bg-cream border-[4px] border-ink rounded-3xl p-6 shadow-[12px_12px_0_var(--ink)] text-center space-y-6">
            
            <div className="space-y-2">
              <h2 className="text-3xl font-black uppercase text-ink tracking-tighter">
                Game Over!
              </h2>
              <p className="text-sm font-bold text-ink/70">
                Let's see how well you know each other.
              </p>
            </div>

            {/* Combined Match Score */}
            <div className="bg-white border-[4px] border-ink rounded-2xl p-5 shadow-[4px_4px_0_var(--ink)]">
              <div className="text-sm font-black uppercase text-ink tracking-widest mb-1">
                Total Match Score
              </div>
              <div className="text-6xl font-black text-brand-pink drop-shadow-md mb-3">
                {combinedPercentage}%
              </div>
              
              <div className="w-full bg-cream border-[3px] border-ink h-6 rounded-full overflow-hidden shadow-inner relative">
                <div
                  className="bg-brand-pink h-full border-r-[3px] border-ink transition-all duration-1000 ease-out"
                  style={{ width: \`\${combinedPercentage}%\` }}
                />
              </div>
            </div>

            {/* Individual Stats */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-yellow border-[3px] border-ink rounded-xl p-4 shadow-[4px_4px_0_var(--ink)]">
                <div className="text-[10px] font-black uppercase tracking-widest text-ink mb-1 truncate">
                  You Guessed
                </div>
                <div className="text-2xl font-black text-ink mb-1">
                  {myCorrect}/{myGuessesCount}
                </div>
                <div className="text-xs font-bold text-ink/80">{myAccuracy}% Acc</div>
              </div>

              <div className="bg-coral border-[3px] border-ink rounded-xl p-4 shadow-[4px_4px_0_var(--ink)]">
                <div className="text-[10px] font-black uppercase tracking-widest text-ink mb-1 truncate">
                  {opponentName} Guessed
                </div>
                <div className="text-2xl font-black text-ink mb-1">
                  {oppCorrect}/{oppGuessesCount}
                </div>
                <div className="text-xs font-bold text-ink/80">{oppAccuracy}% Acc</div>
              </div>
            </div>

            <div className="flex flex-col gap-3 pt-4">
              <button
                onClick={handleStartSession}
                className="w-full py-4 rounded-xl bg-brand-pink border-[4px] border-ink text-white font-black text-lg transition-all shadow-[6px_6px_0_var(--ink)] hover:-translate-y-1 hover:-translate-x-1 hover:shadow-[8px_8px_0_var(--ink)] active:translate-y-1 active:translate-x-1 active:shadow-none uppercase tracking-widest cursor-pointer flex items-center justify-center gap-2"
              >
                <RotateCcw size={20} strokeWidth={3} />
                <span>Play Again</span>
              </button>
              <button
                onClick={handleReturnToSetup}
                className="w-full py-4 rounded-xl bg-white border-[4px] border-ink text-ink font-black text-sm transition-all shadow-[4px_4px_0_var(--ink)] hover:-translate-y-1 hover:-translate-x-1 hover:shadow-[6px_6px_0_var(--ink)] active:translate-y-1 active:translate-x-1 active:shadow-none uppercase tracking-widest cursor-pointer"
              >
                Change Categories
              </button>
              <button
                onClick={onExit}
                className="pt-2 text-xs font-bold text-ink/60 hover:text-ink transition-colors uppercase tracking-widest"
              >
                ← Back to Lobby
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
`;

content = head + unifiedRender;
fs.writeFileSync(path, content);
console.log("Successfully refactored entire WhoKnowsBetter.jsx render logic into a unified component.");
