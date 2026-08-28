# ディズニー豆知識カード Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `disney_trivia.json`(187件・17カテゴリの豆知識)を使い、ディズニーパークの待ち時間にカードをめくって豆知識を読む・集める、ビルド不要の静的PWAサイトを作り、GitHub Pagesで公開する。

**Architecture:** バニラHTML/CSS/JS(ESモジュール)の3ページ静的サイト(ハブ/カードめくり/図鑑)。共有ロジックは `js/data.js`(データ取得・カテゴリ絵文字・シャッフル・日替わり選出)と `js/storage.js`(既読・お気に入りのlocalStorage永続化)にまとめる。PWA化(manifest + Service Worker)でオフライン動作に対応し、GitHub Pagesにpushしてホスティングする。

**Tech Stack:** HTML5 / CSS3 / JavaScript (ES Modules, ビルドなし) / Web App Manifest / Service Worker / Python(Pillow, アイコン生成用) / GitHub CLI (`gh`)

**Spec:** [docs/superpowers/specs/2026-08-28-disney-trivia-cards-design.md](../specs/2026-08-28-disney-trivia-cards-design.md)

## Global Constraints

- 全ての内部リンク・アセット参照(css/js/data/icons/manifest)は相対パスにする(GitHub Pagesのサブパス配信のため)
- 外部フォント・外部CDNは使用しない(オフライン動作を壊さないため)。フォントはシステムフォントスタックのみ
- 自動テストフレームワーク(Jest等)は導入しない(スペックの非ゴール)。各タスクの検証は「ローカルサーバー上でのブラウザ確認」または「`node --input-type=module --check` によるJS構文チェック」で行う
- UIは日本語のみ。テーマは紺(#0b1230系)×ゴールド(#f0c419系)の単一デザインで、ダークモード切り替えは実装しない
- localStorageキーは `disneyTrivia.readIds` と `disneyTrivia.favoriteIds` の2つのみ使用する
- 公式ディズニーのロゴ・キャラクター画像・フォントは使用しない(アイコンは幾何学図形で自作する)
- 既読(readIds)は一度立てたら取り消し不可。お気に入り(favoriteIds)は自由にON/OFF可能

## テスト方針についての補足

このプロジェクトは自動テストを持たない(spec参照)。そのため各タスクの「テスト」ステップは以下のいずれかになる:
1. ローカルHTTPサーバー(`.claude/launch.json` 経由で `python -m http.server`)を起動し、Browserツールで実際のページを開いて期待通りの表示・動作を確認する
2. ロジックのみのJSファイルは `node --input-type=module --check < ファイル` で構文エラーがないことを確認する(Node 24で動作)

---

### Task 1: プロジェクト基盤の準備

**Files:**
- Create: `data/disney_trivia.json`(既存の `disney_trivia.json` を移動)
- Delete: ルート直下の `disney_trivia.json`
- Create: `.gitignore`
- Create: `README.md`
- Create: `.claude/launch.json`(ローカル動作確認用の開発サーバー設定)

**Interfaces:**
- Consumes: なし
- Produces: `data/disney_trivia.json` というパスでJSONデータが取得できること(以降の全タスクが依存)

- [ ] **Step 1: データファイルを `data/` に移動する**

```bash
mkdir -p "C:\Git\DesneyWeb\data"
git -C "C:\Git\DesneyWeb" mv disney_trivia.json data/disney_trivia.json
```

- [ ] **Step 2: `.gitignore` を作成する**

```
.DS_Store
Thumbs.db
```

- [ ] **Step 3: `README.md` を作成する**

```markdown
# ディズニー豆知識カード

ディズニーパークのアトラクション待ち時間に楽しめる豆知識カードサイトです。
カードをめくって豆知識を集めながら、パークをもっと好きになりましょう。

## 使い方

`index.html` をローカルサーバー経由で開くか、GitHub Pagesで公開されたURLにアクセスしてください。
一度開けばオフラインでも利用できます(ホーム画面に追加すると便利です)。

## データ

`data/disney_trivia.json` に187件の豆知識が17カテゴリに分類されて収録されています。
```

- [ ] **Step 4: ローカル確認用サーバー設定を作成する**

`.claude/launch.json`:

```json
{
  "version": "0.0.1",
  "configurations": [
    {
      "name": "disney-trivia",
      "runtimeExecutable": "python",
      "runtimeArgs": ["-m", "http.server", "8080"],
      "port": 8080
    }
  ]
}
```

- [ ] **Step 5: 確認**

Run: `ls "C:\Git\DesneyWeb\data\disney_trivia.json"` と `ls "C:\Git\DesneyWeb\disney_trivia.json"`
Expected: 前者は存在し、後者は "No such file" になっている(移動が完了している)

- [ ] **Step 6: コミット**

```bash
git -C "C:\Git\DesneyWeb" add -A
git -C "C:\Git\DesneyWeb" commit -m "chore: プロジェクト基盤を整備(データ移動・README・.gitignore)"
```

---

### Task 2: デザイン基盤・データ/永続化ユーティリティ・ハブページ

**Files:**
- Create: `css/style.css`
- Create: `js/data.js`
- Create: `js/storage.js`
- Create: `js/home.js`
- Create: `index.html`

**Interfaces:**
- Consumes: `data/disney_trivia.json`(Task 1)
- Produces:
  - `js/data.js`: `loadTriviaData(): Promise<{meta, categories: {id,name}[], facts: {id,category,difficulty,fact}[]}>`, `categoryEmoji(categoryId: string): string`, `shuffle(array: any[]): any[]`, `dailyFactIndex(facts: any[], date?: Date): number`, `difficultyStars(difficulty: "easy"|"medium"|"hard"): string`
  - `js/storage.js`: `getReadIds(): Set<number>`, `isRead(id: number): boolean`, `markAsRead(id: number): void`, `getFavoriteIds(): Set<number>`, `isFavorite(id: number): boolean`, `toggleFavorite(id: number): boolean`, `resetProgress(): void`
  - CSSクラス: `.page`, `.hero`, `.card-surface`, `.progress-bar` / `.progress-bar-fill`, `.nav-cards` / `.nav-card`, `.page-header`, `.back-link`(Task 3・4でも再利用)

- [ ] **Step 1: デザイン基盤CSSを作成する**

`css/style.css`:

```css
:root {
  --color-bg: #0b1230;
  --color-bg-elevated: #141b3d;
  --color-bg-elevated-2: #1c2450;
  --color-accent: #f0c419;
  --color-accent-soft: #f7dc6f;
  --color-text: #f5f3ea;
  --color-text-muted: #b8bee0;
  --color-border: rgba(240, 196, 25, 0.25);
  --color-danger: #e8735c;
  --radius-lg: 20px;
  --radius-md: 14px;
  --font-base: -apple-system, BlinkMacSystemFont, "Hiragino Sans", "Noto Sans JP", "Yu Gothic", sans-serif;
}

* { box-sizing: border-box; }

body {
  margin: 0;
  background: radial-gradient(circle at 50% -10%, #1c2450 0%, var(--color-bg) 55%);
  color: var(--color-text);
  font-family: var(--font-base);
  min-height: 100vh;
  -webkit-tap-highlight-color: transparent;
}

.page {
  max-width: 480px;
  margin: 0 auto;
  padding: 20px 16px 48px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.hero { text-align: center; padding-top: 12px; }
.hero-eyebrow { color: var(--color-accent); letter-spacing: 0.1em; font-size: 0.8rem; margin: 0 0 8px; }
.hero h1 { margin: 0 0 8px; font-size: 1.6rem; }
.hero-sub { color: var(--color-text-muted); margin: 0; font-size: 0.95rem; }

.card-surface {
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: 18px;
}

.daily-fact { text-align: center; }
.daily-fact-label { color: var(--color-accent); font-size: 0.85rem; margin: 0 0 8px; }
.daily-fact-emoji { font-size: 2rem; margin: 0 0 8px; }
.daily-fact-text { margin: 0; line-height: 1.7; }

.progress-bar {
  background: rgba(255, 255, 255, 0.08);
  border-radius: 999px;
  height: 10px;
  overflow: hidden;
  margin-top: 10px;
}
.progress-bar-fill {
  background: linear-gradient(90deg, var(--color-accent), var(--color-accent-soft));
  height: 100%;
  width: 0%;
  transition: width 0.3s ease;
}

.nav-cards { display: flex; flex-direction: column; gap: 12px; }
.nav-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: 18px;
  text-decoration: none;
  color: var(--color-text);
  min-height: 44px;
}
.nav-card-emoji { font-size: 1.6rem; }
.nav-card-title { font-weight: 700; font-size: 1.05rem; }
.nav-card-desc { color: var(--color-text-muted); font-size: 0.85rem; }

.page-header { display: flex; flex-direction: column; gap: 6px; }
.back-link { color: var(--color-accent); text-decoration: none; font-size: 0.9rem; }
.page-header h1 { margin: 0; font-size: 1.3rem; }

.filter-toggle {
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  color: var(--color-text);
  padding: 12px 14px;
  text-align: left;
  font-size: 0.9rem;
  min-height: 44px;
}

.filter-panel {
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.filter-group-label { margin: 4px 0 0; color: var(--color-text-muted); font-size: 0.8rem; }
.chip-group { display: flex; flex-wrap: wrap; gap: 8px; }
.chip {
  background: var(--color-bg-elevated-2);
  border: 1px solid var(--color-border);
  border-radius: 999px;
  color: var(--color-text);
  padding: 8px 12px;
  font-size: 0.82rem;
  min-height: 36px;
}
.chip-active { background: var(--color-accent); color: #211a04; border-color: var(--color-accent); font-weight: 700; }
.unread-only-label { display: flex; align-items: center; gap: 8px; font-size: 0.9rem; margin-top: 6px; }

.deck-area { display: flex; flex-direction: column; align-items: center; gap: 14px; }
.position-text { color: var(--color-text-muted); font-size: 0.85rem; margin: 0; }

.fact-card {
  width: 100%;
  min-height: 320px;
  perspective: 1200px;
  position: relative;
  transform-style: preserve-3d;
}
.fact-card-face {
  position: absolute;
  inset: 0;
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  padding: 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 10px;
  backface-visibility: hidden;
  transition: transform 0.5s ease;
  cursor: pointer;
  overflow-y: auto;
}
.fact-card-front {
  background: linear-gradient(160deg, var(--color-bg-elevated-2), var(--color-bg-elevated));
  transform: rotateY(0deg);
}
.fact-card-back {
  background: linear-gradient(160deg, #241a4d, var(--color-bg-elevated));
  transform: rotateY(180deg);
  justify-content: space-between;
}
.fact-card.is-flipped .fact-card-front { transform: rotateY(-180deg); }
.fact-card.is-flipped .fact-card-back { transform: rotateY(0deg); }

.fact-card-emoji { font-size: 2.4rem; margin: 0; }
.fact-card-category { margin: 0; font-weight: 700; }
.fact-card-stars { margin: 0; color: var(--color-accent); letter-spacing: 2px; }
.fact-card-hint { margin: 0; color: var(--color-text-muted); font-size: 0.8rem; }
.fact-card-back-category { margin: 0; color: var(--color-accent); font-size: 0.85rem; }
.fact-card-text { margin: 0; line-height: 1.7; font-size: 1rem; }

.favorite-btn {
  background: transparent;
  border: 1px solid var(--color-accent);
  color: var(--color-accent);
  border-radius: 999px;
  padding: 8px 16px;
  font-size: 0.85rem;
  min-height: 40px;
}
.favorite-btn.is-favorite { background: var(--color-accent); color: #211a04; font-weight: 700; }

.deck-nav { display: flex; gap: 12px; width: 100%; }
.nav-btn {
  flex: 1;
  background: var(--color-bg-elevated-2);
  border: 1px solid var(--color-border);
  color: var(--color-text);
  border-radius: var(--radius-md);
  padding: 12px;
  font-size: 0.95rem;
  min-height: 44px;
}

.empty-state { text-align: center; color: var(--color-text-muted); display: flex; flex-direction: column; gap: 10px; }
.text-btn { background: transparent; border: none; color: var(--color-accent); text-decoration: underline; font-size: 0.9rem; min-height: 44px; }

.overall-progress { text-align: center; }
.overall-text { font-size: 1.3rem; font-weight: 700; margin: 6px 0; }

.category-list, .favorite-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 14px; }
.category-row-label { display: flex; justify-content: space-between; font-size: 0.9rem; margin-bottom: 6px; }
.favorite-row {
  background: var(--color-bg-elevated-2);
  border-radius: var(--radius-md);
  padding: 12px;
  font-size: 0.88rem;
  line-height: 1.6;
}
.empty-hint { color: var(--color-text-muted); font-size: 0.85rem; }

.danger-btn {
  background: transparent;
  border: 1px solid var(--color-danger);
  color: var(--color-danger);
  border-radius: var(--radius-md);
  padding: 12px;
  font-size: 0.9rem;
  min-height: 44px;
}

h2 { font-size: 1rem; margin: 0 0 12px; }
```

- [ ] **Step 2: データユーティリティを作成する**

`js/data.js`:

```javascript
let cachedData = null;

export async function loadTriviaData() {
  if (cachedData) return cachedData;
  const res = await fetch('data/disney_trivia.json');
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
```

- [ ] **Step 3: 構文チェック**

Run: `node --input-type=module --check < "C:\Git\DesneyWeb\js\data.js"`
Expected: エラーなし(何も出力されない)

- [ ] **Step 4: 永続化ユーティリティを作成する**

`js/storage.js`:

```javascript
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
```

- [ ] **Step 5: 構文チェック**

Run: `node --input-type=module --check < "C:\Git\DesneyWeb\js\storage.js"`
Expected: エラーなし

- [ ] **Step 6: ハブページのロジックを作成する**

`js/home.js`:

```javascript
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
```

- [ ] **Step 7: ハブページHTMLを作成する**

`index.html`:

```html
<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>ディズニー豆知識カード</title>
  <meta name="theme-color" content="#0b1230">
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <div class="page page-home">
    <header class="hero">
      <p class="hero-eyebrow">✨ WELCOME TO THE PARK ✨</p>
      <h1>ディズニー豆知識カード</h1>
      <p class="hero-sub">待ち時間に、パークがもっと好きになる豆知識を。</p>
    </header>

    <section class="daily-fact card-surface">
      <p class="daily-fact-label">今日の一豆知識</p>
      <p class="daily-fact-emoji" id="daily-fact-emoji">✨</p>
      <p class="daily-fact-text" id="daily-fact-text">読み込み中...</p>
    </section>

    <section class="progress-summary card-surface">
      <p id="progress-text">0 / 187 件読みました</p>
      <div class="progress-bar"><div class="progress-bar-fill" id="progress-bar-fill"></div></div>
    </section>

    <nav class="nav-cards">
      <a class="nav-card" href="cards.html">
        <span class="nav-card-emoji">🃏</span>
        <span class="nav-card-title">カードをめくる</span>
        <span class="nav-card-desc">豆知識カードを読んで集めよう</span>
      </a>
      <a class="nav-card" href="collection.html">
        <span class="nav-card-emoji">📖</span>
        <span class="nav-card-title">図鑑を見る</span>
        <span class="nav-card-desc">集めた豆知識とお気に入りを確認</span>
      </a>
    </nav>
  </div>

  <script type="module" src="js/home.js"></script>
</body>
</html>
```

- [ ] **Step 8: ブラウザで確認する**

Run: `.claude/launch.json` の `disney-trivia` 構成でプレビューサーバーを起動し、`http://localhost:8080/index.html` を開く
Expected: 「今日の一豆知識」に絵文字とテキストが表示される、進捗が「0 / 187 件読みました」、進捗バーが0%、2つの導線カード(カードをめくる/図鑑を見る)が表示される。コンソールにエラーが出ていない

- [ ] **Step 9: コミット**

```bash
git -C "C:\Git\DesneyWeb" add css/style.css js/data.js js/storage.js js/home.js index.html
git -C "C:\Git\DesneyWeb" commit -m "feat: デザイン基盤・データ/永続化ユーティリティ・ハブページを追加"
```

---

### Task 3: カードめくりページ

**Files:**
- Create: `js/cards.js`
- Create: `cards.html`

**Interfaces:**
- Consumes: `loadTriviaData`, `categoryEmoji`, `shuffle`, `difficultyStars`(`js/data.js`)、`isRead`, `markAsRead`, `isFavorite`, `toggleFavorite`(`js/storage.js`)、CSSクラス(Task 2)
- Produces: なし(末端ページ)

- [ ] **Step 1: カードめくりロジックを作成する**

`js/cards.js`:

```javascript
import { loadTriviaData, categoryEmoji, shuffle, difficultyStars } from './data.js';
import { isRead, markAsRead, isFavorite, toggleFavorite } from './storage.js';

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
  [['easy', '★☆☆ かんたん'], ['medium', '★★☆ ふつう'], ['hard', '★★★ マニア']].forEach(([key, label]) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.textContent = label;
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
  return state.facts.filter((f) => {
    if (state.selectedCategories.size > 0 && !state.selectedCategories.has(f.category)) return false;
    if (state.selectedDifficulties.size > 0 && !state.selectedDifficulties.has(f.difficulty)) return false;
    if (state.unreadOnly && isRead(f.id)) return false;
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
    state.unreadOnly = false;
    onFilterChange();
  });
}

async function init() {
  cacheEls();
  const data = await loadTriviaData();
  state.facts = data.facts;
  state.categories = data.categories;
  buildFilterUI();
  bindEvents();
  updateFilterSummary();
  rebuildDeck();
}

init();
```

- [ ] **Step 2: 構文チェック**

Run: `node --input-type=module --check < "C:\Git\DesneyWeb\js\cards.js"`
Expected: エラーなし

- [ ] **Step 3: カードめくりページHTMLを作成する**

`cards.html`:

```html
<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>カードをめくる | ディズニー豆知識カード</title>
  <meta name="theme-color" content="#0b1230">
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <div class="page page-cards">
    <header class="page-header">
      <a class="back-link" href="index.html">← ホーム</a>
      <h1>豆知識カード</h1>
    </header>

    <button type="button" id="filter-toggle" class="filter-toggle">🔍 <span id="filter-summary">すべてのカテゴリ / すべての難易度</span></button>

    <section id="filter-panel" class="filter-panel" hidden>
      <p class="filter-group-label">カテゴリ</p>
      <div id="category-chips" class="chip-group"></div>
      <p class="filter-group-label">難易度</p>
      <div id="difficulty-chips" class="chip-group"></div>
      <label class="unread-only-label">
        <input type="checkbox" id="unread-only">
        未読のみ表示
      </label>
    </section>

    <section id="deck-area" class="deck-area">
      <p id="position-text" class="position-text">0 / 0</p>
      <div id="fact-card" class="fact-card">
        <div class="fact-card-face fact-card-front">
          <p class="fact-card-emoji" id="card-front-emoji">✨</p>
          <p class="fact-card-category" id="card-front-category">カテゴリ</p>
          <p class="fact-card-stars" id="card-front-stars">★☆☆</p>
          <p class="fact-card-hint">タップしてめくる</p>
        </div>
        <div class="fact-card-face fact-card-back">
          <p class="fact-card-back-category" id="card-back-category">カテゴリ</p>
          <p class="fact-card-text" id="card-back-text">豆知識のテキストがここに入ります。</p>
          <button type="button" id="favorite-btn" class="favorite-btn">☆ お気に入りに追加</button>
          <p class="fact-card-hint">タップで次のカードへ</p>
        </div>
      </div>
      <div class="deck-nav">
        <button type="button" id="prev-btn" class="nav-btn">← 前へ</button>
        <button type="button" id="next-btn" class="nav-btn">次へ →</button>
      </div>
    </section>

    <section id="empty-state" class="empty-state" hidden>
      <p>この条件のカードはありません。</p>
      <button type="button" id="clear-unread-only" class="text-btn">未読のみ表示を解除する</button>
    </section>
  </div>

  <script type="module" src="js/cards.js"></script>
</body>
</html>
```

- [ ] **Step 4: ブラウザで確認する**

Run: `http://localhost:8080/cards.html` を開く
Expected: カードが表示され、タップすると裏返って豆知識本文が読める、もう一度タップすると次のカードに進む、「🔍」ボタンでフィルタパネルが開閉する、カテゴリ・難易度チップを選ぶと母数(位置表示の分母)が変わる、★ボタンでお気に入り表示(is-favorite)が切り替わる

- [ ] **Step 5: 既読が記録されることを確認する**

Run: 1枚カードをめくった後、ブラウザのJS実行で `localStorage.getItem('disneyTrivia.readIds')` を確認
Expected: めくったfactの `id` を含むJSON配列文字列が返る

- [ ] **Step 6: コミット**

```bash
git -C "C:\Git\DesneyWeb" add js/cards.js cards.html
git -C "C:\Git\DesneyWeb" commit -m "feat: カードめくりページを追加"
```

---

### Task 4: 図鑑ページ

**Files:**
- Create: `js/collection.js`
- Create: `collection.html`

**Interfaces:**
- Consumes: `loadTriviaData`, `categoryEmoji`(`js/data.js`)、`getReadIds`, `getFavoriteIds`, `resetProgress`(`js/storage.js`)、CSSクラス(Task 2)
- Produces: なし(末端ページ)

- [ ] **Step 1: 図鑑ロジックを作成する**

`js/collection.js`:

```javascript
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
```

- [ ] **Step 2: 構文チェック**

Run: `node --input-type=module --check < "C:\Git\DesneyWeb\js\collection.js"`
Expected: エラーなし

- [ ] **Step 3: 図鑑ページHTMLを作成する**

`collection.html`:

```html
<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>図鑑 | ディズニー豆知識カード</title>
  <meta name="theme-color" content="#0b1230">
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <div class="page page-collection">
    <header class="page-header">
      <a class="back-link" href="index.html">← ホーム</a>
      <h1>豆知識図鑑</h1>
    </header>

    <section class="card-surface overall-progress">
      <p>ぜんたいの進捗</p>
      <p id="overall-text" class="overall-text">0 / 187 件</p>
      <div class="progress-bar"><div class="progress-bar-fill" id="overall-bar-fill"></div></div>
    </section>

    <section class="card-surface">
      <h2>カテゴリ別</h2>
      <ul id="category-list" class="category-list"></ul>
    </section>

    <section class="card-surface">
      <h2>お気に入り</h2>
      <ul id="favorite-list" class="favorite-list"></ul>
      <p id="favorite-empty" class="empty-hint" hidden>まだお気に入りはありません。カードをめくって★をタップしてみましょう。</p>
    </section>

    <button type="button" id="reset-btn" class="danger-btn">進捗をリセット</button>
  </div>

  <script type="module" src="js/collection.js"></script>
</body>
</html>
```

- [ ] **Step 4: ブラウザで確認する**

Run: `http://localhost:8080/collection.html` を開く(Task 3で1件以上カードを読んだ状態で)
Expected: 「ぜんたいの進捗」がTask 3で読んだ件数分反映されている、該当カテゴリの進捗バーが伸びている、お気に入りに追加していればその内容が一覧に出る

- [ ] **Step 5: リセット機能を確認する**

Run: 「進捗をリセット」ボタンをクリックし、確認ダイアログでOKを選ぶ
Expected: ページがリロードされ、進捗が「0 / 187 件」に戻り、お気に入り一覧も空になる

- [ ] **Step 6: コミット**

```bash
git -C "C:\Git\DesneyWeb" add js/collection.js collection.html
git -C "C:\Git\DesneyWeb" commit -m "feat: 図鑑ページを追加"
```

---

### Task 5: PWA対応(アイコン・マニフェスト・Service Worker)

**Files:**
- Create: `scripts/generate_icons.py`
- Create: `icons/icon-192.png`, `icons/icon-512.png`, `icons/apple-touch-icon.png`(生成物)
- Create: `manifest.json`
- Create: `sw.js`
- Create: `js/sw-register.js`
- Modify: `index.html`, `cards.html`, `collection.html`(`<head>` にmanifest/apple-touch-icon、`</body>` 直前にsw-register.jsを追加)

**Interfaces:**
- Consumes: 全ページファイル一覧(Task 1〜4で作成したファイルパス)
- Produces: なし(最終タスクへの前提のみ)

- [ ] **Step 1: アイコン生成スクリプトを作成する**

`scripts/generate_icons.py`:

```python
import math
import os
from PIL import Image, ImageDraw


def draw_star(draw, cx, cy, r_outer, r_inner, points, fill):
    coords = []
    for i in range(points * 2):
        angle = math.pi / points * i - math.pi / 2
        r = r_outer if i % 2 == 0 else r_inner
        coords.append((cx + r * math.cos(angle), cy + r * math.sin(angle)))
    draw.polygon(coords, fill=fill)


def draw_castle(draw, size):
    gold = (240, 196, 25, 255)
    base_y = size * 0.72
    tower_w = size * 0.10
    draw.rectangle([size * 0.42, size * 0.30, size * 0.58, base_y], fill=gold)
    draw.polygon([(size * 0.40, size * 0.30), (size * 0.60, size * 0.30), (size * 0.50, size * 0.16)], fill=gold)
    for cx in (size * 0.26, size * 0.74):
        draw.rectangle([cx - tower_w / 2, size * 0.40, cx + tower_w / 2, base_y], fill=gold)
        draw.polygon([(cx - tower_w / 2 - 4, size * 0.40), (cx + tower_w / 2 + 4, size * 0.40), (cx, size * 0.28)], fill=gold)
    draw.rectangle([size * 0.18, base_y, size * 0.82, size * 0.80], fill=gold)


def generate(size, path):
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    top = (28, 36, 80)
    bottom = (11, 18, 48)
    for y in range(size):
        t = y / size
        r = int(top[0] + (bottom[0] - top[0]) * t)
        g = int(top[1] + (bottom[1] - top[1]) * t)
        b = int(top[2] + (bottom[2] - top[2]) * t)
        draw.line([(0, y), (size, y)], fill=(r, g, b, 255))
    draw_castle(draw, size)
    draw_star(draw, size * 0.22, size * 0.20, size * 0.045, size * 0.02, 5, (247, 220, 111, 255))
    draw_star(draw, size * 0.80, size * 0.16, size * 0.03, size * 0.013, 5, (247, 220, 111, 255))
    draw_star(draw, size * 0.68, size * 0.24, size * 0.02, size * 0.009, 5, (247, 220, 111, 255))
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.convert('RGB').save(path, 'PNG')


if __name__ == '__main__':
    generate(192, 'icons/icon-192.png')
    generate(512, 'icons/icon-512.png')
    generate(180, 'icons/apple-touch-icon.png')
    print('icons generated')
```

- [ ] **Step 2: アイコンを生成する**

```bash
cd "C:\Git\DesneyWeb" && python scripts/generate_icons.py
```

Expected: `icons generated` と表示され、`icons/icon-192.png` `icons/icon-512.png` `icons/apple-touch-icon.png` が作成される

- [ ] **Step 3: マニフェストを作成する**

`manifest.json`:

```json
{
  "name": "ディズニー豆知識カード",
  "short_name": "豆知識カード",
  "description": "ディズニーパークの待ち時間に楽しめる豆知識カード",
  "start_url": "./index.html",
  "scope": "./",
  "display": "standalone",
  "background_color": "#0b1230",
  "theme_color": "#0b1230",
  "lang": "ja",
  "icons": [
    { "src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png" }
  ]
}
```

- [ ] **Step 4: Service Workerを作成する**

`sw.js`:

```javascript
const CACHE_NAME = 'disney-trivia-v1';
const ASSETS = [
  './',
  './index.html',
  './cards.html',
  './collection.html',
  './css/style.css',
  './js/data.js',
  './js/storage.js',
  './js/home.js',
  './js/cards.js',
  './js/collection.js',
  './js/sw-register.js',
  './data/disney_trivia.json',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          return response;
        })
        .catch(() => cached);
    })
  );
});
```

- [ ] **Step 5: Service Worker登録スクリプトを作成する**

`js/sw-register.js`:

```javascript
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.warn('Service worker registration failed:', err);
    });
  });
}
```

- [ ] **Step 6: 構文チェック**

Run: `node --input-type=module --check < "C:\Git\DesneyWeb\js\sw-register.js"`
Expected: エラーなし(`sw.js` はService Worker専用グローバル `self`/`caches` を使うためNodeでの構文チェック対象外とする)

- [ ] **Step 7: 各ページにPWA関連タグを追加する**

`index.html`・`cards.html`・`collection.html` それぞれの `<link rel="stylesheet" href="css/style.css">` の直後に以下を追加:

```html
<link rel="manifest" href="manifest.json">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
```

`index.html`・`cards.html`・`collection.html` それぞれの既存の `<script type="module" src="js/xxx.js"></script>` の直前に以下を追加:

```html
<script type="module" src="js/sw-register.js"></script>
```

- [ ] **Step 8: ブラウザで確認する**

Run: `http://localhost:8080/index.html` を再読み込みし、ブラウザのJS実行で `navigator.serviceWorker.getRegistrations().then(r => console.log(r.length))` を確認
Expected: `1` が返る(Service Workerが登録されている)。`caches.open('disney-trivia-v1').then(c => c.keys()).then(k => console.log(k.length))` で `ASSETS` と同数のキャッシュ済みリクエストがあることを確認

- [ ] **Step 9: オフライン動作を確認する**

Run: DevTools/ネットワークをオフラインに切り替えた状態で `http://localhost:8080/cards.html` を再読み込み
Expected: ページが正常に表示され、カードめくり操作ができる(キャッシュから配信されている)

- [ ] **Step 10: コミット**

```bash
git -C "C:\Git\DesneyWeb" add scripts/generate_icons.py icons/ manifest.json sw.js js/sw-register.js index.html cards.html collection.html
git -C "C:\Git\DesneyWeb" commit -m "feat: PWA対応(アイコン・マニフェスト・Service Worker)を追加"
```

---

### Task 6: GitHubへのデプロイ

**Files:**
- 変更なし(既存ファイルをpushするのみ)

**Interfaces:**
- Consumes: Task 1〜5で作成した全ファイル
- Produces: 公開URL `https://<owner>.github.io/disney-trivia-cards/`

- [ ] **Step 1: デフォルトブランチをmainにリネームする**

```bash
git -C "C:\Git\DesneyWeb" branch -m master main
```

- [ ] **Step 2: 未コミットの変更がないことを確認する**

Run: `git -C "C:\Git\DesneyWeb" status`
Expected: `nothing to commit, working tree clean`

- [ ] **Step 3: GitHubリポジトリを作成してpushする**

```bash
gh repo create disney-trivia-cards --public --source="C:\Git\DesneyWeb" --remote=origin --push
```

Expected: リポジトリが作成され、`main` ブランチがpushされる

- [ ] **Step 4: GitHub Pagesを有効化する**

```bash
OWNER=$(gh api user --jq .login)
gh api repos/$OWNER/disney-trivia-cards/pages -X POST --input - <<'EOF'
{"source":{"branch":"main","path":"/"}}
EOF
```

Expected: 201が返り、Pagesのビルドが開始される(既に有効な場合は409が返ることがあるが、その場合はGitHubのリポジトリ設定画面 Settings > Pages で状態を確認する)

- [ ] **Step 5: 公開URLを確認する**

Run: 1〜2分待ってから `OWNER=$(gh api user --jq .login) && curl -s -o /dev/null -w "%{http_code}" "https://$OWNER.github.io/disney-trivia-cards/"`
Expected: `200`(まだビルド中の場合は404になることがあるため、その際は1分待って再実行する)

- [ ] **Step 6: 実サイトで最終確認する**

Run: 公開URLをBrowserツールで開き、ハブ→カードめくり→図鑑の一連の導線と、スマートフォンサイズ(resize_window preset "mobile")での表示を確認する
Expected: すべて正常に表示・動作し、コンソールエラーがない
