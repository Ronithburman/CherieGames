const fs = require('fs');
const path = 'src/components/games/WhoKnowsBetter.jsx';
let content = fs.readFileSync(path, 'utf8');

// We are replacing the entire setup stage block.
const setupStageRegex = /if \(stage === 'setup'\) \{[\s\S]*?return \([\s\S]*?<div className="flex min-h-dvh flex-col bg-dark-base text-white font-mono select-none px-4 py-6">[\s\S]*?<\/div>\s*<\/div>\s*\);\s*\}/;

const newSetupStage = `if (stage === 'setup') {
    return (
      <div className="flex-1 flex flex-col max-w-md mx-auto w-full p-4 z-10 overflow-y-auto pb-24">
        <div className="w-full space-y-6">
          
          <header className="flex items-center justify-between mb-2">
            <h1 className="text-3xl font-black text-ink uppercase tracking-tighter drop-shadow-sm flex items-center gap-2">
              Who Knows Better
            </h1>
            <button onClick={onExit} className="bg-coral border-[3px] border-ink px-3 py-1 rounded-full text-ink font-black text-xs uppercase tracking-widest shadow-[2px_2px_0_var(--ink)] hover:bg-brand-pink hover:-translate-y-0.5 hover:-translate-x-0.5 hover:shadow-[4px_4px_0_var(--ink)] active:translate-y-0.5 active:translate-x-0.5 active:shadow-none transition-all cursor-pointer flex items-center gap-1">
              <X size={14} strokeWidth={3} /> Leave
            </button>
          </header>
          <p className="text-sm font-bold text-ink/70 leading-relaxed mb-6">
            Secretly answer about yourself while your partner predicts your choice. Reveal together to see how well you truly know each other!
          </p>

          {/* Category Selection */}
          <div className="bg-cream border-[4px] border-ink p-5 shadow-[8px_8px_0_var(--ink)] rounded-2xl space-y-4">
            <div className="border-b-[3px] border-ink/10 pb-3">
              <span className="text-lg font-black text-ink uppercase tracking-widest">
                Categories
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                        : 'bg-white text-ink hover:bg-yellow shadow-[2px_2px_0_var(--ink)]'
                    }\`}
                  >
                    <div className="flex items-center gap-2 text-left">
                      <span className="text-2xl">{cat.emoji}</span>
                      <div className="leading-tight">
                        <div className="text-xs font-black uppercase tracking-tight text-ink">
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
            <span className="text-lg font-black text-ink uppercase tracking-widest block border-b-[3px] border-ink/10 pb-3">
              Session Length
            </span>
            <div className="grid grid-cols-3 gap-2">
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
                  <div className="text-xs uppercase tracking-tight">{opt.label}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-3 pt-2">
            <div className="flex justify-center mb-4 relative z-10">
              <span className="text-[10px] text-white font-black uppercase tracking-widest bg-ink border-2 border-ink px-3 py-1 rounded shadow-[2px_2px_0_var(--brand-pink)] flex items-center gap-1.5">
                <span className="inline-block w-2 h-2 rounded-full bg-brand-pink animate-pulse" />
                Synced with {opponentName}
              </span>
            </div>
            <button
              onClick={handleStartSession}
              disabled={selectedCategories.length === 0}
              className="w-full py-4 rounded-xl bg-brand-pink border-[4px] border-ink text-white font-black text-lg transition-all shadow-[6px_6px_0_var(--ink)] hover:-translate-y-1 hover:-translate-x-1 hover:shadow-[8px_8px_0_var(--ink)] hover:bg-coral active:translate-y-1 active:translate-x-1 active:shadow-none uppercase tracking-widest cursor-pointer disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2"
            >
              <Target size={20} fill="currentColor" />
              <span>START PREDICTING</span>
            </button>
          </div>
        </div>
      </div>
    );
  }`;

if (setupStageRegex.test(content)) {
  content = content.replace(setupStageRegex, newSetupStage);
  fs.writeFileSync(path, content);
  console.log("Successfully replaced Setup Stage with Neo-Brutalist design.");
} else {
  console.log("Error: Could not find setup stage block.");
}
