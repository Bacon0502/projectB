# LinkNest 網址整合系統（前端展示版）

使用原生 HTML、CSS 與 JavaScript 開發，資料與介面邏輯分離，登入與資料服務以瀏覽器端模擬。

## 本機啟動

建議以本機 HTTP 伺服器開啟（ES modules 與 Web Crypto 需要安全來源或 localhost）：

```powershell
py -m http.server 8000
```

接著瀏覽 `http://localhost:8000`。

## 已完成

- 模擬 Google 帳號登入、個人網址和分類管理
- 中央 Portal、中央 eeClass 快速入口，網址另開新分頁
- 搜尋、最愛、排序、CSV 匯出
- 客戶端加密帳密保管庫、復原碼及閒置上鎖
- 響應式桌面與行動版介面

## 前端展示版限制

目前登入與資料儲存在同一瀏覽器的 localStorage，僅支援同瀏覽器分頁間的本機同步，不會跨裝置同步。登入畫面是模擬服務，不會驗證 Google 帳號；尚未串接 Firebase Authentication、Firestore 或外部 AI API。請勿在此展示版輸入真實帳密。

