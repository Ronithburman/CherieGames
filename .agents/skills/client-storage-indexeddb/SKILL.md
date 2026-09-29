---
name: client-storage-indexeddb
description: Client-side persistence with IndexedDB, offline solo game modes, long-term match streaks, and local data caching.
---

# Client Storage & IndexedDB Skill

**Purpose:** Provide structured, persistent, and high-capacity client-side storage for Progressive Web Apps (PWAs) using native IndexedDB, enabling offline solo game modes, saved match histories, favorited question prompts, and persistent relationship streaks.

---

## 1. When to Use IndexedDB vs localStorage

| Feature | `localStorage` | `IndexedDB` |
| :--- | :--- | :--- |
| **Capacity** | ~5MB limit | Hundreds of MBs / GBs |
| **Data Types** | Strings only (JSON serializing) | Objects, Arrays, Blobs, Dates |
| **Execution** | Synchronous (blocks UI thread) | Asynchronous (non-blocking) |
| **Best For** | Theme preferences, sound toggles | Match history, custom questions, offline game state |

---

## 2. Lightweight IndexedDB Wrapper

Avoid heavy external libraries with a clean, promise-based helper:

```javascript
// utils/storageDb.js
const DB_NAME = 'cherie_games_db';
const DB_VERSION = 1;

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      // Object store for saved match history
      if (!db.objectStoreNames.contains('match_history')) {
        const store = db.createObjectStore('match_history', { keyPath: 'id', autoIncrement: true });
        store.createIndex('gameType', 'gameType', { unique: false });
        store.createIndex('timestamp', 'timestamp', { unique: false });
      }
      // Object store for favorited questions
      if (!db.objectStoreNames.contains('favorite_questions')) {
        db.createObjectStore('favorite_questions', { keyPath: 'questionId' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export const localStore = {
  async saveMatch(record) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('match_history', 'readwrite');
      tx.objectStore('match_history').add({ ...record, timestamp: Date.now() });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  },

  async getRecentMatches(limit = 20) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('match_history', 'readonly');
      const store = tx.objectStore('match_history');
      const request = store.getAll();
      request.onsuccess = () => {
        const records = request.result || [];
        resolve(records.reverse().slice(0, limit));
      };
      request.onerror = () => reject(request.error);
    });
  },
};
```

---

## 3. Offline Pass-and-Play Integration

When players are traveling, on airplanes, or offline:
1. Detect offline status via `navigator.onLine === false`.
2. Allow selection of local 2-player pass-and-play or solo modes (Wordle Duel local pass, Sudoku race, Sliding Puzzle).
3. Save completed game stats to IndexedDB.
4. Auto-sync or merge stats when reconnecting to internet.
