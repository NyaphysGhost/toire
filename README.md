# トイレマップ - 公衆トイレ検索Webアプリ

現在地から近くの公衆トイレを検索し、Google Mapsでルート案内するシンプルなWebアプリケーションです。

![トイレマップ](https://img.shields.io/badge/status-ready-green)

## 機能

- 現在地の自動取得
- 近くの公衆トイレを検索（半径1km以内）
- Google Maps上に視覚的に表示
- トイレまでの距離を計算
- 徒歩ルート案内（所要時間・距離を表示）
- レスポンシブデザイン（スマートフォン対応）

## セットアップ

### 1. Google Maps API キーの取得

このアプリを使用するには、Google Maps Platform APIキーが必要です。

1. [Google Cloud Console](https://console.cloud.google.com/) にアクセス
2. 新しいプロジェクトを作成（または既存のプロジェクトを選択）
3. 「APIとサービス」→「ライブラリ」から以下のAPIを有効化：
   - Maps JavaScript API
   - Places API
   - Directions API
4. 「APIとサービス」→「認証情報」でAPIキーを作成
5. APIキーの制限を設定（推奨）：
   - アプリケーションの制限: HTTPリファラー
   - APIの制限: Maps JavaScript API、Places API、Directions API

### 2. APIキーの設定

`app.js` ファイルの以下の部分を編集し、`YOUR_API_KEY` を取得したAPIキーに置き換えてください：

```javascript
script.src = `https://maps.googleapis.com/maps/api/js?key=YOUR_API_KEY&libraries=places&language=ja`;
```

### 3. アプリケーションの起動

このアプリは静的なWebアプリケーションのため、Webサーバーで公開するだけで動作します。

#### 方法1: ローカル開発サーバーを使用（推奨）

```bash
# Python 3を使用する場合
python -m http.server 8000

# Node.jsのhttp-serverを使用する場合
npx http-server -p 8000
```

ブラウザで `http://localhost:8000` にアクセスしてください。

#### 方法2: 直接HTMLファイルを開く

`index.html` をブラウザで直接開くこともできますが、位置情報の取得にはHTTPS接続が推奨されるため、ローカル開発サーバーの使用をお勧めします。

## 使い方

1. アプリを開くと、東京駅を中心としたマップが表示されます
2. 「現在地から公衆トイレを探す」ボタンをクリック
3. ブラウザの位置情報使用許可ダイアログで「許可」を選択
4. 近くの公衆トイレがマップ上にマーカーで表示されます
5. マーカーまたは下部のリストをクリックすると詳細情報が表示されます
6. 「ここへのルートを表示」ボタンで徒歩ルートが表示されます

## 技術スタック

- HTML5
- CSS3（グラデーション、レスポンシブデザイン）
- JavaScript（ES6+）
- Google Maps JavaScript API
- Google Places API
- Google Directions API
- Geolocation API

## ファイル構成

```
toire/
├── index.html      # メインHTMLファイル
├── style.css       # スタイルシート
├── app.js          # アプリケーションロジック
└── README.md       # このファイル
```

## ブラウザ対応

- Chrome（推奨）
- Firefox
- Safari
- Edge

位置情報機能を使用するため、HTTPS接続またはlocalhostでの使用を推奨します。

## 制限事項

- Google Maps APIの無料枠: 月間28,000リクエストまで無料
- 検索範囲: 現在地から半径1km以内
- Places APIの検索結果は最大60件まで

## トラブルシューティング

### 位置情報が取得できない

- ブラウザの位置情報許可設定を確認してください
- HTTPSまたはlocalhostで接続していることを確認してください

### トイレが見つからない

- 検索範囲を広げたい場合は、`app.js`の`radius`パラメータを変更してください（現在は1000m）
- 地域によってはOpenStreetMapやその他のデータソースの併用も検討してください

### Google Maps APIエラー

- APIキーが正しく設定されているか確認してください
- 必要なAPIが有効化されているか確認してください
- ブラウザのコンソールでエラーメッセージを確認してください

## カスタマイズ

### 検索範囲の変更

`app.js`の`searchNearbyToilets()`関数内の`radius`を変更：

```javascript
const request = {
    location: app.userLocation,
    radius: 2000, // 2km以内に変更
    keyword: keyword,
    language: 'ja'
};
```

### 検索キーワードの追加

`app.js`の`keywords`配列にキーワードを追加：

```javascript
const keywords = ['トイレ', '公衆トイレ', 'toilet', 'restroom', '公園', 'park', 'あなたのキーワード'];
```

## ライセンス

MIT License

## 貢献

プルリクエストを歓迎します！バグ報告や機能提案は Issue でお願いします。

## 注意事項

- このアプリはGoogle Maps Platform APIを使用しているため、利用規約を遵守してください
- APIキーは公開リポジトリにコミットしないようにご注意ください
- 商用利用の場合は、Google Maps Platformの料金体系を確認してください
