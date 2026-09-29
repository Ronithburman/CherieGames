# Project Audit Report

## 1. Folder Structure
The folder structure is split between the frontend client (`src/`) and the backend server (`server/`). Overall it is functional, but there are some messy and confusing areas:
* **Confusing Server Directories:** There are two different folders for game-specific backend logic: `server/games/` (contains BombParty and Wordle) and `server/services/` (contains Battleship). These should ideally be unified into a single directory.
* **Massive Socket File:** Almost all real-time logic is stuffed into a single massive file (`server/socket/roomSockets.js`), which is currently over 1,300 lines long. This is very hard to maintain and should be broken apart.
* **Leftover Folders/Files:** The `scratch/` folder and `test-chess.cjs` script in the root directory look like temporary testing artifacts that don't belong in the main codebase.

## 2. The Games
Here is a list of all games and their files:
* **Battleship**: `src/components/games/Battleship.jsx`, `ShipGraphic.jsx`, `server/services/battleshipService.js`
* **BombParty**: `src/components/games/BombParty.jsx`, `BombParty.css`, `server/games/bombPartyService.js`
* **WordleDuel**: `src/components/games/WordleDuel.jsx`, `server/games/wordleService.js`
* **Checkers**: `src/components/games/Checkers.jsx`, `Checkers.css`
* **Chess**: `src/components/games/Chess.jsx`, `Chess.css`
* **Connect4**: `src/components/games/Connect4.jsx`
* **DotsAndBoxes**: `src/components/games/DotsAndBoxes.jsx`, `DotsAndBoxes.css`
* **MemoryRace**: `src/components/games/MemoryRace.jsx`
* **Minesweeper**: `src/components/games/Minesweeper.jsx`, `Minesweeper.css`
* **MiniSudokuRace**: `src/components/games/MiniSudokuRace.jsx`, `MiniSudokuRace.css`
* **SlidingPuzzle**: `src/components/games/SlidingPuzzle.jsx`
* **SudokuRace**: `src/components/games/SudokuRace.jsx`
* **ThisOrThat**: `src/components/games/ThisOrThat.jsx`, `ThisOrThat.css` (uses `src/data/thisOrThatQuestions.js`)
* **TicTacToe**: `src/components/games/TicTacToe.jsx`
* **WhoKnowsBetter**: `src/components/games/WhoKnowsBetter.jsx`, `WhoKnowsBetter.css` (uses `src/data/whoKnowsBetterQuestions.js`)

**Pattern Adherence:** 
The games do **not** follow the same pattern. 
* **Styling:** Some games use external CSS files, while others rely entirely on inline styles or Tailwind classes.
* **Backend Logic:** Only three games (Battleship, BombParty, Wordle) have dedicated server-side files. The rest of the games seem to manage their logic either directly on the client (the browser) or within the giant `roomSockets.js` file.

## 3. Repeated Code
There is a lot of copy-pasted code across the game components that should be shared:
* **Rematch Logic:** Almost every game component handles the exact same "rematch requested" / "rematch accepted" state and socket events manually.
* **Window Resizing:** Games like TicTacToe and Connect4 copy-paste standard window resizing logic (`window.addEventListener('resize', ...)`) to manage the Confetti overlay.
* **Game Overlays & Buttons:** The visual overlay for declaring a winner, playing confetti, showing "Request Rematch", and "Exit" buttons are duplicated across the games. 
* **Audio:** Calling `audioSynth` and `gameAudio` is implemented repeatedly instead of handled by a central game wrapper.

## 4. Unused Files & Leftovers
* `test-chess.cjs` (root directory)
* `scratch/` directory (contains test scripts and mockup images)
* `dev-dist/` (build output, though this is now gitignored)

## 5. Security Concerns
* **Client-Side Authoritative Logic (Cheating):** Because many games (like TicTacToe and Connect4) do not have server-side logic files, the client (the player's browser) calculates who won and sends a message to the server saying "I won." A malicious player could easily manipulate the code to instantly send this message to the server and cheat. The server should validate every move and determine the winner.
* **User Input (Chat & Names):** The server does not appear to sanitize chat messages or usernames. While React generally prevents Cross-Site Scripting (XSS) by default, the lack of server-side validation means players could send extremely long messages or malformed data that could crash the server or disrupt the game for the opponent.

## 6. Missing Tools
* **README.md:** There is no documentation explaining how to run, build, or contribute to the project.
* **Formatting:** There is no `Prettier` (or similar tool) configured to ensure consistent code styling.
* **Environment Variables:** There is no `.env` file management or `dotenv` library configured on the server, which will be problematic when deploying and adding actual API keys or database URLs.

## 7. Prioritized Action Plan

1. **[HARD] Secure Game Logic:** Move the win-checking and move-validation logic for all games (TicTacToe, Connect4, etc.) to the server. Never trust the client to declare a winner.
2. **[MEDIUM] Refactor Socket File:** Break the massive 1,300-line `roomSockets.js` file into smaller, modular files per game.
3. **[MEDIUM] Clean Folder Structure:** Merge `server/games/` and `server/services/` into a single `server/games/` directory. 
4. **[MEDIUM] Create Shared Hooks/Components:** Extract the repeated logic for Rematches, Confetti, and Window Resizing into custom React Hooks (e.g., `useRematch`, `useWindowSize`) and shared UI wrapper components.
5. **[EASY] Setup Environment Variables:** Install `dotenv` and set up environment variable handling for the server.
6. **[EASY] Add a README and Formatter:** Create a basic `README.md` and install/configure `Prettier` for automated code formatting.
7. **[EASY] Delete Leftovers:** Remove `test-chess.cjs` and the `scratch/` folder.
