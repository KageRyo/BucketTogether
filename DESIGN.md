# 設計系統

這份文件說明 BucketTogether 的畫面規則。產品原則和用詞見 [PRODUCT.md](PRODUCT.md)。

樣式以 [Tocas UI](https://tocas-ui.com/) 5.0.2 為底，在 `src/app/layout.tsx` 從 CDN 載入。專案自己的樣式都在 `src/styles/globals.css`。

## 色彩

| 用途 | 色碼 | 變數 |
| --- | --- | --- |
| 主色：主要按鈕、品牌名稱、編輯框 | `#147d43` | `--app-primary` |
| 主色滑過 | `#106537` | 尚無變數 |
| 頁面背景 | `#f8f9fa` | `--app-bg` |
| 文字 | `#183327` | `--app-text` |
| 分隔線 | `#d8e2dc` | `--app-border` |
| 輸入框外框 | `#9dad9f` | 尚無變數 |
| 鍵盤焦點 | `#2968b2` | 尚無變數 |

- 白字配主色的對比是 5.19:1，文字配頁面背景是 12.92:1，都符合 WCAG AA。
- 焦點框刻意用藍色，和綠色按鈕分得開。不要移除 `:focus-visible` 的外框。
- LINE、Discord、Google 登入按鈕使用各平台的顏色，只能用在登入和綁定。
- 目前只有淺色主題。

### 分類顏色

八個預設色在 `src/app/(dashboard)/lists/new/page.tsx`：

`#ef4444`、`#f97316`、`#eab308`、`#22c55e`、`#06b6d4`、`#3b82f6`、`#8b5cf6`、`#ec4899`

它們和白色的對比只有 1.92 到 4.23，**不能拿來當文字顏色**。只用在小圓點或色塊，旁邊一定要有分類名稱。

## 字體

`'Noto Sans TC', system-ui, sans-serif`。專案沒有載入網頁字型，使用者沒安裝 Noto Sans TC 時會改用系統字體。版面不能依賴固定字寬。

標題和小字沿用 Tocas 的 `ts-header` 與 `is-small`、`is-large`、`is-huge`。內文行高 1.7。

## 間距與圓角

- 間距用 `0.25rem` 的倍數，常用 `0.75rem`、`1rem`、`1.5rem`。
- 直向排列用 `app-stack`，一排按鈕用 `app-actions`，不要另外寫 flex。
- 圓角：輸入框 `0.35rem`，導覽項目 `0.4rem`，編輯框 `0.5rem`。

## 元件

- **按鈕：** 一個區塊只放一個 `is-primary`。次要動作用 `is-outlined`，刪除類用 `is-negative is-outlined`。
- **登入按鈕：** 用 `is-line`、`is-discord`、`is-google`。
- **輸入框：** 用 `app-field`，並附上看得見的標籤，不能只靠 placeholder。
- **單選選項：** 需要說明文字時，把 `app-choice` 放在 `app-choices` 的 `fieldset` 裡，保留原生單選鈕，方向鍵才能切換。
- **編輯目標：** 用 `app-editor` 和綠色粗框，讓人看出正在編輯哪一項。
- **完成的目標：** 同時用勾選和刪除線表示，不只靠顏色。
- **狀態訊息：** 加上 `role="status"`，螢幕報讀器才讀得到。

## 手機與動態效果

- 寬度 768px 以下，側邊欄移到上方，多欄改成單欄。
- 手機輸入框字級至少 16px，避免 iOS 自動放大畫面。
- 系統開啟「減少動態效果」時，關閉所有動畫和轉場。

## 寫新畫面時

1. 先用 Tocas 的 class 和現有的 `app-*` class。
2. 顏色用 CSS 變數，不直接寫色碼。會重複使用的顏色先加進 `:root`。
3. 不新增 `style=`。只有分類顏色這類執行時才知道的值可以例外。
4. 用鍵盤走一遍，再檢查 390px 寬度。

## 已知落差

這些是目前程式的狀況，不是範例：

- 首頁圖示使用 `--ts-primary-500`，也就是 Tocas 的藍色，不是品牌綠色。
- `src/` 裡有 98 處 `style=`，多數是間距和排列，可以逐步換成 class。
- `src/components/ui` 的 `Button` 和 `Card` 沒有任何地方引用，頁面都直接寫 `ts-button`。要改用或刪除還沒決定，在那之前照現有頁面的寫法。
- 輸入框外框和白底的對比是 2.36:1，低於 WCAG 對控制項建議的 3:1。
- 主要按鈕保留了 Tocas 的深色外框，和主色不一致。
