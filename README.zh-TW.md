# BucketTogether

[English](README.md)

BucketTogether 是給情侶、朋友與小團體一起規劃、分類並完成共同目標的清單應用。

![BucketTogether 的清單頁：右上角顯示完成 40%，下方是新增目標的表單、篩選選項，以及標有分類、優先級和期限的目標](docs/images/list-overview.png)

![建立清單頁：選擇「旅行願望」範本後，下方列出會加入的 3 個分類和 9 個目標](docs/images/list-templates.png)

網站在 <https://bucket.kageryo.coderyo.com>，目前只開放 Our Little World 的帳號登入。LINE、Discord、Google 登入的程式已經完成，填好憑證就能開放。

在本機開發時，資料寫入 `.data/bucket-together.json`；正式環境使用 Supabase PostgreSQL。

## 已完成功能

- 本機帳號密碼登入供開發測試；正式管理員使用 OAuth 登入。
- 從 Our Little World 直接登入，同一間小屋的兩個人自動共用一份清單。
- LINE、Discord、Google OAuth，透過設定頁主動綁定登入方式，不依 Email 自動合併。
- 清單建立、查看、設定、刪除。建立時可以從空白開始，或選擇情侶、旅行、美食、年度目標範本，送出前就能預覽分類和目標。
- 擁有權轉交給已加入的成員，原擁有者保留編輯權限。
- 完整清單 JSON／CSV 匯出，排除成員及邀請資訊，詳見 [匯出格式](docs/list-export.md)。
- 新增、修改、刪除分類和目標，並設定優先級、到期日，查看完成進度。
- 狀態與分類組合篩選，依期限、優先級或最近更新排序，詳見 [檢視方式](docs/item-views.md)。
- 七天有效、單次使用且可撤銷的邀請連結；保留舊邀請的接受／拒絕與成員管理。
- 完整編輯目標，每 15 秒更新及版本衝突提示，保留尚未儲存的草稿。
- 刪除帳號、刪除擁有的清單、匿名化其他清單的貢獻，並使舊 session 失效。
- PostgreSQL 交易、跨實例速率限制、版本化 migrations 與健康檢查。
- `owner` / `editor` / `viewer` 權限檢查，API 不依賴前端隱藏按鈕來限制操作。平台管理員沒加入清單就看不到內容。
- 本機 JSON 原子寫入、兩種 repository 共用的行為測試，以及 GitHub Actions 驗證。

## 快速開始

建議 Node.js 22，最低 20.19。

```bash
npm ci
cp .env.example .env.local
npm run dev
```

開啟 <http://localhost:3000>，再用下列本機帳號登入：

| 用途       | Email                | 密碼         | 平台角色 |
| ---------- | -------------------- | ------------ | -------- |
| 管理員     | `admin@bucket.local` | `Admin123!`  | `admin`  |
| 清單擁有者 | `alex@bucket.local`  | `Tester123!` | `user`   |
| 邀請測試   | `jamie@bucket.local` | `Tester123!` | `user`   |

這些是開發用種子帳號，不得用於正式環境。要重置本機資料，停止開發伺服器後刪除 `.data/bucket-together.json`，下次請求會自動重建種子資料。

## 驗證指令

```bash
npm run lint
npm run type-check
npm test
npm run build
```

PostgreSQL 整合測試需依 [本機開發](docs/local-development.md) 設定 `TEST_DATABASE_URL`；未設定時會跳過。

Push 到 `main` 前必須全數通過，也可一次執行：

```bash
npm run check
```

## 正式環境

採 Vercel＋Supabase，先設定 `.env.example` 裡至少一種登入方式、資料庫及公開政策資訊，執行 `npm run db:migrate` 與 `npm run config:check`。正式環境禁止本機 JSON、開發種子帳號及停用 TLS。完整程序見 [部署文件](docs/deployment.md)。

## 文件

以下文件是英文。

- [產品方向與用詞](PRODUCT.md)
- [設計系統](DESIGN.md)
- [安全政策與漏洞回報](SECURITY.md)
- [架構與權限](docs/architecture.md)
- [本機開發](docs/local-development.md)
- [正式部署、備份與還原](docs/deployment.md)
- [貢獻與 Conventional Commits](CONTRIBUTING.md)

## License

[MIT](LICENSE)
