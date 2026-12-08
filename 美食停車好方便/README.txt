美食停車好方便 — Vercel 部署說明

1. 把這個資料夾裡「所有檔案」上傳到一個 GitHub 儲存庫（api 資料夾也要）。
2. 到 vercel.com 用 GitHub 登入 → Add New → Project → 選這個儲存庫 → Framework Preset 選 Other → Deploy。
3. 專案 Settings → Environment Variables 新增：
     TDX_ID      = 你的 TDX Client Id
     TDX_SECRET  = 你的 TDX Client Secret
   存好後到 Deployments → 最新一筆右邊「⋯」→ Redeploy。
4. 打開 https://你的專案.vercel.app ，到「找車位 → 即時空位 → 中繼站設定」按「測試連線」。
   中繼站網址欄位留空即可（會自動使用本網站的 /api/tdx）。

注意：金鑰只填在 Vercel 的環境變數，不要寫進任何檔案或上傳到 GitHub。
