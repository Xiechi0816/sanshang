# 三上富祥照相館 官方網站

網址：https://xiechi0816.github.io/sanshang/

純 HTML、CSS、JavaScript，不需要安裝任何東西，也沒有後端。直接用瀏覽器打開 `index.html` 就能看。

這個資料夾是公開的，**不要放任何密碼、金鑰或 token**，也不要放客人的照片、姓名、電話。

## 平常會改的檔案

| 要改什麼 | 檔案 |
|---|---|
| 地址、電話、LINE、營業時間、價格、付款與取件說明 | `js/config.js` 最上面的 `CONFIG` |
| 服務項目 | `js/config.js` 的 `SERVICES`、`js/content.js` 的 `SERVICE_MORE` |
| 證件照規格、洗照片教學、場合、常見問題、怎麼來 | `js/content.js` |
| 過年休息日期（一年改一次，國定假日照常營業） | `js/config.js` 的 `closed` |
| 店裡的影片 | `video/film.mp4`（電腦，1080p）、`video/film-phone.mp4`（手機，720p），封面 `images/film/` 兩張，標題和說明在 `index.html` 的 `#film` |

- 電話有兩個欄位：一個是畫面上看到的，一個是按下去撥出的號碼，兩個都要改。
- 價格、營業時間、服務項數也寫在 `index.html` 開頭給搜尋引擎看的文字裡，要一起改。
- 換影片時兩支都要換，並換成新檔名（`index.html` 的 `#film` 裡 `href` 和 `data-phone` 跟著改），客人才不會看到舊的。影片要 H.264、開頭帶 faststart，一支不要超過 50 MB。
- 改過 `css/` 或 `js/` 的檔案後，把 `index.html` 裡那個檔名後面的 `?v=…` 換成別的字，客人才會馬上拿到新檔。
- 換網址時，`index.html` 開頭的 `canonical`、`og:url`、`og:image`、下方 `application/ld+json` 裡的網址，以及 `404.html`、`sitemap.xml` 都要一起改。

## 和現有系統的關係

官網只放連結，沒有接收照片或訂單，也不會碰到任何後台：

| 按鈕 | 連到哪裡 | 由誰處理 |
|---|---|---|
| 上傳照片 | `sanshang-photo` 上傳頁（另開分頁） | 現有上傳系統 |
| 訂小吃 | `lins-kitchen` 訂餐網站（另開分頁） | 現有訂餐系統 |
| LINE | 官方帳號 @068tmxne | 現有 LINE 客服 |

官網更新或下架，都不影響上傳頁、訂餐網站和 LINE。
上傳頁改了規則（尺寸、張數上限、訂金）時，官網的文字也要一起改。

## 更新與退回

由 GitHub Pages 從 `main` 分支的最外層提供。推送到 `main` 後約一兩分鐘更新。

- 更新後逐一點過：上傳照片、訂小吃、LINE、電話、地圖。只看頁面有沒有打開，不要真的送出訂單。
- 要退回上一版，用 `git revert` 還原該次修改再推送。

## 圖片

- 商品圖與場景圖是示意，情境照片來自授權圖庫，來源寫在網頁最下面的「照片來源」。
- 相片袋是店裡實物拍的，小吃的菜色照片來自訂餐網站。
- `images/hero.webp`、`images/samples/`、`js/preview/` 等是前一版用的檔案，現在的頁面沒有用到。
