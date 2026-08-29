# ディズニー豆知識カード

ディズニーパークのアトラクション待ち時間に楽しめる豆知識カードサイトです。
カードをめくって豆知識を集めながら、パークをもっと好きになりましょう。

公開URL: https://warewarehautyuujinnda-code.github.io/disney-trivia-cards/

## 使い方

`index.html` をローカルサーバー経由で開くか、上記の公開URL(GitHub Pages)にアクセスしてください。
一度開けばオフラインでも利用できます(ホーム画面に追加すると便利です)。

### ローカルで動かす

ビルド不要の静的サイトなので、リポジトリのルートで簡易サーバーを起動するだけで確認できます。

```bash
python -m http.server 8080
```

起動後、`http://localhost:8080/index.html` を開いてください。
(`.claude/launch.json` はClaude Code上でプレビューする際の設定ファイルです。手動で確認する場合は上記コマンドだけで十分です。)

## データ

`data/disney_trivia.json` に187件の豆知識が17カテゴリに分類されて収録されています。

## 更新する場合

サイトの内容を更新してデプロイし直す際は、`sw.js` の `CACHE_NAME` の値(例: `disney-trivia-v1` → `v2`)を必ず上げること。上げないと、既にアクセス済みの端末はキャッシュされた古い内容を表示し続ける。

アイコン(`icons/`以下)を`scripts/generate_icons.py`で再生成する場合は、事前に Pillow が必要です。

```bash
pip install Pillow
python scripts/generate_icons.py
```
