# ディズニー豆知識カード ウェブサイト 設計書

- 作成日: 2026-08-28
- ステータス: レビュー待ち

## 概要

ディズニーパーク来訪時、アトラクションの待ち時間に楽しめる豆知識(トリビア)ウェブサイトを作る。
データソースは `disney_trivia.json`(187件の豆知識、17カテゴリ、難易度easy/medium/hard付き、日本語)。
出題形式はクイズ(正誤判定)ではなく、カードをめくって豆知識を読む「収集ゲーム」形式とする。
GitHub Pagesで公開し、PWA化してオフラインでも閲覧できるようにする。

## ゴール

- ハブページから「カードめくり」「図鑑(進捗確認)」の2つの体験に導線を張る
- カテゴリ・難易度・未読のみ、で絞り込んでカードをシャッフル表示し、タップでめくって読める
- 読んだ豆知識・お気に入りはブラウザに保存され、次回訪問時も引き継がれる
- 一度開けば、パーク内で電波が弱い状況でもオフラインで動作する(PWA)
- スマートフォンでの片手操作を前提にしたモバイルファーストなUI
- ビルド不要でGitHub Pagesにそのままデプロイできる

## 非ゴール(スコープ外)

- クイズ形式(正誤判定・4択・スコアリング)は今回作らない
- アトラクション個別のタグ付け(元データはカテゴリ単位までのため)
- ダークモード/ライトモード切り替え(1つの夜城テーマに統一)
- 多言語対応(元データが日本語のみのため日本語UIのみ)
- ユーザーアカウント・サーバー同期(端末内のlocalStorageのみ)
- バッジ/実績システムなどの複雑なゲーミフィケーション(進捗率の可視化のみに留める)

## データモデル

`data/disney_trivia.json`(既存の `disney_trivia.json` をこのパスに移動)をそのまま利用する。

```
meta: { title, description, language, totalFacts }
categories: [{ id, name }]  // 17件
facts: [{ id, category, difficulty: "easy"|"medium"|"hard", fact }]  // 187件
```

追加の加工は行わない(質問文・選択肢の生成は非ゴールのため不要)。

## サイト構成

3ページ構成、いずれもビルド不要の静的HTML(バニラJS)。

### `index.html`(ハブページ)

- 今日の一豆知識: ローカル日付から決定的に選ばれた1件を表示(日替わり、`日通算日番号 % facts.length`)
- 進捗サマリー: 既読数 / 187 の全体表示
- 「カードをめくる」→ `cards.html`、「図鑑を見る」→ `collection.html` への導線カード

### `cards.html`(カードめくりモード・メイン体験)

- フィルターUI: カテゴリ(17種+すべて/複数選択可)、難易度(easy/medium/hard、複数選択可)、「未読のみ」トグル
- フィルター条件に一致するfactをFisher-Yatesでシャッフルし、順番に表示
- カードはタップで裏返る: 表 = カテゴリ名バッジ + 難易度(★の数) + 「タップしてめくる」、裏 = 豆知識本文 + お気に入りボタン(★、ON/OFFを自由に切り替え可能)
- カードを一度めくったfactは既読としてlocalStorageに記録(永続、取り消し不可)
- 「前へ/次へ」ボタンで移動。現在の絞り込み内での位置(例: 12/45)を表示
- 絞り込み結果が0件の場合(例: 未読のみ×既読済みカテゴリ)は、その旨のメッセージと「未読のみを解除」導線を表示

### `collection.html`(図鑑・進捗確認)

- カテゴリ別の既読数/全体数を進捗バーで表示(17カテゴリ分)
- 全体の既読率
- お気に入り登録したfact一覧(タップで内容を表示)
- 「進捗をリセット」ボタン(確認ダイアログ付き。既読・お気に入りを全消去)

## データ永続化(localStorage)

