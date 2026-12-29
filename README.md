# 小遊戲與小工具（Standalone Apps）

每個小遊戲與小工具皆為**完全獨立、可單獨安裝與離線運作的 PWA（網頁 App）**，各自擁有專屬網址、主畫面圖示、`manifest.webmanifest` 與獨立快取範圍的 `sw.js`。沒有綁在一起的工具集外殼，可以只把自己想要的 App 加入手機或 iPad 主畫面。

## 已上架的獨立 App

### 小遊戲（Games）
| App | 說明 | 獨立網址 |
| --- | --- | --- |
| **🔮 塔羅牌占卜** | 22 張大阿爾克那原創燙金 SVG 卡面、4 種牌陣、洗牌與 3D 翻牌、Web Audio 音效、正逆位深度解讀、圖鑑與本機紀錄 | `https://chris0658pj.github.io/toolbox-and-games/games/tarot/` |
| **🐋 深空寄生巨鯨母艦** | 暗黑寫實硬科幻活體母艦養成 PWA：五大部位即時觸摸互動、紅外熱像與彗星水冰控溫照護、320m 幼鯨蛻變至 8.4km 古神、五大器官與基因突變、活體孵化與離線軌道遠征 | `https://chris0658pj.github.io/toolbox-and-games/games/void-leviathan/` |

### 小工具（Tools）
| App | 說明 | 獨立網址 |
| --- | --- | --- |
| **🪙 金錢卦・六爻卜卦** | 墨金東方禪意風、手機搖一搖＋點擊擲幣起卦、64 卦離線排盤（本卦／互卦／變卦／動爻）與一鍵跳轉 ChatGPT／Gemini／系統分享（iOS 捷徑）解卦 | `https://chris0658pj.github.io/toolbox-and-games/tools/iching/` |
| **🧪 實驗室庫存管家** | 前台即時領用（含 Undo 防誤觸）、後台品項增修與補貨盤點、溫層／分類篩選、低庫存警示與待補貨清單、異動流水帳與 Excel CSV 匯出（純離線＋預留雲端同步介面） | `https://chris0658pj.github.io/toolbox-and-games/tools/lab-inventory/` |
| **🧬 抗體用量管家** | 抗體專用離線 PWA：前台多階快扣 µL（−1/−5/−10）＋自訂量與 Undo、宿主／廠牌／貨號／批號／適用實驗稀釋比／分子量／偶聯標記、4 語切換、必選使用人與 Google Sheets 同步／每晚 23:00 備份 | `https://chris0658pj.github.io/toolbox-and-games/tools/antibody-tracker/` |
| **🗂️ 名單建檔與 Excel 匯出** | 純本機離線名單輸入（雙分頁、支援本機拍照／上傳護照 MRZ 與台灣身分證 OCR＋智慧貼上自動分欄），含身分證男女檢核提示、後四碼隱私遮罩與一鍵匯出標準 `.xlsx` | `https://chris0658pj.github.io/toolbox-and-games/tools/member-roster/` |
| **🐦 爸爸的野鳥圖鑑** | 長輩友善純離線 PWA：收錄中華鳥會《2026 臺灣鳥類名錄》完整 703 種台灣野鳥（含 32 種台灣特有種進度條）、純 JS EXIF 自動解析、三款質感浮水印圖卡即時預覽與高畫質匯出、IndexedDB 個人生涯圖鑑與 JSON 備份 | `https://chris0658pj.github.io/toolbox-and-games/tools/bird-atlas/` |
| **🎲 3D 骰子工坊** | 3D 實體物理擲骰 PWA：支援 D4–D100 多面體與 1–12 顆同擲、6 款骰子材質造型與 3 種桌面即時換裝、手機搖一搖即時搖骰盅物理、Web Audio 材質音效與震動回饋、鎖定特定骰子重擲、TRPG 修正值與 D20 優勢／劣勢、歷史紀錄 | `https://chris0658pj.github.io/toolbox-and-games/tools/dice-studio/` |

> 根目錄 `https://chris0658pj.github.io/toolbox-and-games/` 僅作為輕量書籤目錄頁，方便快速點進各個獨立 App；點進去後再用 Safari「分享 → 加入主畫面」單獨安裝。

