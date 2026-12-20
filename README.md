# 小工具與遊戲（Toolbox and Games）

專為 **iPhone 與 iPad** 設計的**離線優先 PWA（網頁 App）**專案。無外部相依套件、免建置流程，可直接部署至 GitHub Pages，並透過 Safari「加入主畫面」安裝成獨立全螢幕 App。

## 專案特色
- **離線可用**：內建 Service Worker（`sw.js`）與 Stale-While-Revalidate 快取策略，斷網或飛航模式也能秒開使用。
- **相對路徑架構**：所有資源皆使用 `./` 相對路徑，同時相容本機預覽與 GitHub Pages 子路徑（`/toolbox-and-games/`）。
- **iPhone / iPad 最佳化**：支援 Safe Area 瀏海與底部手勢條避讓、觸控最小熱區與主畫面 PNG 圖示。
- **本機資料備份／還原**：內建 `localStorage` 命名空間封裝與 JSON 匯出／匯入工具。
- **模組化擴充**：未來新增小工具或小遊戲，只需於 `src/registry.js` 註冊即可出現在主頁。

## 已收錄模組
- **🔮 塔羅牌占卜**（`src/apps/tarot/`）：完整 22 張大阿爾克那原創燙金 SVG 卡面、4 種牌陣（每日一牌／時間之流／感情關係／抉擇十字）、洗牌動畫與 3D 翻牌、Web Audio 音效、正逆位深度解讀與綜合總結、22 張牌義圖鑑（含抽牌統計）、本機占卜紀錄與摘要複製。

## 目錄結構
```text
toolbox-and-games/
├── .github/workflows/deploy-pages.yml   # GitHub Pages 自動部署流程
├── .nojekyll                            # 關閉 Jekyll 處理
├── icons/                               # SVG 與 PNG App 圖示
├── src/
│   ├── apps/tarot/                      # 塔羅牌占卜模組（牌組、SVG 卡面、音效、介面）
│   ├── core/
│   │   ├── pwa.js                       # Service Worker 註冊與更新提示
│   │   └── storage.js                   # 本機儲存與備份還原
│   ├── main.js                          # 主頁渲染、分類篩選與路由
│   └── registry.js                      # 小工具／小遊戲模組註冊表
├── styles/main.css                      # 深色玻璃風格與觸控版面
├── tools/                               # 獨立小工具保留目錄
├── games/                               # 獨立小遊戲保留目錄
├── index.html                           # 應用程式入口
├── manifest.webmanifest                 # PWA 安裝設定檔
└── sw.js                                # 離線快取 Service Worker
```

## 本機預覽
```bash
python3 -m http.server 8000
```
開啟 `http://localhost:8000` 即可預覽。若要測試手機區網連線，手機與 Mac 連同一 Wi-Fi 後改用 `http://<Mac區網IP>:8000`（完整離線 Service Worker 需在 HTTPS 環境啟用）。

## 啟用 GitHub Pages 自動部署
1. 推送程式碼至 `main` 分支。
2. 前往 GitHub Repository 的 **Settings → Pages**。
3. 在 **Build and deployment → Source** 選擇 **GitHub Actions**。
4. 等待 Actions 完成後，即可在 `https://chris0658pj.github.io/toolbox-and-games/` 開啟。

## 安裝到 iPhone / iPad
1. 用 **Safari** 開啟部署後的 HTTPS 網址。
2. 點選下方（或右上角）的 **分享** 按鈕 → **加入主畫面**。
3. 之後直接從主畫面啟動即可全螢幕離線使用。
