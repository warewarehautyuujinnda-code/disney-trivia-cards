import { loadTriviaData, categoryEmoji, shuffle, difficultyStars } from './data.js';
import { getReadIds, markAsRead, isFavorite, toggleFavorite } from './storage.js';

const state = {
  facts: [],
  categories: [],
  selectedCategories: new Set(),
  selectedDifficulties: new Set(),
  unreadOnly: false,
  deck: [],
  index: 0,
  flipped: false,
};

const els = {};

function cacheEls() {
  els.filterToggle = document.getElementById('filter-toggle');
  els.filterPanel = document.getElementById('filter-panel');
  els.filterSummary = document.getElementById('filter-summary');
  els.categoryChips = document.getElementById('category-chips');
  els.difficultyChips = document.getElementById('difficulty-chips');
  els.unreadOnly = document.getElementById('unread-only');
  els.deckArea = document.getElementById('deck-area');
  els.card = document.getElementById('fact-card');
  els.cardFrontCategory = document.getElementById('card-front-category');
  els.cardFrontEmoji = document.getElementById('card-front-emoji');
  els.cardFrontStars = document.getElementById('card-front-stars');
  els.cardBackText = document.getElementById('card-back-text');
  els.cardBackCategory = document.getElementById('card-back-category');
  els.favoriteBtn = document.getElementById('favorite-btn');
  els.positionText = document.getElementById('position-text');
  els.prevBtn = document.getElementById('prev-btn');
  els.nextBtn = document.getElementById('next-btn');
  els.emptyState = document.getElementById('empty-state');
  els.clearUnreadOnly = document.getElementById('clear-unread-only');
}

function categoryName(id) {
  const cat = state.categories.find((c) => c.id === id);
  return cat ? cat.name : id;
}

function buildFilterUI() {
  els.categoryChips.innerHTML = '';
  state.categories.forEach((cat) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.textContent = `${categoryEmoji(cat.id)} ${cat.name}`;
    chip.dataset.categoryId = cat.id;
    chip.addEventListener('click', () => {
      if (state.selectedCategories.has(cat.id)) {
        state.selectedCategories.delete(cat.id);
      } else {
        state.selectedCategories.add(cat.id);
      }
      onFilterChange();
    });
    els.categoryChips.appendChild(chip);
  });

  els.difficultyChips.innerHTML = '';
  [['easy', 'かんたん'], ['medium', 'ふつう'], ['hard', 'マニア']].forEach(([key, label]) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.textContent = `${difficultyStars(key)} ${label}`;
    chip.dataset.difficulty = key;
    chip.addEventListener('click', () => {
      if (state.selectedDifficulties.has(key)) {
        state.selectedDifficulties.delete(key);
      } else {
        state.selectedDifficulties.add(key);
      }
      onFilterChange();
    });
    els.difficultyChips.appendChild(chip);
  });
}

function syncChipStyles() {
  els.categoryChips.querySelectorAll('.chip').forEach((chip) => {
    chip.classList.toggle('chip-active', state.selectedCategories.has(chip.dataset.categoryId));
  });
  els.difficultyChips.querySelectorAll('.chip').forEach((chip) => {
    chip.classList.toggle('chip-active', state.selectedDifficulties.has(chip.dataset.difficulty));
  });
  els.unreadOnly.checked = state.unreadOnly;
}

function filteredFacts() {
  const readIds = getReadIds();
  return state.facts.filter((f) => {
    if (state.selectedCategories.size > 0 && !state.selectedCategories.has(f.category)) return false;
    if (state.selectedDifficulties.size > 0 && !state.selectedDifficulties.has(f.difficulty)) return false;
    if (state.unreadOnly && readIds.has(f.id)) return false;
    return true;
  });
}

function updateFilterSummary() {
  const parts = [];
  parts.push(state.selectedCategories.size > 0 ? `カテゴリ${state.selectedCategories.size}件` : 'すべてのカテゴリ');
  parts.push(state.selectedDifficulties.size > 0 ? `難易度${state.selectedDifficulties.size}件` : 'すべての難易度');
  if (state.unreadOnly) parts.push('未読のみ');
  els.filterSummary.textContent = parts.join(' / ');
}

function onFilterChange() {
  syncChipStyles();
  updateFilterSummary();
  rebuildDeck();
}

function rebuildDeck() {
  state.deck = shuffle(filteredFacts());
  state.index = 0;
  state.flipped = false;
  render();
}

function currentFact() {
  return state.deck[state.index];
}

function render() {
  if (state.deck.length === 0) {
    els.deckArea.hidden = true;
    els.emptyState.hidden = false;
    els.positionText.textContent = '0 / 0';
    return;
  }
  els.deckArea.hidden = false;
  els.emptyState.hidden = true;

  const fact = currentFact();
  els.card.classList.toggle('is-flipped', state.flipped);
  els.cardFrontCategory.textContent = categoryName(fact.category);
  els.cardFrontEmoji.textContent = categoryEmoji(fact.category);
  els.cardFrontStars.textContent = difficultyStars(fact.difficulty);
  els.cardBackCategory.textContent = `${categoryEmoji(fact.category)} ${categoryName(fact.category)}`;
  els.cardBackText.textContent = fact.fact;
  els.favoriteBtn.textContent = isFavorite(fact.id) ? '★ お気に入り済み' : '☆ お気に入りに追加';
  els.favoriteBtn.classList.toggle('is-favorite', isFavorite(fact.id));
  els.positionText.textContent = `${state.index + 1} / ${state.deck.length}`;
}

function flipOrAdvance() {
  const fact = currentFact();
  if (!fact) return;
  if (!state.flipped) {
    state.flipped = true;
    markAsRead(fact.id);
    render();
  } else {
    goNext();
  }
}

function goNext() {
  if (state.deck.length === 0) return;
  state.index = (state.index + 1) % state.deck.length;
  state.flipped = false;
  render();
}

function goPrev() {
  if (state.deck.length === 0) return;
  state.index = (state.index - 1 + state.deck.length) % state.deck.length;
  state.flipped = false;
  render();
}

function bindEvents() {
  els.filterToggle.addEventListener('click', () => {
    const isHidden = els.filterPanel.hasAttribute('hidden');
    if (isHidden) {
      els.filterPanel.removeAttribute('hidden');
    } else {
      els.filterPanel.setAttribute('hidden', '');
    }
  });
  els.unreadOnly.addEventListener('change', () => {
    state.unreadOnly = els.unreadOnly.checked;
    onFilterChange();
  });
  els.card.addEventListener('click', flipOrAdvance);
  els.favoriteBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const fact = currentFact();
    if (!fact) return;
    toggleFavorite(fact.id);
    render();
  });
  els.prevBtn.addEventListener('click', goPrev);
  els.nextBtn.addEventListener('click', goNext);
  els.clearUnreadOnly.addEventListener('click', () => {
    state.selectedCategories.clear();
    state.selectedDifficulties.clear();
    state.unreadOnly = false;
    onFilterChange();
  });
}

async function init() {
  try {
    cacheEls();
    const data = await loadTriviaData();
    state.facts = data.facts;
    state.categories = data.categories;
    buildFilterUI();
    bindEvents();
    updateFilterSummary();
    rebuildDeck();
  } catch (err) {
    console.error(err);
    els.positionText.textContent = '豆知識データを読み込めませんでした。電波の良い場所で再度お試しください。';
  }
}

init();
