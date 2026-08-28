const READ_KEY = 'disneyTrivia.readIds';
const FAVORITE_KEY = 'disneyTrivia.favoriteIds';

function loadIdSet(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr : []);
  } catch (e) {
    return new Set();
  }
}

function saveIdSet(key, set) {
  try {
    localStorage.setItem(key, JSON.stringify(Array.from(set)));
  } catch (e) {
    // localStorageが使えない環境では何もしない
  }
}

export function getReadIds() {
  return loadIdSet(READ_KEY);
}

export function isRead(id) {
  return getReadIds().has(id);
}

export function markAsRead(id) {
  const set = getReadIds();
  set.add(id);
  saveIdSet(READ_KEY, set);
}

export function getFavoriteIds() {
  return loadIdSet(FAVORITE_KEY);
}

export function isFavorite(id) {
  return getFavoriteIds().has(id);
}

export function toggleFavorite(id) {
  const set = getFavoriteIds();
  if (set.has(id)) {
    set.delete(id);
  } else {
    set.add(id);
  }
  saveIdSet(FAVORITE_KEY, set);
  return set.has(id);
}

export function resetProgress() {
  try {
    localStorage.removeItem(READ_KEY);
    localStorage.removeItem(FAVORITE_KEY);
  } catch (e) {
    // no-op
  }
}
