let cachedData = null;

export async function loadTriviaData() {
  if (cachedData) return cachedData;
  const res = await fetch('data/disney_trivia.json');
  if (!res.ok) {
    throw new Error(`豆知識データの取得に失敗しました (status: ${res.status})`);
  }
  cachedData = await res.json();
  return cachedData;
}

export const CATEGORY_EMOJI = {
  person: '🎩',
  mickey: '🐭',
  princess: '👑',
  production: '🎬',
  pixar: '💡',
  park: '🏰',
  attraction: '🎢',
  frozen: '❄️',
  toystory: '🤠',
  renaissance: '🌹',
  modern: '🌺',
  classic: '🎞️',
  business: '💼',
  character: '🐶',
  world_park: '🌍',
  legend: '🔮',
  history: '📜',
};

export function categoryEmoji(categoryId) {
  return CATEGORY_EMOJI[categoryId] || '✨';
}

export function shuffle(array) {
  const result = array.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function dailyFactIndex(facts, date = new Date()) {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date - start;
  const dayOfYear = Math.floor(diff / 86400000);
  return dayOfYear % facts.length;
}

export function difficultyStars(difficulty) {
  const map = { easy: 1, medium: 2, hard: 3 };
  const count = map[difficulty] || 1;
  return '★'.repeat(count) + '☆'.repeat(3 - count);
}
