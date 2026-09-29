const CLIENT_ID_KEY = 'close_client_id';
const ACTIVE_ROOM_KEY = 'close_active_room';
const PLAYER_NAME_KEY = 'close_player_name';
const ACTIVE_GAME_TYPE_KEY = 'close_active_game_type';
const PWA_INSTALL_DISMISSED_KEY = 'close_pwa_install_dismissed';
const PWA_USAGE_COUNT_KEY = 'close_pwa_usage_count';

export function getClientId() {
  let id = localStorage.getItem(CLIENT_ID_KEY);
  if (!id) {
    id = 'c_' + Math.random().toString(36).substring(2, 11) + '_' + Date.now().toString(36);
    localStorage.setItem(CLIENT_ID_KEY, id);
  }
  return id;
}

export function saveActiveRoomCode(code) {
  if (code) {
    localStorage.setItem(ACTIVE_ROOM_KEY, code.toUpperCase().trim());
  } else {
    localStorage.removeItem(ACTIVE_ROOM_KEY);
    // Also clear game type when clearing the room
    localStorage.removeItem(ACTIVE_GAME_TYPE_KEY);
  }
}

export function getActiveRoomCode() {
  return localStorage.getItem(ACTIVE_ROOM_KEY) || null;
}

/**
 * Tracks which game type the user intentionally entered.
 * Used to distinguish "refreshed mid-game" vs "exited game and refreshed".
 */
export function saveActiveGameType(type) {
  if (type) {
    localStorage.setItem(ACTIVE_GAME_TYPE_KEY, type);
  } else {
    localStorage.removeItem(ACTIVE_GAME_TYPE_KEY);
  }
}

export function getActiveGameType() {
  return localStorage.getItem(ACTIVE_GAME_TYPE_KEY) || null;
}

/** Returns the saved player nickname, or null if never set. */
export function getPlayerName() {
  return localStorage.getItem(PLAYER_NAME_KEY) || null;
}

/** Saves (or clears when null) the player nickname. */
export function savePlayerName(name) {
  if (name && name.trim()) {
    localStorage.setItem(PLAYER_NAME_KEY, name.trim());
  } else {
    localStorage.removeItem(PLAYER_NAME_KEY);
  }
}

// ─── PWA install banner ───────────────────────────────────────────────────────

/**
 * Returns true if the user has dismissed the install banner (or already
 * installed the app), meaning we should never show it again.
 */
export function getPwaInstallDismissed() {
  return localStorage.getItem(PWA_INSTALL_DISMISSED_KEY) === 'true';
}

/**
 * Marks the install banner as permanently dismissed.
 * Call this when the user taps ✕ OR when the appinstalled event fires.
 */
export function setPwaInstallDismissed() {
  localStorage.setItem(PWA_INSTALL_DISMISSED_KEY, 'true');
}

/**
 * How many times the user has successfully created or joined a room.
 * The install banner only shows once this count is ≥ 1.
 */
export function getPwaUsageCount() {
  return parseInt(localStorage.getItem(PWA_USAGE_COUNT_KEY) || '0', 10);
}

/** Call once after each successful room create/join. */
export function incrementPwaUsageCount() {
  const current = getPwaUsageCount();
  localStorage.setItem(PWA_USAGE_COUNT_KEY, String(current + 1));
}