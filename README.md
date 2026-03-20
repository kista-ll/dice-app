# 🎲 Dice Web App

ブラウザで動作するシンプルなサイコロアプリです。
サイコロの個数と面数を自由に選択して振ることができます。

---

## 🚀 デモ

（GitHub Pages のURLをここに貼る）

---

## 📦 機能

* サイコロ数：1〜10個
* 面数：6〜12面
* 各サイコロの出目表示
* 合計値表示
* 高品質な乱数生成（`crypto.getRandomValues()` 使用）

---

## 🖥️ 画面イメージ

* サイコロ数と面数を選択
* 「振る」ボタンで実行
* 出目と合計が表示される

---

## 🛠️ 技術構成

* HTML
* CSS
* JavaScript（Vanilla）
* 乱数：`crypto.getRandomValues()`

---

## 📁 ディレクトリ構成

```
.
├── index.html
├── style.css
└── script.js
```

---

## ▶️ 使い方

1. リポジトリをクローン

```
git clone https://github.com/your-username/dice-app.git
```

2. フォルダに移動

```
cd dice-app
```

3. `index.html` をブラウザで開く

---

## 🌐 公開方法（GitHub Pages）

1. Settings → Pages を開く
2. Source を `Deploy from a branch` に設定
3. Branch を `main / (root)` に設定
4. Save

数分後に以下のURLで公開されます

```
https://your-username.github.io/dice-app/
```

---

## 📌 今後の拡張案

* 出目履歴の保存
* アニメーション（サイコロ転がり）
* 3D表現（Three.js）
* プリセット（1d6 / 2d6 など）
* ダークモード

---

## 📄 ライセンス

MIT
