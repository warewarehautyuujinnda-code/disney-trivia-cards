import { loadTriviaData, categoryEmoji, dailyFactIndex } from './data.js';
import { getReadIds } from './storage.js';

async function init() {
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
}

init();
