# 三上照相館 官方網站

純 HTML、CSS、JavaScript，不需要安裝任何東西，也沒有後端。

## 先看看網站

直接用瀏覽器打開 `index.html`。

## 店家資料

店家資料全部在 **`js/config.js`** 最上面的 `CONFIG`。

| 要改什麼 | 欄位 | 現在的狀態 |
|---|---|---|
| 洗照片上傳頁 | `uploadUrl` | 已填，連到現有的上傳頁。清空的話，「立即傳照片」會改開 LINE |
| 營業時間 | `businessHours` | 已填，週一至週六 09:30–19:30，週日公休 |
| 越南小吃訂餐 | `food`（網址、取餐時間、訂購時間） | 已填，連到現有的訂餐網站 |
| 市內電話 | `landlineDisplay`（顯示）、`landlineTel`（撥號） | 已填 |
| 手機 | `mobileDisplay`、`mobileTel` | 已填 |
| LINE ID | `lineId`、`lineMessageBase`、`lineAddUrl` 三個一起改 | 已填 |
| 付款說明 | `paymentNote` | 已填，可自行修改 |
| 取件時間 | `pickupSameDay`、`pickupAsk`、`pickupLate` | 已填，50 張以內當天可取；超過、指定時間，或打烊前一小時內的當天取件由門市確認。常見問題會一起變 |
| 洗照片價格 | `pricing` | 1–99 張 $8、100–199 張 $6、200 張起專人報價 |

電話有兩個欄位：一個是畫面上看到的，一個是按下去撥出的號碼（`tel:` 後面只放數字），兩個都要改。

改價格後，價目表會跟著變。

## 換成店裡的照片

用**同樣的檔名**覆蓋 `images/` 裡的檔案，或在 `js/config.js` 的 `images` 改檔名。

| 檔案 | 放什麼 | 建議尺寸 |
|---|---|---|
| `photo-print.jpg` | 沖印機、製作中或成品 | 1200 × 900 |
| `id-photo.jpg` | 棚內拍攝證件照 | 1200 × 900 |
| 門市外觀 | 放進 `images/`，再把檔名填到 `images.storeFront`，網頁才會出現 | 1600 × 1000 |

每張建議壓到 300 KB 以下。

目前所有商品圖、樣品照和客廳場景，都是為這個網站製作的示意圖，不是網路圖片，也不是店內實拍。

### 證件照的真人照片

現在規格圖用簡單的人形輪廓標示尺寸。有授權的真人照片（正面、白底）之後：

1. 存成 `images/id-figure.jpg`。
2. 在 `js/config.js` 的 `idFigure` 填 `src`、照片寬高，以及頭頂、下巴、臉部中線的位置（0–1）。

照片請用店裡經過本人書面同意的，或圖庫買來、授權可以用在商業網站的。

## 修改 23 項服務

在 `js/config.js` 的 `SERVICES`，每一項長這樣：

```js
{
  name: "馬克杯",
  image: "mug",                    // images/products/mug.webp；換成實拍就寫 "mug.jpg"
  category: ["禮品生活"],          // 第一層篩選
  scenes: ["送禮紀念"],            // 第二層情境
  seasonal: true,                  // 顯示「季節推薦」，不要就刪掉這行
  description: "…",
  suitable: "…",
  prepare: ["…"],
  confirm: ["…"]
}
```

`big: true` 會放大顯示。現在放大 3 項，電腦版剛好排滿；增減品項後可能會出現空格，再調整放大哪一項。

首頁按鈕寫著「23 項」、段落標題寫著「23 種」。增減品項後，請在 `index.html` 搜尋 `23` 一起修改。

證件照說明在 `ID_GUIDE`，尺寸比例在 `SIZES`，常見問題在 `FAQ`，都在同一個檔案。

## 和現有系統的關係

官網只放連結，沒有接收訂單，也不會碰到任何後台：

| 按鈕 | 連到哪裡 | 訂單由誰處理 |
|---|---|---|
| 立即傳照片 | `sanshang-photo` 上傳頁（另開分頁） | 現有上傳系統 |
| 看菜單、線上訂餐 | `lins-kitchen` 訂餐網站（另開分頁） | 現有訂餐系統 |
| LINE 詢價、詢問商品、加入 LINE | 官方帳號 @068tmxne | 現有 LINE 客服 |

所以官網更新或下架，都不影響上傳頁、訂餐網站和 LINE。

這個資料夾是公開的，**不要放任何密碼、金鑰或 token**。

官網上寫的「4×6 和 3×5、一筆最多 199 張、100 張以上先付訂金 50% 或全付」是照上傳頁的規則。上傳頁改規則時，官網的 `index.html` 和 `js/config.js` 也要一起改。

## 更新網站

網址：https://xiechi0816.github.io/sanshang/

由 GitHub Pages 從 `main` 分支的最外層發布。修改檔案並推送到 `main`，約一兩分鐘後網站就會更新。

- 改完先在自己的電腦打開 `index.html` 看一次，再推送。
- 更新後逐一點過：立即傳照片、線上訂餐、LINE、電話、地圖。只看頁面有沒有打開，不要真的送出訂單。
- 要退回上一版，用 `git revert` 還原該次修改再推送。
- 要先下架，到 **Settings → Pages** 把發布來源關掉。
- 換網址時，`index.html` 開頭的 `canonical`、`og:url`、`og:image` 三個完整網址要一起改。

## 檔案說明

```
index.html          頁面內容
css/style.css       樣式
js/config.js        店家資料、價格、服務、常見問題（平常只改這個）
js/app.js           互動功能
js/story.js         開場動畫（照片飄浮、排好、裝袋）
js/story-photos.js  開場用的九張示意照片
js/preview.js       把客人的照片放到商品上（選了照片才會載入）
js/preview/         各商品的合成資料
images/             圖片（food.webp 來自訂餐網站自己的照片）
```

## 客人的照片會去哪裡

「用您的照片看成品」和「用自己的照片試看」只在客人自己的瀏覽器裡處理，程式沒有任何上傳動作。重新整理頁面就會清空。

## 換顏色

全站顏色集中在 `css/style.css` 最上面的 `:root`。`--green` 是主色，`--sun` 是重點色，`--sage` 是淡灰綠底色。
