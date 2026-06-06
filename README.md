# 📖 マイレシピブック

## プロジェクト概要
色々なレシピサイトを超えて、自分だけのお気に入りレシピを保存・管理できるWebアプリケーションです。

## 完成済み機能
- ✅ レシピの追加・編集・削除
- ✅ レシピ詳細表示（材料・手順・個人メモ）
- ✅ お気に入り登録・解除
- ✅ カテゴリ管理（和食・洋食・中華・イタリアン・スイーツ など）
- ✅ タグ管理（時短・簡単・ヘルシー など）
- ✅ カテゴリ・タグによるフィルタリング
- ✅ キーワード検索
- ✅ 並び順変更（新着・タイトル・難易度）
- ✅ 料理画像URLのプレビュー表示
- ✅ レシピ参照元URL・サイト名の保存

## 機能エントリーポイント
| パス | 説明 |
|------|------|
| `GET /` | フロントエンドUI |
| `GET /api/recipes` | レシピ一覧（クエリ: search, category, tag, favorite, sort）|
| `GET /api/recipes/:id` | レシピ詳細（材料・手順含む）|
| `POST /api/recipes` | レシピ作成 |
| `PUT /api/recipes/:id` | レシピ更新 |
| `PATCH /api/recipes/:id/favorite` | お気に入りトグル |
| `DELETE /api/recipes/:id` | レシピ削除 |
| `GET /api/categories` | カテゴリ一覧 |
| `POST /api/categories` | カテゴリ作成 |
| `DELETE /api/categories/:id` | カテゴリ削除 |
| `GET /api/tags` | タグ一覧 |
| `POST /api/tags` | タグ作成 |
| `DELETE /api/tags/:id` | タグ削除 |

## データ設計
### データモデル
- **recipes**: レシピ基本情報（タイトル・説明・画像・難易度・時間・人数・メモ）
- **categories**: カテゴリ（和食・洋食など、カラー付き）
- **tags**: タグ（時短・簡単など）
- **ingredients**: 材料（レシピに紐づく）
- **steps**: 調理手順（レシピに紐づく）
- **recipe_categories**: レシピ-カテゴリ中間テーブル
- **recipe_tags**: レシピ-タグ中間テーブル

### ストレージ
- **Cloudflare D1** (SQLite): 全データの永続化

## 使い方
1. 右上の「新しいレシピ」ボタンからレシピを追加
2. レシピ名・説明・参照URL・材料・手順を入力
3. カテゴリ・タグを選択してレシピを整理
4. ハートボタンでお気に入り登録
5. サイドバーでカテゴリ・タグ・お気に入りでフィルタリング

## 技術スタック
- **フレームワーク**: Hono (TypeScript)
- **デプロイ**: Cloudflare Pages
- **データベース**: Cloudflare D1 (SQLite)
- **UI**: Tailwind CSS (CDN) + Font Awesome
- **ビルドツール**: Vite

## 開発コマンド
```bash
npm run build           # ビルド
npm run db:migrate:local # ローカルDBマイグレーション
npm run db:seed         # シードデータ投入
npm run db:reset        # DBリセット（マイグレーション+シード）
pm2 start ecosystem.config.cjs  # サービス起動
```

## 未実装 / 今後の拡張案
- [ ] レシピの写真アップロード（R2ストレージ）
- [ ] レシピのインポート（URLからスクレイピング）
- [ ] 献立カレンダー機能
- [ ] 買い物リスト生成
- [ ] 料理タイマー機能
- [ ] レシピの共有機能
- [ ] ユーザー認証（複数ユーザー対応）

## デプロイ状況
- **プラットフォーム**: Cloudflare Pages
- **ステータス**: 🔄 ローカル開発中
- **最終更新**: 2026-06-06
