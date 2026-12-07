# 閱讀書櫃 reading-shelf

用 GitHub Pages 發布的讀書筆記網頁：章節、做法、劃線、每日小卡。
目前只放閱讀內容，沒有心得表單。（app.js 裡保留了寫入私人 repo `reading-notes` 的程式，之後要開再接回來。）

## 檔案
- `index.html`：書櫃首頁
- `book.html?id=<書 id>`：單本書（每日小卡／10 個做法／劃線／章節）
- `books/index.json`：書櫃清單
- `books/<id>.json`：每本書的內容
- `app.js`、`style.css`：共用程式和樣式

## 加一本新書
1. 照 `books/karl-witte.json` 的格式新增 `books/<新id>.json`
2. 在 `books/index.json` 的 `books` 陣列加一筆

