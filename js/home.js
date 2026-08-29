import { loadTriviaData, categoryEmoji, dailyFactIndex } from './data.js';
import { getReadIds } from './storage.js';

async function init() {
  try {
    const data = await loadTriviaData();
    const facts = data.facts;

    const idx = dailyFactIndex(facts);
    const daily = facts[idx];
    document.getElementById('daily-fact-emoji').textContent = categoryEmoji(daily.category);
    document.getElementById('daily-fact-text').textContent = daily.fact;

    const readIds = getReadIds();
    const readCount = facts.filter((f) => readIds.has(f.id)).length;
    document.getElementById('progress-text').textContent = `${readCount} / ${facts.length} 件読みました`;
    const pct = Math.round((readCount / facts.length) * 100);
    document.getElementById('progress-bar-fill').style.width = `${pct}%`;
  } catch (err) {
    console.error(err);
    document.getElementById('daily-fact-text').textContent = '豆知識データを読み込めませんでした。電波の良い場所で再度お試しください。';
  }
}

init();

// bfcache経由の復元(戻る操作など)ではモジュールが再実行されないため、
// 既読件数などの表示が古いまま残る。pageshowで復元を検知して再描画する。
window.addEventListener('pageshow', (e) => {
  if (e.persisted) init();
});
