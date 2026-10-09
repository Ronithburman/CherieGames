const fs = require('fs');

const file = 'src/components/RoomLobby.jsx';
const content = fs.readFileSync(file, 'utf8');

const newScoreboardBlock = `{activeTab === 'rounds' && (
            <div className="w-full flex flex-col space-y-8">
              {matchHistory.length === 0 ? (
                <div className="w-full rounded-[20px] bg-cream border-[4px] border-ink p-10 text-center flex flex-col items-center shadow-[8px_8px_0_var(--cream)] transform -rotate-1">
                  <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center mb-3">
                    <Trophy size={26} className="text-[#A0A4A8]" />
                  </div>
                  <h3 className="font-rubik font-black uppercase text-[20px] text-ink mb-1">No rounds played yet</h3>
                  <p className="font-space font-semibold text-[14px] text-ink/70 max-w-[280px]">
                    Pick any game above and start playing. Your scores and history will show up right here!
                  </p>
                </div>
              ) : (
                <>
                  {/* Scoreboard Summary */}
                  <div className="w-full flex flex-col">
                    <h3 className="font-rubik font-black uppercase text-[20px] text-white drop-shadow-[2px_2px_0_var(--blue)] mb-4">
                      Scores by Game
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {scoreboard.filter((g) => g.totalMatches > 0).map((game) => (
                        <div
                          key={game.gameType}
                          className="rounded-[16px] bg-white border-[3px] border-ink p-0 overflow-hidden shadow-[4px_4px_0_var(--cream)] hover:-translate-y-[2px] hover:-translate-x-[2px] hover:shadow-[6px_6px_0_var(--cream)] transition-all flex flex-col"
                        >
                          {/* Header (Game Name) */}
                          <div className="bg-yellow border-b-[3px] border-ink px-4 py-2 flex justify-between items-center">
                            <span className="font-rubik font-black uppercase text-[15px] text-ink leading-tight">{getGameName(game.gameType)}</span>
                            <span className="font-space font-bold text-[10px] bg-white border-[2px] border-ink rounded-full px-2 py-0.5 whitespace-nowrap text-ink">
                              {game.totalMatches} MATCH{game.totalMatches !== 1 ? 'ES' : ''}
                            </span>
                          </div>
  
                          {/* Body (Scores) */}
                          <div className="p-4 flex justify-between items-center bg-cream flex-1">
                            {game.gameType === 'sliding_coop' || game.gameType === 'this_or_that' ? (
                               <div className="w-full flex items-center justify-center gap-2 text-[14px] font-space font-black uppercase tracking-wider text-ink bg-pink border-[2px] border-ink rounded-[8px] px-3 py-2 shadow-[2px_2px_0_var(--ink)]">
                                 <Sparkles size={16} />
                                 <span>{game.coopWins || 0} COMPLETED TOGETHER</span>
                               </div>
                            ) : (
                              <div className="flex items-center gap-3 w-full justify-center">
                                {/* P1 Score */}
                                <div className="flex flex-col items-center">
                                  <span className="font-space font-bold text-[12px] uppercase text-ink mb-1.5">{p1Name}</span>
                                  <div className="bg-white border-[2.5px] border-ink rounded-[8px] px-4 py-1.5 shadow-[3px_3px_0_var(--ink)] flex items-center justify-center min-w-[50px]">
                                    <span className="font-rubik font-black text-3xl text-coral leading-none">{game.p1Wins}</span>
                                  </div>
                                </div>
                                
                                <span className="font-rubik font-black text-ink/40 text-[16px] px-1 mt-6">VS</span>
                                
                                {/* P2 Score */}
                                <div className="flex flex-col items-center">
                                  <span className="font-space font-bold text-[12px] uppercase text-ink mb-1.5">{p2Name}</span>
                                  <div className="bg-white border-[2.5px] border-ink rounded-[8px] px-4 py-1.5 shadow-[3px_3px_0_var(--ink)] flex items-center justify-center min-w-[50px]">
                                    <span className="font-rubik font-black text-3xl text-brand-blue leading-none">{game.p2Wins}</span>
                                  </div>
                                </div>
                                
                                {game.draws > 0 && (
                                  <div className="flex flex-col items-center ml-2 border-l-2 border-ink/10 pl-3">
                                    <span className="font-space font-bold text-[10px] uppercase text-ink/60 mb-1.5">DRAWS</span>
                                    <div className="bg-white border-[2px] border-ink/40 rounded-[6px] px-2 py-1 flex items-center justify-center min-w-[32px]">
                                      <span className="font-rubik font-black text-lg text-ink/60 leading-none">{game.draws}</span>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
  
                  {/* Match History List */}
                  <div className="w-full flex flex-col mt-4">
                    <h3 className="font-rubik font-black uppercase text-[20px] text-white drop-shadow-[2px_2px_0_var(--coral)] mb-4">
                      Recent Rounds
                    </h3>
                    <div className="w-full bg-cream border-[3px] border-ink rounded-[16px] shadow-[4px_4px_0_var(--cream)] overflow-hidden flex flex-col max-h-[400px] overflow-y-auto custom-scrollbar">
                      {matchHistory.slice().reverse().map((match, idx) => {
                         let winnerText = '';
                         let avatarColor = 'bg-ink/10';
                         let avatarInitial = '?';
                         
                         if (match.winner === 'draw') {
                           winnerText = 'Match ended in a draw';
                           avatarColor = 'bg-white';
                           avatarInitial = '-';
                         } else if (match.winner === 'coop') {
                           winnerText = 'Completed together';
                           avatarColor = 'bg-pink';
                           avatarInitial = '★';
                         } else if (match.winner === 'p1') {
                           winnerText = \`\${p1Name} won\`;
                           avatarColor = 'bg-coral';
                           avatarInitial = p1Name.charAt(0).toUpperCase();
                         } else {
                           winnerText = \`\${p2Name} won\`;
                           avatarColor = 'bg-brand-blue';
                           avatarInitial = p2Name.charAt(0).toUpperCase();
                         }
                         
                         return (
                          <div
                            key={idx}
                            className="flex items-center justify-between py-4 px-4 border-b-[2px] border-ink/20 last:border-b-0 hover:bg-white transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              {/* Winner Avatar/Badge */}
                              <div className={\`shrink-0 w-9 h-9 rounded-full border-[2.5px] border-ink flex items-center justify-center font-rubik font-black text-[15px] text-ink \${avatarColor}\`}>
                                 {avatarInitial}
                              </div>
                              
                              {/* Game & Details */}
                              <div className="flex flex-col">
                                 <span className="font-rubik font-black uppercase text-[15px] text-ink leading-tight">{getGameName(match.gameType)}</span>
                                 <span className="font-space font-bold text-[12px] text-ink/70 capitalize">{winnerText}</span>
                              </div>
                            </div>
  
                            {/* Timestamp */}
                            <span className="shrink-0 font-space font-bold text-[11px] text-ink/50 ml-2">
                              {formatTimestamp(match.timestamp)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}`;

const startIndex = content.indexOf("{activeTab === 'rounds' && (");
// The div before Mode Selection Modals
const endIndexRegex = /(<\/div>\s*\{\/\*.*?Mode Selection Modals)/;
const match = content.match(endIndexRegex);

if (startIndex === -1 || !match) {
  console.log("Could not find start or end index.");
} else {
  const endIndex = match.index;
  const before = content.substring(0, startIndex);
  const after = content.substring(endIndex);
  
  const newContent = before + newScoreboardBlock + "\n\n      " + after;
  fs.writeFileSync(file, newContent);
  console.log('done');
}