## 目錄結構
```text
toolbox-and-games/
├── .github/workflows/deploy-pages.yml   # GitHub Pages 自動部署流程
├── .nojekyll                            # 關閉 Jekyll 處理
├── index.html                           # 輕量目錄頁（非 App 外殼）
├── sw.js                                # 舊版根目錄 SW 自動退休清理腳本
├── games/
│   ├── README.md
│   └── tarot/                           # 獨立 PWA：塔羅牌占卜
│       ├── index.html
│       ├── manifest.webmanifest
│       ├── sw.js                        # 獨立快取前綴 tarot-standalone-*
│       ├── styles.css
│       ├── app.js
│       ├── deck.js
│       ├── artwork.js
│       ├── sound.js
│       ├── storage.js
│       ├── pwa.js
│       └── icons/
└── tools/
    ├── README.md
    ├── iching/                          # 獨立 PWA：金錢卦・六爻卜卦
    ├── lab-inventory/                   # 獨立 PWA：實驗室庫存管家
    │   ├── index.html
    │   ├── manifest.webmanifest
    │   ├── sw.js                        # 獨立快取前綴 lab-inventory-standalone-*
    │   ├── styles.css
    │   ├── app.js
    │   ├── data.js
    │   ├── storage.js
    │   ├── pwa.js
    │   └── icons/
    ├── antibody-tracker/                # 獨立 PWA：抗體用量管家
    │   ├── index.html
    │   ├── manifest.webmanifest
    │   ├── sw.js                        # 獨立快取前綴 antibody-tracker-standalone-*
    │   ├── styles.css
    │   ├── app.js
    │   ├── i18n.js
    │   ├── data.js
    │   ├── storage.js
    │   ├── pwa.js
    │   ├── cloud/                       # Google Sheets 即時同步與每晚 23:00 備份
    │   └── icons/
    ├── member-roster/                   # 獨立 PWA：名單建檔與 Excel 匯出
    │   ├── index.html
    │   ├── manifest.webmanifest
    │   ├── sw.js                        # 獨立快取前綴 member-roster-standalone-*
    │   ├── styles.css
    │   ├── app.js
    │   ├── validators.js
    │   ├── parser.js
    │   ├── ocr.js
    │   ├── xlsx.js
    │   ├── storage.js
    │   ├── pwa.js
    │   └── icons/
    ├── bird-atlas/                      # 獨立 PWA：爸爸的野鳥圖鑑（台灣 703 種）
    │   ├── index.html
    │   ├── manifest.webmanifest
    │   ├── sw.js                        # 獨立快取前綴 bird-atlas-standalone-*
    │   ├── styles.css
    │   ├── app.js
    │   ├── birds-data.js
    │   ├── exif.js
    │   ├── canvas.js
    │   ├── storage.js
    │   ├── pwa.js
    │   └── icons/
    └── dice-studio/                     # 獨立 PWA：3D 骰子工坊（D4–D100 + 手機搖一搖）
        ├── index.html
        ├── manifest.webmanifest
        ├── sw.js                        # 獨立快取前綴 dice-studio-standalone-*
        ├── assets/
        └── icons/
```

## 新增獨立 App 慣例
1. 在 `games/<name>/` 或 `tools/<name>/` 建立完全自給自足的資料夾（不可跨資料夾 `import ../../`）。
2. 所有內部資源一律使用 `./` 相對路徑，並在該資料夾放置專屬的 `manifest.webmanifest`、`icons/` 與 `sw.js`。
3. 每個獨立 App 的 `sw.js` **必須**使用專屬快取前綴（例如 `<name>-standalone-v1`），啟用時僅清除自己前綴的舊快取，避免誤刪同網域下其他獨立 App 的離線資料。
4. 在根目錄 `index.html` 與對應的 `README.md` 補上連結即可。

## 本機預覽
```bash
python3 -m http.server 8000
```
- 目錄頁：`http://localhost:8000/`
- 塔羅牌占卜：`http://localhost:8000/games/tarot/`
