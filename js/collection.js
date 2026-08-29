import { loadTriviaData, categoryEmoji } from './data.js';
import { getReadIds, getFavoriteIds, resetProgress } from './storage.js';

async function renderAll() {
  try {
    const data = await loadTriviaData();
    const facts = data.facts;
    const categories = data.categories;
    const readIds = getReadIds();
    const favoriteIds = getFavoriteIds();

    renderOverall(facts, readIds);
    renderCategories(categories, facts, readIds);
    renderFavorites(facts, favoriteIds);
  } catch (err) {
    console.error(err);
    document.getElementById('overall-text').textContent = '豆知識データを読み込めませんでした。電波の良い場所で再度お試しください。';
  }
}

function init() {
  bindReset();
  renderAll();
}

function renderOverall(facts, readIds) {
  const readCount = facts.filter((f) => readIds.has(f.id)).length;
  document.getElementById('overall-text').textContent = `${readCount} / ${facts.length} 件`;
  const pct = Math.round((readCount / facts.length) * 100);
  document.getElementById('overall-bar-fill').style.width = `${pct}%`;
}

function renderCategories(categories, facts, readIds) {
  const list = document.getElementById('category-list');
  list.innerHTML = '';
  categories.forEach((cat) => {
    const catFacts = facts.filter((f) => f.category === cat.id);
    const readCount = catFacts.filter((f) => readIds.has(f.id)).length;
    const pct = catFacts.length > 0 ? Math.round((readCount / catFacts.length) * 100) : 0;

    const li = document.createElement('li');
    li.className = 'category-row';

    const labelRow = document.createElement('div');
    labelRow.className = 'category-row-label';
    const nameSpan = document.createElement('span');
    nameSpan.textContent = `${categoryEmoji(cat.id)} ${cat.name}`;
    const countSpan = document.createElement('span');
    countSpan.textContent = `${readCount} / ${catFacts.length}`;
    labelRow.appendChild(nameSpan);
    labelRow.appendChild(countSpan);

    const bar = document.createElement('div');
    bar.className = 'progress-bar';
    const barFill = document.createElement('div');
    barFill.className = 'progress-bar-fill';
    barFill.style.width = `${pct}%`;
    bar.appendChild(barFill);

    li.appendChild(labelRow);
    li.appendChild(bar);
    list.appendChild(li);
  });
}

function renderFavorites(facts, favoriteIds) {
  const list = document.getElementById('favorite-list');
  const empty = document.getElementById('favorite-empty');
  list.innerHTML = '';
  const favFacts = facts.filter((f) => favoriteIds.has(f.id));
  if (favFacts.length === 0) {
    empty.hidden = false;
    return;
  }
  empty.hidden = true;
  favFacts.forEach((fact) => {
    const li = document.createElement('li');
    li.className = 'favorite-row';
    li.textContent = `${categoryEmoji(fact.category)} ${fact.fact}`;
    list.appendChild(li);
  });
}

function bindReset() {
  document.getElementById('reset-btn').addEventListener('click', () => {
    const ok = window.confirm('既読・お気に入りの記録をすべて消去します。よろしいですか?');
    if (!ok) return;
    resetProgress();
    location.reload();
  });
}

init();

// bfcache経由の復元(戻る操作など)では再実行されず進捗表示が古いまま残るため、
// pageshowで復元を検知してデータの再描画のみ行う(イベント登録は再実行しない)。
window.addEventListener('pageshow', (e) => {
  if (e.persisted) renderAll();
});
