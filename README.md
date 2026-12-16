# FGO 手持ちサーヴァント管理サービス — フロントエンド（Next.js）

Fate/Grand Order（FGO）の手持ちキャラクターを登録・管理できる Web サービスのフロントエンドです。
バックエンドは [fgo-api](https://github.com/kei295/fgo-api)（Laravel）です。
技術選定の理由・工夫した点・苦労した点は、[fgo-api の README](https://github.com/kei295/fgo-api#技術選定の理由) にまとめています。

**アプリ**: https://fgo-web.vercel.app

## FGO（Fate/Grand Order）とは

歴史や神話の英雄「サーヴァント」を集めて育成し、パーティを組んで戦うスマートフォン向け RPG です。
サーヴァントは400騎以上おり、レベルやスキルの育成、固有の必殺技「宝具」、親密度（絆）を上げると手に入る装備「絆礼装」といった要素があります。

## スクリーンショット

| サーヴァント一覧 | 手持ちのみ表示と絆礼装 |
|---|---|
| ![サーヴァント一覧](docs/images/servants.png) | ![手持ちのみ表示と、手持ちに対応する絆礼装の一覧](docs/images/servants-owned.png) |
| クラス・レアリティ・名前で絞り込み、カードから手持ちに登録・登録解除できます | 手持ちのサーヴァントだけに絞り込み、対応する絆礼装を画面下部に一覧表示します |

| 所持サーヴァント一覧 | サーヴァント詳細 |
|---|---|
| ![所持サーヴァント一覧](docs/images/my-servants.png) | ![サーヴァント詳細](docs/images/detail.png) |
| 登録済みのサーヴァントと、その絆礼装をカード形式で表示します | 霊基再臨ごとのイラスト・宝具・絆礼装を表示し、育成状況を編集できます |

## 主な機能

- **サーヴァント一覧**（`/servants`）: 全サーヴァントを、クラス・レアリティ・名前（日本語・英語）で絞り込めます。
  カードから手持ちへの登録と登録解除ができ、「手持ちのみ表示」で所持済みだけに絞れます。
  画面下部には、手持ちのサーヴァントに対応する絆礼装を一覧で表示します。
- **所持サーヴァント一覧**（`/my-servants`）: 登録済みのサーヴァントと、その絆礼装をカード形式で表示します。
- **サーヴァント詳細**（`/servants/[id]`）: 霊基再臨の段階ごとのイラスト、宝具・クラス・属性・レアリティ・絆礼装を表示します。
  所持しているサーヴァントは、育成状況（レベル・スキル・宝具レベル・絆レベル）を編集できます。
- **認証**: 新規登録・ログイン・ログアウト・パスワードリセット

## 技術スタック

| 分類 | 技術 |
|---|---|
| フレームワーク | Next.js 16（App Router）/ React 19 |
| 言語 | TypeScript |
| スタイル | Tailwind CSS 4 |
| 認証 | Laravel Sanctum の SPA 認証（Cookie ベース） |
| 外部 API | [Atlas Academy API](https://api.atlasacademy.io)（FGO のゲームデータ、JP） |
| デプロイ | Vercel |

## システム構成

```mermaid
flowchart LR
    Browser[ブラウザ] -->|/backend/*| Next[Next.js<br/>Vercel]
    Browser -->|/api/atlas/*| Next
    Next -->|rewrite で中継| API[Laravel API<br/>Railway]
    Next -->|Route Handlers<br/>1日キャッシュ| Atlas[Atlas Academy API]
```

データの取得先は2つあります。

| 取得先 | 経路 | 用途 |
|---|---|---|
| Laravel API | ブラウザ → `/backend/*` → rewrite で Railway へ中継（`next.config.ts`） | 認証、手持ちサーヴァントの登録・削除・育成状況の更新 |
| Atlas Academy API | ブラウザ → Route Handlers（`src/app/api/atlas/`）→ Atlas Academy | サーヴァント一覧・詳細の表示用データ（日本語名、イラストなど） |

Vercel と Railway はドメインが異なるため、ブラウザから API を直接呼ぶと Sanctum の Cookie が
サードパーティ Cookie として扱われてしまいます。そこで、ブラウザからは同じオリジンの `/backend/*` だけを呼び、
Next.js の rewrite で API へ中継しています。こうすることで、セッション Cookie と XSRF-TOKEN Cookie を
このサイトの Cookie として扱えます。

## ディレクトリ構成

```
src/
├── app/
│   ├── api/atlas/servants/          # Atlas Academy API を呼ぶ Route Handlers（一覧・詳細）
│   ├── servants/                    # サーヴァント一覧
│   ├── servants/[id]/               # サーヴァント詳細・育成状況の編集
│   ├── my-servants/                 # 所持サーヴァント一覧
│   ├── login/ register/ forgot-password/ reset-password/
│   └── page.tsx                     # ランディングページ
├── components/app-header.tsx        # ログイン後のヘッダー
└── lib/
    ├── api.ts                       # Laravel API クライアント（CSRF Cookie の取得・送信）
    ├── atlas.ts                     # 表示用の型・クラス／属性のラベル
    └── atlas-server.ts              # Route Handlers 用の Atlas Academy 取得処理
```

## ローカル環境での起動

必要なもの: Node.js 20 以上。先に [fgo-api](https://github.com/kei295/fgo-api) を `http://localhost:8000` で起動しておいてください。

```bash
git clone https://github.com/kei295/fgo-web.git
cd fgo-web
npm install
cp .env.example .env.local
npm run dev
```

http://localhost:3000 を開くと利用できます。

| 環境変数 | 説明 |
|---|---|
| `API_PROXY_TARGET` | Laravel API の URL（`/backend/*` の中継先）。ビルド時に読まれるため、Vercel で変更したときは再デプロイが必要です |

## スクリプト

```bash
npm run dev     # 開発サーバー
npm run build   # 本番ビルド
npm run lint    # ESLint
```

## デプロイ

Vercel と GitHub を連携しており、`main` ブランチに push すると自動でデプロイされます。
本番の `API_PROXY_TARGET` には Railway の API の URL を設定しています。

## データの出典

サーヴァントのデータと画像は [Atlas Academy](https://atlasacademy.io) の API を利用しています。
本サービスは個人のポートフォリオで、TYPE-MOON / FGO PROJECT とは関係ありません。