- `disneyTrivia.readIds`: 既読fact idの配列(JSON文字列として保存)
- `disneyTrivia.favoriteIds`: お気に入りfact idの配列(同上)
- 読み書きは try/catch でラップし、失敗時(プライベートブラウジング等)は機能を無効化するが画面は壊さない

## オフライン対応(PWA)

- `manifest.json`: name/short_name/icons(192/512)/theme_color/background_color/display=standalone/start_url・アイコンパスはすべて相対パス
- `sw.js`: Cache Storage APIでアプリシェル(html/css/js)と `data/disney_trivia.json` をキャッシュ。キャッシュ名にバージョン番号を持たせ、更新時に旧キャッシュを破棄するシンプルなcache-first戦略
- 外部フォント(Google Fonts等)は使わずシステムフォントスタックのみを使用する。オフライン時に外部リソースが読めず崩れるのを避けるため
- iOS向けに `apple-touch-icon.png`(180x180)をリンクタグで指定(iOS SafariはWeb App Manifestのicons配列を読まないため)
- アイコンはPython(Pillow)でシンプルな図形(城のシルエット+星)から生成する。公式ロゴ・キャラクターは使用しない

## ビジュアルデザイン

- テーマ: 夜の城×星空。紺(#0b1230系)をベースに、ゴールド(#f0c419系)をアクセントに使う配色
- カテゴリごとに絵文字アイコンを割り当てて視覚的に区別する(例: 🐭ミッキー、👑プリンセス、🎢アトラクション 等、17カテゴリ分)
- モバイルファースト。タップ領域は最小44px以上を確保し、行列でスマートフォンを片手操作する前提のレイアウトにする
- 屋外の明るい環境でも読めるよう、背景とテキストのコントラストを十分に取る

## ファイル構成

```
DesneyWeb/
├── index.html
├── cards.html
├── collection.html
├── css/
│   └── style.css
├── js/
│   ├── storage.js       # localStorage読み書き(既読/お気に入り)
│   ├── data.js           # JSON取得・カテゴリ絵文字マップ・共通ユーティリティ
│   ├── home.js            # index.html用
│   ├── cards.js            # cards.html用(フィルタ・シャッフル・めくり)
│   ├── collection.js        # collection.html用(進捗集計・リセット)
│   └── sw-register.js        # 各ページ共通のService Worker登録
├── data/
│   └── disney_trivia.json
├── icons/
│   ├── icon-192.png
│   ├── icon-512.png
│   └── apple-touch-icon.png
├── manifest.json
├── sw.js
├── .gitignore
├── README.md
└── docs/superpowers/specs/2026-08-28-disney-trivia-cards-design.md
```

## デプロイ

- ローカルのデフォルトブランチ名(現状 `master`)を `main` にリネームしてから初回コミットする(GitHub標準に合わせるため)
- `gh repo create disney-trivia-cards --public --source=. --remote=origin --push` でリポジトリ作成とpushを行う
- `gh api -X POST repos/{owner}/disney-trivia-cards/pages -f "source[branch]=main" -f "source[path]=/"` でGitHub Pagesを有効化する(`main`ブランチ・ルートディレクトリ配信)
- 無料プランのためリポジトリは public になる(内容は豆知識データのみで機微情報なし)
- 全ての内部リンク・アセット参照は相対パスにする(GitHub Pagesのプロジェクトサイトは `/リポジトリ名/` 配下で配信されるため)

## テスト方針

自動テストは設けない(ビルドなしの小規模静的サイトのため)。実装後にブラウザで以下を手動確認する:

- ハブ→カードめくり→図鑑の一連の導線
- フィルタ(カテゴリ/難易度/未読のみ)の絞り込み結果
- カードを読むと既読になり、図鑑の進捗に反映される
- お気に入り登録/解除が図鑑に反映される
- 進捗リセットが正しく動作する
- モバイル画面サイズでの表示・タップ操作
- Service Workerが登録され、オフラインでも再読み込みできる
