# 在 GitHub 部署歌荒救星雲端策展

GitHub Actions 會安裝 Node.js 和 Wrangler、跑測試，再部署到原有的 Cloudflare Worker。完成後，Chrome／Edge 側欄 v0.6.0 選「雲端」即可使用。

## 第一次設定

1. 到 [Cloudflare Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages)，選擇擁有 `a33024503.workers.dev` 的帳號。從頁面或帳號資訊複製 **Account ID**，接著在帳號 API Tokens 建立 **Edit Cloudflare Workers** 範本的 API Token，帳號範圍選同一個帳號。
2. 在 [GitHub Actions Secrets](https://github.com/eee111111111111111111111/indie-music-savior/settings/secrets/actions) 分別新增 `CLOUDFLARE_ACCOUNT_ID` 和 `CLOUDFLARE_API_TOKEN`。選 **New repository secret**，分別將帳號 ID 和權杖貼進對應欄位。
3. 在 Cloudflare 選 **indie-music-savior → Settings → Variables and Secrets**。確認有名為 `GROQ_API_KEY` 的 **Secret**。如果尚未設定，新增一筆 Secret，填入你原本測試成功的 Groq 金鑰。Groq 金鑰留在 Cloudflare，GitHub 只需要前一步的兩項憑證。

## 部署

新版後端和 `.github/workflows/deploy-curator.yml` 必須已經合入 GitHub 的 `main` 分支。如果原 Worker 仍啟用 Cloudflare 的 Git 自動部署，可以在 Cloudflare 的 **Settings → Builds** 關閉該 Worker 的自動建置，之後統一用 GitHub Actions 手動部署。

1. 開啟 [GitHub Actions](https://github.com/eee111111111111111111111/indie-music-savior/actions)，點左側 **Deploy AI Curator**。
2. 點 **Run workflow**、分支選 **main**，再按一次 **Run workflow**。
3. 點進這次紀錄。看到綠色勾勾及 **Cloud AI curation passed**，代表雲端以一組測試情境向 Groq 取得三段短文。
4. 回到側欄，建立 3～12 首的情境歌單，展開「查看策展說明與視覺卡」，切成「雲端」並點「生成 AI 策展短文」。首次跳權限時選允許。

| 卡住的位置 | 檢查項目 |
|---|---|
| GitHub 沒顯示 Run workflow | 確認部署檔已合入預設分支，GitHub Actions 已啟用，帳號有寫入權限 |
| Verify target Cloudflare account | 核對兩個 GitHub Secret 指向同一個 Cloudflare 帳號，其子網域為 `a33024503` |
| Verify live AI curation 回傳 503 | 檢查 Cloudflare Worker 的 `GROQ_API_KEY` 和策展限流綁定 |
| Verify live AI curation 回傳 429 | 等一段時間再重試。Groq 或 Worker 的用量已達速率上限 |

預設網址是 `https://indie-music-savior.a33024503.workers.dev`。使用這個網址時，側欄 v0.6.0 可繼續使用。
