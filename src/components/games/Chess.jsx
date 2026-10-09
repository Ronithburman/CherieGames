import React, { useState, useEffect, useRef } from 'react';
import LeaveButton from '../ui/LeaveButton';
import Confetti from 'react-confetti';
import { Chess } from 'chess.js';
import { audioSynth } from '../../utils/audio';
import { useRematch } from '../../hooks/useRematch';
import GameOverlay from '../ui/GameOverlay';
import './Chess.css';

export default function ChessComponent({ roomCode, mySlot, myName = 'You', opponentName, socket, onExit }) {
  const containerRef = useRef(null);
  const boardRef = useRef(null);
  const gameRef = useRef(new Chess());
  const currentTurnRef = useRef('p1');
  const opponentNameRef = useRef(opponentName);
  
  const [currentTurn, setCurrentTurn] = useState('p1');
  const [winner, setWinner] = useState(null);
  const [isDraw, setIsDraw] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  const resetGameRef = useRef(null);

  const { rematchState, requestRematch, acceptRematch } = useRematch(socket, roomCode, () => {
    setWinner(null);
    setIsDraw(false);
    if (resetGameRef.current) resetGameRef.current();
  });

  useEffect(() => {
    opponentNameRef.current = opponentName;
  }, [opponentName]);
  
  const [windowDim, setWindowDim] = useState({ 
    width: typeof window !== 'undefined' ? window.innerWidth : 800, 
    height: typeof window !== 'undefined' ? window.innerHeight : 600 
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleResize = () => setWindowDim({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // --- VANILLA JS PORT ---
  useEffect(() => {
    if (!boardRef.current) return;
    const boardEl = boardRef.current;
    
    let selected = null;
    let legalMoves = [];
    let lastMove = null;
    let pendingPromotion = null;
    let takebackPending = false;

    const isWhite = mySlot === 'p1';
    
    // Custom flat-icon chess set (Ultra-Chunky Gummy Silhouettes)
    const PIECE_SHAPES = {
      p: '<path d="M 14 38 C 14 30, 18 24, 20 21 A 7 7 0 1 1 25 21 C 27 24, 31 30, 31 38 Z" />',
      r: '<path d="M 12 38 L 14 16 L 20 16 L 20 22 L 25 22 L 25 16 L 31 16 L 33 38 Z" />',
      n: '<path d="M 14 38 L 15 28 L 10 21 L 10 16 L 17 12 L 19 9 L 24 13 C 29 16, 32 25, 31 38 Z" />',
      b: '<path d="M 14 38 C 14 28, 16 23, 19 21 C 16 16, 19 9, 22.5 6 C 26 9, 29 16, 26 21 C 29 23, 31 28, 31 38 Z" />',
      q: '<path d="M 12 38 L 14 22 L 9 10 L 16.5 16 L 22.5 5 L 28.5 16 L 36 10 L 31 22 L 33 38 Z" />',
      k: '<path d="M 11 38 L 14 24 C 14 18, 18 16, 21 16 L 21 12 L 17 12 L 17 9 L 21 9 L 21 5 L 24 5 L 24 9 L 28 9 L 28 12 L 24 12 L 24 16 C 27 16, 31 18, 31 24 L 34 38 Z" />'
    };
    function pieceSVG(type, color){
      const isPieceWhite = color === 'w';
      const fill = isPieceWhite ? '#FDFBF7' : '#444444';
      const stroke = '#222222';
      const strokeWidth = '2.5';
      const shape = PIECE_SHAPES[type];
      return '<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg">' +
        '<g fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + strokeWidth + '" stroke-linejoin="round" stroke-linecap="round">' +
          shape +
        '</g>' +
      '</svg>';
    }

    const files = ['a','b','c','d','e','f','g','h'];
    function squareName(fileIdx, rankIdx){
      return files[fileIdx] + (8 - rankIdx);
    }

    const isTouchDevice = typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0);

    function emitThinking(sq){
      socket.emit('partner_thinking', { code: roomCode, item: sq });
    }

    function buildBoardDom(){
      boardEl.innerHTML = '';
      for (let domR = 0; domR < 8; domR++){
        for (let domF = 0; domF < 8; domF++){
          const r = isWhite ? domR : 7 - domR;
          const f = isWhite ? domF : 7 - domF;
          const sq = squareName(f, r);
          
          const div = document.createElement('div');
          const isLight = (r + f) % 2 === 0;
          div.className = 'chess-square ' + (isLight ? 'light' : 'dark');
          div.dataset.square = sq;
          div.addEventListener('click', onSquareClick);
          div.addEventListener('pointerenter', () => {
            if (!isTouchDevice) emitThinking(sq);
          });
          div.addEventListener('pointerleave', () => {
            if (!isTouchDevice) emitThinking(null);
          });

          if (domF === 0){
            const rankCoord = document.createElement('span');
            rankCoord.className = 'chess-coord rank';
            rankCoord.textContent = 8 - r;
            div.appendChild(rankCoord);
          }
          if (domR === 7){
            const fileCoord = document.createElement('span');
            fileCoord.className = 'chess-coord file';
            fileCoord.textContent = files[f];
            div.appendChild(fileCoord);
          }
          boardEl.appendChild(div);
        }
      }
    }

    function render(){
      const game = gameRef.current;
      const boardState = game.board(); 
      const squares = boardEl.querySelectorAll('.chess-square');

      squares.forEach(function(div){
        const coords = div.querySelectorAll('.chess-coord');
        div.innerHTML = '';
        coords.forEach(function(c){ div.appendChild(c); });
        div.classList.remove('selected','last-move','in-check');
      });

      for (let domR = 0; domR < 8; domR++){
        for (let domF = 0; domF < 8; domF++){
          const r = isWhite ? domR : 7 - domR;
          const f = isWhite ? domF : 7 - domF;
          const sq = squareName(f, r);
          const div = boardEl.querySelector('.chess-square[data-square="' + sq + '"]');
          const piece = boardState[r][f];
          if (piece && div){
            const span = document.createElement('span');
            span.className = 'chess-piece';
            span.innerHTML = pieceSVG(piece.type, piece.color);
            div.appendChild(span);
          }
        }
      }

      if (selected){
        const selDiv = boardEl.querySelector('.chess-square[data-square="' + selected + '"]');
        if (selDiv) selDiv.classList.add('selected');
      }

      if (lastMove){
        ['from','to'].forEach(function(k){
          const d = boardEl.querySelector('.chess-square[data-square="' + lastMove[k] + '"]');
          if (d) d.classList.add('last-move');
        });
      }

      legalMoves.forEach(function(m){
        const d = boardEl.querySelector('.chess-square[data-square="' + m.to + '"]');
        if (!d) return;
        const dot = document.createElement('div');
        dot.className = 'chess-dot' + (m.flags.indexOf('c') !== -1 || m.flags.indexOf('e') !== -1 ? ' capture' : '');
        d.appendChild(dot);
      });

      if (game.isCheck()){
        const turnColor = game.turn();
        const kingSquare = findKing(turnColor);
        if (kingSquare){
          const kd = boardEl.querySelector('.chess-square[data-square="' + kingSquare + '"]');
          if (kd) kd.classList.add('in-check');
        }
      }

      updateSidePanel();
    }

    function findKing(color){
      const boardState = gameRef.current.board();
      for (let r = 0; r < 8; r++){
        for (let f = 0; f < 8; f++){
          const p = boardState[r][f];
          if (p && p.type === 'k' && p.color === color){
            return squareName(f, r);
          }
        }
      }
      return null;
    }

    function updateTurnState(newTurn) {
      currentTurnRef.current = newTurn;
      setCurrentTurn(newTurn);
    }

    function onSquareClick(e){
      if (currentTurnRef.current !== mySlot) return;
      
      if (pendingPromotion) return;
      const sq = e.currentTarget.dataset.square;
      const game = gameRef.current;
      const piece = game.get(sq);

      if (selected){
        const target = legalMoves.filter(function(m){ return m.to === sq; })[0];
        if (target){
          if (target.flags.indexOf('p') !== -1){
            pendingPromotion = { from: selected, to: sq };
            selected = null; legalMoves = [];
            if (isTouchDevice) emitThinking(null);
            showPromotionModal();
            return;
          }
          makeMove(selected, sq);
          return;
        }
      }

      if (piece && piece.color === game.turn()){
        selected = sq;
        if (isTouchDevice) emitThinking(sq);
        legalMoves = game.moves({ square: sq, verbose: true });
      } else {
        selected = null;
        if (isTouchDevice) emitThinking(null);
        legalMoves = [];
      }
      render();
    }

    function makeMove(from, to, promotion){
      const game = gameRef.current;
      const move = game.move({ from: from, to: to, promotion: promotion || 'q' });
      if (!move) { 
        selected = null; 
        legalMoves = []; 
        if (isTouchDevice) emitThinking(null);
        render(); 
        return; 
      }

      audioSynth.playPlaceSound();
      lastMove = { from: from, to: to };
      selected = null;
      legalMoves = [];
      if (isTouchDevice) emitThinking(null);
      
      const overlay = containerRef.current.querySelector('#takebackOverlay');
      if (overlay && overlay.classList.contains('show')) {
        overlay.classList.remove('show');
      }
      
      const newFen = game.fen();
      const nextTurn = currentTurnRef.current === 'p1' ? 'p2' : 'p1';
      updateTurnState(nextTurn);
      
      socket.emit('game_move', {
        code: roomCode,
        move: { sourceSquare: from, targetSquare: to, promotion: promotion || 'q', player: mySlot },
        newGameState: { fen: newFen, currentTurn: nextTurn },
      });

      render();
      checkGameEnd();
    }

    function showPromotionModal(){
      const overlay = containerRef.current.querySelector('#promoOverlay');
      const opts = containerRef.current.querySelector('#promoOptions');
      opts.innerHTML = '';
      const color = gameRef.current.turn();
      ['q','r','b','n'].forEach(function(type){
        const btn = document.createElement('button');
        btn.innerHTML = pieceSVG(type, color);
        btn.addEventListener('click', function(){
          overlay.classList.remove('show');
          const p = pendingPromotion;
          pendingPromotion = null;
          makeMove(p.from, p.to, type);
        });
        opts.appendChild(btn);
      });
      overlay.classList.add('show');
    }

    function checkGameEnd(){
      const game = gameRef.current;
      let isOver = false;
      let winnerSlot = null;
      let draw = false;
      
      if (game.isCheckmate()){
        winnerSlot = game.turn() === 'w' ? (mySlot === 'p1' ? 'p2' : 'p1') : (mySlot === 'p1' ? 'p1' : 'p2');
        isOver = true;
      } else if (game.isStalemate() || game.isInsufficientMaterial() || game.isThreefoldRepetition() || game.isDraw()){
        isOver = true;
        draw = true;
      }

      if (isOver) {
        setWinner(winnerSlot);
        setIsDraw(draw);
        socket.emit('end_game', { 
          code: roomCode, 
          winner: winnerSlot, 
          draw: draw 
        });
      }
    }

    function updateSidePanel(){
      const game = gameRef.current;
      const statusEl = containerRef.current.querySelector('#statusLine');
      
      if (statusEl) {
        if (game.isCheckmate()){
          statusEl.textContent = 'CHECKMATE';
          statusEl.style.color = 'var(--check)';
        } else if (game.isCheck()){
          statusEl.textContent = 'CHECK';
          statusEl.style.color = 'var(--check)';
        } else if (game.isStalemate() || game.isDraw()){
          statusEl.textContent = 'DRAW';
          statusEl.style.color = 'var(--ink)';
        } else {
          statusEl.textContent = '';
        }
      }

      const undoBtn = containerRef.current.querySelector('#undoBtn');
      if (undoBtn) {
        if (takebackPending) {
          undoBtn.disabled = true;
          undoBtn.textContent = 'WAITING...';
        } else {
          undoBtn.textContent = 'TAKEBACK';
          const hist = game.history({ verbose: true });
          const myColor = mySlot === 'p1' ? 'w' : 'b';
          
          if (game.isGameOver()) {
            undoBtn.style.display = 'none';
          } else {
            undoBtn.style.display = '';
            if (hist.length > 0 && hist[hist.length - 1].color === myColor) {
              undoBtn.disabled = false;
            } else {
              undoBtn.disabled = true;
            }
          }
        }
      }
    }

    resetGameRef.current = () => {
      gameRef.current.reset();
      selected = null;
      legalMoves = [];
      lastMove = null;
      pendingPromotion = null;
      takebackPending = false;
      updateTurnState('p1');
      containerRef.current.querySelector('#promoOverlay').classList.remove('show');
      
      socket.emit('game_move', {
        code: roomCode,
        move: { sourceSquare: 'reset', targetSquare: 'reset', player: mySlot },
        newGameState: { fen: gameRef.current.fen(), currentTurn: 'p1' },
      });
      render();
    };

    const undoBtn = containerRef.current.querySelector('#undoBtn');
    if (undoBtn) {
      undoBtn.addEventListener('click', function(){
        if (takebackPending) return;
        const hist = gameRef.current.history({verbose:true});
        if (hist.length === 0) return;
        
        const myColor = mySlot === 'p1' ? 'w' : 'b';
        const lastMoveObj = hist[hist.length - 1];
        if (lastMoveObj.color !== myColor) return;
        
        takebackPending = true;
        updateSidePanel();
        
        socket.emit('request_takeback', { code: roomCode });
      });
    }
    
    function showToast(msg) {
      const toast = containerRef.current.querySelector('#takebackToast');
      const toastText = containerRef.current.querySelector('#takebackToastText');
      if (toast && toastText) {
        toastText.textContent = msg;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3000);
      }
    }

    const acceptTakebackBtn = containerRef.current.querySelector('#acceptTakebackBtn');
    if (acceptTakebackBtn) {
      acceptTakebackBtn.addEventListener('click', () => {
        containerRef.current.querySelector('#takebackOverlay').classList.remove('show');
        socket.emit('takeback_accepted', { code: roomCode });
      });
    }

    const declineTakebackBtn = containerRef.current.querySelector('#declineTakebackBtn');
    if (declineTakebackBtn) {
      declineTakebackBtn.addEventListener('click', () => {
        containerRef.current.querySelector('#takebackOverlay').classList.remove('show');
        socket.emit('takeback_declined', { code: roomCode });
      });
    }

    buildBoardDom();
    render();

    // Socket listeners
    const handleGameStateUpdate = ({ move, gameState }) => {
      try {
        if (move && move.player !== mySlot) {
          if (move.sourceSquare === 'reset') {
            gameRef.current.reset();
          } else if (move.sourceSquare === 'undo') {
            gameRef.current.undo();
          } else {
            gameRef.current.move({ from: move.sourceSquare, to: move.targetSquare, promotion: move.promotion || 'q' });
            audioSynth.playPlaceSound();
          }
        } else if (!move) {
          if (gameRef.current.fen() !== gameState.fen) {
            gameRef.current.load(gameState.fen);
          }
        }
        
        updateTurnState(gameState.currentTurn);
        
        if (move && move.sourceSquare !== 'reset' && move.sourceSquare !== 'undo') {
          lastMove = { from: move.sourceSquare, to: move.targetSquare };
        } else if (move && move.sourceSquare === 'undo') {
          const hist = gameRef.current.history({verbose:true});
          lastMove = hist.length ? { from: hist[hist.length-1].from, to: hist[hist.length-1].to } : null;
        } else if (!move) {
          lastMove = null;
        }
        
        if (takebackPending) {
          takebackPending = false;
          showToast("REQUEST EXPIRED");
        }
        
        render();
        checkGameEnd();
      } catch (e) {
        console.error("Failed to update from server:", e);
      }
    };

    socket.on('game_state_update', handleGameStateUpdate);

    const handleGameEnded = ({ winner: gameWinner, draw }) => {
      if (draw) setIsDraw(true);
      else setWinner(gameWinner);
    };
    socket.on('game_ended', handleGameEnded);

    const handleTakebackRequested = () => {
      if (currentTurnRef.current !== mySlot) return; 
      const overlay = containerRef.current.querySelector('#takebackOverlay');
      if (overlay) overlay.classList.add('show');
    };
    
    const handleTakebackAccepted = () => {
      takebackPending = false;
      gameRef.current.undo();
      
      const newFen = gameRef.current.fen();
      const nextTurn = mySlot;
      
      selected = null; legalMoves = [];
      const newHist = gameRef.current.history({verbose:true});
      lastMove = newHist.length ? { from: newHist[newHist.length-1].from, to: newHist[newHist.length-1].to } : null;
      updateTurnState(nextTurn);
      render();
      
      socket.emit('game_move', {
        code: roomCode,
        move: { sourceSquare: 'undo', targetSquare: 'undo', player: mySlot },
        newGameState: { fen: newFen, currentTurn: nextTurn },
      });
    };
    
    const handleTakebackDeclined = () => {
      takebackPending = false;
      showToast("TAKEBACK DECLINED");
      updateSidePanel();
    };

    socket.on('takeback_requested', handleTakebackRequested);
    socket.on('takeback_accepted', handleTakebackAccepted);
    socket.on('takeback_declined', handleTakebackDeclined);

    const handlePartnerThinking = ({ item }) => {
      const container = containerRef.current?.querySelector('#partnerThinkingContainer');
      if (!container) return;
      
      container.innerHTML = '';
      
      if (item) {
        const wrapper = document.createElement('div');
        wrapper.className = 'flex items-center justify-center gap-2 text-ink font-black text-xs uppercase animate-pulse mt-2';
        
        const textSpan = document.createElement('span');
        textSpan.textContent = `${opponentNameRef.current || 'Opponent'} is thinking...`;
        
        wrapper.appendChild(textSpan);
        container.appendChild(wrapper);
      }
    };
    socket.on('partner_thinking', handlePartnerThinking);

    // Initial game start
    socket.emit('start_game', {
      code: roomCode,
      gameType: 'chess',
      initialGameState: {
        fen: gameRef.current.fen(),
        currentTurn: 'p1',
      },
    });

    return () => {
      socket.off('game_state_update', handleGameStateUpdate);
      socket.off('game_ended', handleGameEnded);
      socket.off('takeback_requested', handleTakebackRequested);
      socket.off('takeback_accepted', handleTakebackAccepted);
      socket.off('takeback_declined', handleTakebackDeclined);
      socket.off('partner_thinking', handlePartnerThinking);
    };
  }, [mySlot, roomCode, socket]);

  const isMyTurn = currentTurn === mySlot;
  const isGameOver = winner || isDraw;

  return (
    <div className="flex min-h-dvh w-full flex-col bg-[#A855F7] text-ink font-rubik relative overflow-hidden" ref={containerRef}>
      {winner === mySlot && (
        <div className="fixed inset-0 pointer-events-none z-50">
          <Confetti 
            width={windowDim.width} 
            height={windowDim.height} 
            recycle={false} 
            numberOfPieces={400} 
            gravity={0.15} 
            colors={['#FC4F49', '#38BDF8', '#FDE047', '#222222', '#FDFBF7']}
          />
        </div>
      )}

      <GameOverlay 
        winner={winner}
        mySlot={mySlot}
        myName={myName}
        opponentName={opponentName}
        isDraw={isDraw}
        rematchState={rematchState}
        onRequestRematch={requestRematch}
        onAcceptRematch={acceptRematch}
        onExit={onExit}
      />

      <header className="flex justify-between items-center px-6 relative z-10 shrink-0 w-full pt-4 pb-2 mx-auto max-w-5xl">
        <h2 className="font-black uppercase text-2xl tracking-tight text-cream drop-shadow-[2px_2px_0_var(--ink)]">Chess</h2>
        <LeaveButton onClick={onExit} />
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto flex flex-col items-center justify-center p-4 gap-6 relative z-10 pb-8">
        
        {/* Pills Header */}
        <div className="flex w-full max-w-[420px] justify-between items-center z-20">
          
          {/* Player 1 - CORAL */}
          <div className={`flex items-center gap-3 shrink-0 px-4 py-2 rounded-full border-[3px] border-ink bg-coral text-ink shadow-[4px_4px_0_var(--ink)] transition-all duration-200 ease-out relative ${currentTurn === 'p1' && !isGameOver ? '-translate-y-2 shadow-[8px_8px_0_var(--ink)]' : 'opacity-80 grayscale-[20%]'}`}>
            <div className="flex items-center justify-center w-5 h-5 rounded-full bg-cream border-2 border-ink"></div>
            <span className="font-black uppercase text-sm">{mySlot === 'p1' ? myName : opponentName}</span>
            {currentTurn === 'p1' && !isGameOver && (
              <div className="absolute -top-3 -right-2 bg-yellow text-ink font-black text-[10px] uppercase px-2 py-0.5 border-2 border-ink shadow-[2px_2px_0_var(--ink)] rotate-[8deg] z-10">
                {mySlot === 'p1' ? 'YOUR TURN' : 'TURN'}
              </div>
            )}
          </div>

          {/* Player 2 - YELLOW */}
          <div className={`flex items-center gap-3 shrink-0 px-4 py-2 rounded-full border-[3px] border-ink bg-yellow text-ink shadow-[4px_4px_0_var(--ink)] transition-all duration-200 ease-out relative ${currentTurn === 'p2' && !isGameOver ? '-translate-y-2 shadow-[8px_8px_0_var(--ink)]' : 'opacity-80 grayscale-[20%]'}`}>
            <div className="flex items-center justify-center w-5 h-5 rounded-full bg-cream border-2 border-ink"></div>
            <span className="font-black uppercase text-sm">{mySlot === 'p2' ? myName : opponentName}</span>
            {currentTurn === 'p2' && !isGameOver && (
              <div className="absolute -top-3 -right-2 bg-coral text-ink font-black text-[10px] uppercase px-2 py-0.5 border-2 border-ink shadow-[2px_2px_0_var(--ink)] rotate-[8deg] z-10">
                {mySlot === 'p2' ? 'YOUR TURN' : 'TURN'}
              </div>
            )}
          </div>

        </div>

        {/* Board Container */}
        <div className="bg-cream border-[4px] border-ink p-3 rounded-xl shadow-[12px_12px_0_var(--ink)] w-full max-w-[420px] flex flex-col gap-3 relative z-10">
          
          <div className="flex justify-between items-center px-1 h-[24px]">
             <div id="statusLine" className="font-black text-sm text-ink uppercase drop-shadow-[1px_1px_0_rgba(0,0,0,0.1)] tracking-wide"></div>
             <button id="undoBtn" className="px-3 py-1 rounded-lg border-2 border-ink bg-brand-pink text-white font-black text-xs uppercase shadow-[2px_2px_0_var(--ink)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0_var(--ink)] disabled:opacity-50 disabled:grayscale transition-all disabled:cursor-not-allowed cursor-pointer">TAKEBACK</button>
          </div>

          <div className="chess-board relative z-20" id="board" ref={boardRef}></div>

          <div className="chess-thinking-container" id="partnerThinkingContainer"></div>
        </div>

        {/* Info button */}
        <button
          onClick={() => setShowInfo(true)}
          className="fixed bottom-6 left-6 z-50 w-12 h-12 rounded-full bg-yellow border-[3px] border-ink flex items-center justify-center shadow-[4px_4px_0_var(--ink)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_var(--ink)] transition-all cursor-pointer"
          aria-label="How to play"
        >
          <span className="font-black text-2xl text-ink drop-shadow-[1px_1px_0_rgba(0,0,0,0.1)]">?</span>
        </button>

      </main>

      {/* Modals are managed via vanilla JS overlay for Takeback and Promo */}
      <div className="chess-modal-overlay" id="takebackOverlay">
        <div className="bg-cream border-[4px] border-ink rounded-xl p-6 max-w-[320px] shadow-[8px_8px_0_var(--ink)] text-center relative mx-4">
          <h2 className="font-black text-2xl uppercase mb-3 text-ink drop-shadow-[1px_1px_0_rgba(0,0,0,0.1)]">Takeback</h2>
          <p className="font-medium text-sm text-ink/80 leading-relaxed mb-6">
            <span className="font-black text-ink">{opponentName || 'Opponent'}</span> wants to take back their last move.
          </p>
          <div className="flex gap-3 mt-2">
            <button id="acceptTakebackBtn" className="flex-1 px-4 py-2 bg-yellow border-[3px] border-ink rounded-lg font-black text-ink shadow-[3px_3px_0_var(--ink)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0_var(--ink)] cursor-pointer">ACCEPT</button>
            <button id="declineTakebackBtn" className="flex-1 px-4 py-2 bg-brand-pink border-[3px] border-ink rounded-lg font-black text-white shadow-[3px_3px_0_var(--ink)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0_var(--ink)] cursor-pointer">DECLINE</button>
          </div>
        </div>
      </div>

      <div className="chess-toast" id="takebackToast">
        <span id="takebackToastText"></span>
      </div>

      <div className="chess-modal-overlay" id="promoOverlay">
        <div className="bg-cream border-[4px] border-ink rounded-xl p-6 max-w-[320px] shadow-[8px_8px_0_var(--ink)] text-center relative mx-4">
          <h2 className="font-black text-2xl uppercase mb-3 text-ink drop-shadow-[1px_1px_0_rgba(0,0,0,0.1)]">Promote Pawn</h2>
          <p className="font-medium text-sm text-ink/80 mb-6">Choose a piece to promote to:</p>
          <div className="chess-promo-options" id="promoOptions"></div>
        </div>
      </div>

      {showInfo && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/70 backdrop-blur-sm p-4">
          <div className="bg-cream border-[4px] border-ink p-6 rounded-xl shadow-[8px_8px_0_var(--ink)] max-w-sm w-full relative">
            <button 
              onClick={() => setShowInfo(false)}
              className="absolute -top-4 -right-4 w-10 h-10 bg-brand-pink border-[3px] border-ink rounded-full flex items-center justify-center text-white font-black hover:bg-red-500 shadow-[2px_2px_0_var(--ink)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer"
              aria-label="Close"
            >
              X
            </button>
            <h3 className="font-black text-xl uppercase mb-3 text-ink">How to Play</h3>
            <p className="text-sm font-medium text-ink/80 leading-relaxed">
              Standard chess rules apply. Drag or click pieces to move. Capture the opponent&apos;s king to win!
            </p>
          </div>
        </div>
      )}

    </div>
  );
}
