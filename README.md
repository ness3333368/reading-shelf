# 閱讀書櫃 reading-shelf

用 GitHub Pages 發布的讀書筆記網頁：章節、做法、劃線、每日小卡。
心得**不放在這裡**，會用 GitHub API 寫進私人 repo `reading-notes`。

## 檔案
- `index.html`：書櫃首頁
- `book.html?id=<書 id>`：單本書（每日小卡／10 個做法／劃線／章節）
- `books/index.json`：書櫃清單
- `books/<id>.json`：每本書的內容
- `app.js`、`style.css`：共用程式和樣式

## 加一本新書
1. 照 `books/karl-witte.json` 的格式新增 `books/<新id>.json`
2. 在 `books/index.json` 的 `books` 陣列加一筆

## 心得存放
右上角 ⚙︎ 貼上 fine-grained token（只開 `reading-notes` 的 Contents 讀寫權限）。
token 只存在各台電腦的瀏覽器 localStorage，不會進到這個 repo。
