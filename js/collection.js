import { loadTriviaData, categoryEmoji } from './data.js';
import { getReadIds, getFavoriteIds, resetProgress } from './storage.js';

async function init() {
  const data = await loadTriviaData();
  const facts = data.facts;
  const categories = data.categories;
  const readIds = getReadIds();
  const favoriteIds = getFavoriteIds();

  renderOverall(facts, readIds);
  renderCategories(categories, facts, readIds);
  renderFavorites(facts, favoriteIds);
  bindReset();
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
    li.innerHTML = `
      <div class="category-row-label">
        <span>${categoryEmoji(cat.id)} ${cat.name}</span>
        <span>${readCount} / ${catFacts.length}</span>
      </div>
      <div class="progress-bar"><div class="progress-bar-fill" style="width:${pct}%"></div></div>
    `;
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
