import React, { useState, useEffect, useRef } from 'react';
import Confetti from 'react-confetti';
import { Chess } from 'chess.js';
import { audioSynth } from '../../utils/audio';
import './Chess.css';

export default function ChessComponent({ roomCode, mySlot, opponentName, socket, onExit }) {
  const containerRef = useRef(null);
  const boardRef = useRef(null);
  const gameRef = useRef(new Chess());
  const currentTurnRef = useRef('p1');
  const opponentNameRef = useRef(opponentName);

  useEffect(() => {
    opponentNameRef.current = opponentName;
  }, [opponentName]);
  
  const [winner, setWinner] = useState(null);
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
    
    // Custom flat-icon chess set
    const BASE_SHAPE = '<rect x="9" y="37" width="27" height="4" rx="2"></rect><rect x="12" y="33" width="21" height="4" rx="1.5"></rect>';
    const PIECE_SHAPES = {
      p: '<circle cx="22.5" cy="14" r="6"></circle><path d="M17 33 C17 24 19 19 22.5 19 C26 19 28 24 28 33 Z"></path>' + BASE_SHAPE,
      r: '<rect x="12" y="14" width="6" height="7"></rect><rect x="19.5" y="14" width="6" height="7"></rect><rect x="27" y="14" width="6" height="7"></rect><rect x="11" y="20" width="23" height="3"></rect><path d="M14 23 L31 23 L29 33 L16 33 Z"></path>' + BASE_SHAPE,
      b: '<circle cx="22.5" cy="8" r="2.6"></circle><path d="M22.5 12 C17 12 15 18 15 23 C15 27 17 29 15.5 33 L29.5 33 C28 29 30 27 30 23 C30 18 28 12 22.5 12 Z"></path><rect fill="__ACCENT__" stroke="none" x="16" y="23.5" width="13" height="2.4" rx="1.2"></rect>' + BASE_SHAPE,
      n: '<path d="M30 33 L30 26 C30 23 28.5 21 26.5 20 C28.5 18 28.5 14.5 26 12 C24 10 21 10.5 19 12.5 L15.5 10.5 C13.5 9.3 11 10.5 11.3 13 C11.6 15.3 13.5 16 15 17 C13 19 12 21.5 12.3 24.5 L12.3 33 Z"></path><circle fill="__ACCENT__" stroke="none" cx="22" cy="15" r="1"></circle>' + BASE_SHAPE,
      q: '<circle cx="13" cy="17" r="2.1"></circle><circle cx="18" cy="13" r="2.1"></circle><circle cx="22.5" cy="11" r="2.1"></circle><circle cx="27" cy="13" r="2.1"></circle><circle cx="32" cy="17" r="2.1"></circle><path d="M14 19 L31 19 L29.5 24 L15.5 24 Z"></path><path d="M22.5 23.5 C17.5 23.5 15.5 28 15.5 33 L29.5 33 C29.5 28 27.5 23.5 22.5 23.5 Z"></path>' + BASE_SHAPE,
      k: '<rect x="21" y="5" width="3" height="8" rx="1"></rect><rect x="18" y="8" width="9" height="3" rx="1"></rect><circle cx="22.5" cy="17" r="2"></circle><path d="M22.5 19 C17.5 19 15.5 24 15.5 29 C15.5 30.8 16.2 32 15.8 33 L29.2 33 C28.8 32 29.5 30.8 29.5 29 C29.5 24 27.5 19 22.5 19 Z"></path>' + BASE_SHAPE
    };
    function pieceSVG(type, color){
      const isPieceWhite = color === 'w';
      const fill = isPieceWhite ? '#F4EFE3' : '#14100C';
      const stroke = isPieceWhite ? 'rgba(20,16,12,0.75)' : 'rgba(244,239,227,0.35)';
      const accent = isPieceWhite ? 'rgba(20,16,12,0.22)' : 'rgba(244,239,227,0.22)';
      const shape = PIECE_SHAPES[type].replace(/__ACCENT__/g, accent);
      return '<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg">' +
        '<g fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.5" stroke-linejoin="round">' +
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
            span.className = 'chess-piece ' + (piece.color === 'w' ? 'white' : 'black');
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

    function onSquareClick(e){
      // Point 3: Block piece selection and moves entirely when it isn't the local player's turn based on mySlot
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
      
      // Update turn and broadcast over socket
      const newFen = game.fen();
      const nextTurn = currentTurnRef.current === 'p1' ? 'p2' : 'p1';
      currentTurnRef.current = nextTurn;
      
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
      
      if (game.isCheckmate()){
        const winnerColorName = game.turn() === 'w' ? 'Black' : 'White';
        showEndModal('Checkmate', winnerColorName + ' wins');
        winnerSlot = game.turn() === 'w' ? (mySlot === 'p1' ? 'p2' : 'p1') : (mySlot === 'p1' ? 'p1' : 'p2');
        isOver = true;
      } else if (game.isStalemate()){
        showEndModal('Stalemate', 'The game is a draw');
        isOver = true;
      } else if (game.isInsufficientMaterial()){
        showEndModal('Draw', 'Insufficient material to checkmate');
        isOver = true;
      } else if (game.isThreefoldRepetition()){
        showEndModal('Draw', 'Position repeated three times');
        isOver = true;
      } else if (game.isDraw()){
        showEndModal('Draw', 'Fifty-move rule');
        isOver = true;
      }

      if (isOver) {
        setWinner(winnerSlot);
        socket.emit('end_game', { 
          code: roomCode, 
          winner: winnerSlot, 
          draw: winnerSlot === null 
        });
      }
    }

    function showEndModal(title, subtitle){
      containerRef.current.querySelector('#endTitle').textContent = title;
      containerRef.current.querySelector('#endSubtitle').textContent = subtitle;
      containerRef.current.querySelector('#endOverlay').classList.add('show');
    }

    function updateSidePanel(){
      const game = gameRef.current;
      const turn = game.turn();
      const turnDot = containerRef.current.querySelector('#turnDot');
      const turnLabel = containerRef.current.querySelector('#turnLabel');
      const statusEl = containerRef.current.querySelector('#statusLine');
      
      if (turnDot) turnDot.className = 'chess-turn-dot' + (turn === 'b' ? ' black' : '');
      if (turnLabel) turnLabel.textContent = (turn === 'w' ? 'White' : 'Black') + ' to move';

      if (statusEl) {
        if (game.isCheckmate()){
          statusEl.textContent = 'Checkmate';
          statusEl.className = 'chess-status-line check';
        } else if (game.isCheck()){
          statusEl.textContent = 'Check';
          statusEl.className = 'chess-status-line check';
        } else if (game.isStalemate() || game.isDraw()){
          statusEl.textContent = 'Draw';
          statusEl.className = 'chess-status-line';
        } else {
          statusEl.textContent = '';
          statusEl.className = 'chess-status-line';
        }
      }

      const historyLength = game.history().length;


      const undoBtn = containerRef.current.querySelector('#undoBtn');
      if (undoBtn) {
        if (takebackPending) {
          undoBtn.disabled = true;
          undoBtn.textContent = 'Waiting...';
          undoBtn.style.opacity = '0.5';
          undoBtn.style.cursor = 'wait';
        } else {
          undoBtn.textContent = 'Request Takeback';
          const hist = game.history({ verbose: true });
          const myColor = mySlot === 'p1' ? 'w' : 'b';
          
          if (game.isGameOver()) {
            undoBtn.style.display = 'none';
          } else {
            undoBtn.style.display = '';
            if (hist.length > 0 && hist[hist.length - 1].color === myColor) {
              undoBtn.disabled = false;
              undoBtn.style.opacity = '1';
              undoBtn.style.cursor = 'pointer';
            } else {
              undoBtn.disabled = true;
              undoBtn.style.opacity = '0.5';
              undoBtn.style.cursor = 'not-allowed';
            }
          }
        }
      }
    }

    function resetGame(){
      gameRef.current.reset();
      selected = null;
      legalMoves = [];
      lastMove = null;
      pendingPromotion = null;
      currentTurnRef.current = 'p1';
      containerRef.current.querySelector('#endOverlay').classList.remove('show');
      containerRef.current.querySelector('#promoOverlay').classList.remove('show');
      
      // Emit reset state so both players sync
      socket.emit('game_move', {
        code: roomCode,
        move: { sourceSquare: 'reset', targetSquare: 'reset', player: mySlot },
        newGameState: { fen: gameRef.current.fen(), currentTurn: 'p1' },
      });
      render();
    }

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

    const resetBtn = containerRef.current.querySelector('#resetBtn');
    if (resetBtn) resetBtn.addEventListener('click', resetGame);
    
    const endNewGameBtn = containerRef.current.querySelector('#endNewGameBtn');
    if (endNewGameBtn) endNewGameBtn.addEventListener('click', resetGame);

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
        
        currentTurnRef.current = gameState.currentTurn;
        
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
          showToast("Request expired");
        }
        
        render();
        checkGameEnd();
      } catch (e) {
        console.error("Failed to update from server:", e);
      }
    };

    socket.on('game_state_update', handleGameStateUpdate);

    const handleTakebackRequested = () => {
      if (currentTurnRef.current !== mySlot) return; 
      const overlay = containerRef.current.querySelector('#takebackOverlay');
      const text = containerRef.current.querySelector('#takebackText');
      if (text && opponentNameRef.current) text.textContent = `${opponentNameRef.current} wants to take back their last move.`;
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
      currentTurnRef.current = nextTurn;
      render();
      
      socket.emit('game_move', {
        code: roomCode,
        move: { sourceSquare: 'undo', targetSquare: 'undo', player: mySlot },
        newGameState: { fen: newFen, currentTurn: nextTurn },
      });
    };
    
    const handleTakebackDeclined = () => {
      takebackPending = false;
      showToast("Takeback declined");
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
        wrapper.className = 'flex items-center gap-2 text-dark-accent text-sm animate-pulse';
        
        const dot = document.createElement('div');
        dot.className = 'w-2 h-2 rounded-full bg-dark-accent';
        dot.style.boxShadow = '0 0 8px #38BDF8';
        
        const textSpan = document.createElement('span');
        textSpan.textContent = `${opponentNameRef.current || 'Partner'} is thinking...`;
        
        wrapper.appendChild(dot);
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
      socket.off('takeback_requested', handleTakebackRequested);
      socket.off('takeback_accepted', handleTakebackAccepted);
      socket.off('takeback_declined', handleTakebackDeclined);
      socket.off('partner_thinking', handlePartnerThinking);
    };
  }, [mySlot, roomCode, socket]); // Run once on mount (dependencies shouldn't change)

  return (
    <div className="flex min-h-dvh flex-col bg-dark-base text-white font-mono" ref={containerRef}>
      {winner === mySlot && (
        <div className="fixed inset-0 pointer-events-none z-50">
          <Confetti 
            width={windowDim.width} 
            height={windowDim.height} 
            recycle={false} 
            numberOfPieces={400} 
            gravity={0.15} 
          />
        </div>
      )}

      {/* Header */}
      <header className="bg-dark-panel border-b border-white/10 px-4 py-3">
        <div className="flex items-center justify-between max-w-2xl mx-auto">
          <h2 className="text-sm font-semibold uppercase tracking-wider">Chess</h2>
          <button
            onClick={onExit}
            className="text-xs text-white/60 hover:text-white transition-colors"
          >
            ← Back to Lobby
          </button>
        </div>
      </header>

      {/* Main game area embedding the custom HTML */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-6">
        <div className="chess-app-wrapper w-full max-w-4xl mx-auto">
          <div className="chess-thinking-container" id="partnerThinkingContainer"></div>

          <div className="chess-layout">
            <div className="chess-board-card">
              <div className="chess-board" id="board" ref={boardRef}></div>
            </div>

            <div className="chess-side">
              <div className="chess-panel">
                <div className="chess-turn-row">
                  <div className="chess-turn-dot" id="turnDot"></div>
                  <div className="chess-turn-label" id="turnLabel">White to move</div>
                </div>
                <div className="chess-status-line" id="statusLine"></div>
              </div>



              <div className="chess-buttons">
                <button id="undoBtn">Request Takeback</button>
                <button id="resetBtn">New game</button>
              </div>
            </div>
          </div>
        </div>

        <div className="chess-modal-overlay" id="takebackOverlay">
          <div className="chess-modal">
            <h2>Takeback Request</h2>
            <p id="takebackText">Your opponent wants to take back their last move.</p>
            <div className="chess-modal-buttons">
              <button id="acceptTakebackBtn">Accept</button>
              <button id="declineTakebackBtn" className="secondary">Decline</button>
            </div>
          </div>
        </div>

        <div className="chess-toast" id="takebackToast">
          <span id="takebackToastText">Takeback declined.</span>
        </div>

        <div className="chess-modal-overlay" id="promoOverlay">
          <div className="chess-modal">
            <h2>Promote pawn</h2>
            <p>Choose a piece</p>
            <div className="chess-promo-options" id="promoOptions"></div>
          </div>
        </div>

        <div className="chess-modal-overlay" id="endOverlay">
          <div className="chess-modal">
            <h2 id="endTitle">Checkmate</h2>
            <p id="endSubtitle">White wins</p>
            <button id="endNewGameBtn">New game</button>
          </div>
        </div>

      </main>
    </div>
  );
}
