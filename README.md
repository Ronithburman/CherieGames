# CherieGames (close4.0)

Welcome to CherieGames! This is a real-time multiplayer gaming platform built with React, Vite, and Node.js. It features a suite of casual mini-games (like Battleship, Chess, Tic-Tac-Toe, Wordle, and more) connected via Socket.io.

## 🚀 Getting Started

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) (v16+) installed on your system.

### Installation
1. Clone this repository to your local machine.
2. Open your terminal in the root directory.
3. Install dependencies by running:
   ```bash
   npm install
   ```
4. **Environment Setup:** 
   Copy the provided `.env.example` file to create your own `.env` file:
   ```bash
   cp .env.example .env
   ```
   *(Note: The `.env` file is excluded from version control to keep your local configurations safe).*

### Running the Application (Local Development)
To start both the backend server and the frontend client simultaneously, run:
```bash
npm run dev
```
- The **frontend web client** will be available at `http://localhost:3000`
- The **backend server** will be running at `http://localhost:5000`

### Building for Production
To build the frontend client for production deployment, run:
```bash
npm run build
```
This generates the optimized static files in the `dist/` folder.

## 📁 Folder Structure Map
A quick guide to navigating the codebase:

- **`src/`**: The frontend React application.
  - `components/`: Contains the Lobby, Home, and standard UI components.
  - `components/games/`: Contains the individual games (e.g., Tic-Tac-Toe, BombParty, Battleship).
  - `data/`: Game quiz and question data files.
  - `hooks/` & `utils/`: Reusable helpers and custom React hooks (like Socket management and Audio).
- **`server/`**: The backend Node.js + Express + Socket.io server.
  - `games/` & `services/`: Specific logic for some complex games (Battleship, Wordle, BombParty).
  - `socket/roomSockets.js`: The central nervous system for real-time game updates and player matchmaking.
- **`.env.example`**: Template for environment variables.
- **`AUDIT.md`**: An architectural review of the project and current action items for improvement.

Enjoy playing and building!
