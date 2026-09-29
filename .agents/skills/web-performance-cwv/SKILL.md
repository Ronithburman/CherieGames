---
name: web-performance-cwv
description: Web performance, Core Web Vitals (LCP, INP, CLS), Vite code-splitting, bundle optimization, and long-session memory leak auditing.
---

# Web Performance & Core Web Vitals Skill

**Purpose:** Optimize bundle sizes, runtime memory, and interaction responsiveness (INP) for complex Single Page Web Applications and PWAs with multiple games.

---

## 1. Dynamic Code Splitting for Multi-Game Apps

In apps with 10+ games, loading all game components upfront bloats the initial bundle.

### React.lazy & Suspense Pattern
```jsx
// src/components/GameContainer.jsx
import React, { lazy, Suspense } from 'react';

// Lazy-load individual games
const Chess = lazy(() => import('./games/Chess'));
const Battleship = lazy(() => import('./games/Battleship'));
const WordleDuel = lazy(() => import('./games/WordleDuel'));
const WhoKnowsBetter = lazy(() => import('./games/WhoKnowsBetter'));

// Fallback spinner matching theme
const GameLoading = () => (
  <div className="flex min-h-dvh flex-col bg-dark-base text-white font-mono items-center justify-center gap-3">
    <div className="h-6 w-6 rounded-full border-2 border-brand-pink border-t-transparent animate-spin" />
    <span className="text-xs text-white/50 tracking-wider uppercase">Loading Game...</span>
  </div>
);

export default function GameContainer(props) {
  return (
    <Suspense fallback={<GameLoading />}>
      {renderGame(props)}
    </Suspense>
  );
}
```

---

## 2. Long-Session Memory Leak Auditing

In casual multiplayer gaming, couples may play for 1–2 hours switching between 10+ games without page refresh.

### The 4 Most Common Leaks
1. **Dangling Socket Listeners**: Always unregister in `useEffect` cleanup.
   ```javascript
   useEffect(() => {
     socket.on('event', handler);
     return () => socket.off('event', handler); // MANDATORY
   }, [socket]);
   ```
2. **Uncollected Timers**: Intervals (`setInterval`) and timeouts (`setTimeout`) attached to game rounds.
   Always clear in cleanup: `return () => clearTimeout(timerRef.current)`.
3. **Window Event Listeners**: `resize`, `visibilitychange`, `orientationchange`.
4. **Web Audio Contexts & Oscillators**: Disconnect unused audio nodes when leaving game views.

---

## 3. Core Web Vitals Targets

- **LCP (Largest Contentful Paint)**: $< 2.5\text{s}$ (Preload key fonts, defer non-critical assets).
- **INP (Interaction to Next Paint)**: $< 200\text{ms}$ (Offload heavy calculations like chess move validation or dictionary lookups; avoid locking the main thread during animations).
- **CLS (Cumulative Layout Shift)**: $< 0.1$ (Reserve exact dimensions for boards, option cards, and banners).
