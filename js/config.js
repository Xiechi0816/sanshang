/* ============================================================
   三上照相館 官方網站｜店家設定檔
   改店家資料只需要改這個檔案，其他檔案不用動。
   「[請填入…]」代表還沒定案，網站會自動顯示「待更新」或改走 LINE，
   不會把方括號文字顯示給客人看。
   ============================================================ */

const CONFIG = {
  brandName: "三上照相館",
  address: "高雄市三民區建工路442號",

  /* LINE */
  lineId: "@068tmxne",
  lineMessageBase: "https://line.me/R/oaMessage/@068tmxne/?",
  lineAddUrl: "https://line.me/R/ti/p/@068tmxne",

  /* 洗照片上傳頁（既有系統，獨立運作，官網只放連結）。
     清空的時候，「立即傳照片」會改成開啟 LINE 並帶入訊息，客人一樣找得到店家。 */
  uploadUrl: "https://xiechi0816.github.io/sanshang-photo/",

  /* 電話 */
  landlineDisplay: "07-3838333",
  landlineTel: "tel:073838333",
  mobileDisplay: "0937-074-080",
  mobileTel: "tel:0937074080",

  /* 營業時間。清空的時候，網站顯示「營業時間待更新」。 */
  businessHours: "週一至週六 09:30–19:30（週日公休）",

  googleMapsUrl: "https://www.google.com/maps/dir/?api=1&destination=高雄市三民區建工路442號",

  /* 越南小吃訂餐（既有系統，獨立運作，官網只放連結） */
  food: {
    url: "https://xiechi0816.github.io/lins-kitchen/",
    pickup: "週一至週六 10:00–19:00（週日公休）",
    sameDay: "08:30 前訂，當天可取；之後最快隔天"
  },

  /* 付款說明（顯示在價格旁邊，可以自行修改） */
  paymentNote: "無須線上刷卡。100 張以上需先付訂金 50% 或全付。",

  /* 洗照片多久可以拿（顯示在價目表下方，常見問題也用這兩句） */
  pickupSameDay: "4×6、3×5 總共 50 張以內，當天可取",
  pickupAsk: "超過 50 張或指定時間，由門市人員確認",
  pickupLate: "打烊前一小時內的當天取件，由門市人員確認",

  /* 洗照片價格：4×6 與 3×5 同價，兩種尺寸合併計算張數 */
  pricing: {
    unitPrice: 8,        // 1–99 張，每張
    bulkFrom: 100,       // 滿幾張開始降價
    bulkUnitPrice: 6,    // 100–199 張，每張
    quoteFrom: 200       // 滿幾張改由專人報價
  },

  /* 門市照片。換成真實照片時，用同樣的檔名覆蓋 images/ 裡的檔案，或在這裡改檔名。 */
  images: {
    storeFront: "",                      // 門市外觀照片，例如 "images/store-front.jpg"；空白時不顯示
    photoPrint: "images/photo-print.jpg",
    idPhoto: "images/id-photo.jpg"
  },

  /* 證件照規格圖裡的人像。
     還沒放的時候，規格圖用簡單的人形輪廓標示尺寸。
     放入有授權的真人照片：把檔案存成 images/id-figure.jpg，src 填 "images/id-figure.jpg"，
     再填照片的寬、高（像素），以及頭頂、下巴、臉部中線在照片裡的位置（0–1，例如 0.1 代表 10%）。 */
  idFigure: { src: "", width: 1000, height: 1250, top: 0.092, chin: 0.571, center: 0.5 }
};


/* ============================================================
   23 項服務
   category : 洗照片｜證件照｜禮品生活｜商業印刷｜婚禮節慶（可以放多個）
   scenes   : 急件辦公｜送禮紀念｜婚禮節慶｜開店宣傳
   seasonal : true 會顯示「季節推薦」
   image    : images/products/ 裡的檔名（.webp 可省略；換成自己拍的照片就寫完整檔名，例如 "mug.jpg"）
   big      : true 會在「全部」裡放大顯示（目前 3 項，電腦版剛好排滿，不留空格）
   preview  : true 代表可以放進客人的照片預覽
   ============================================================ */

const SERVICES = [
  /* 沖洗與人像攝影 */
  {
    name: "相片沖洗", image: "photo", big: true, icon: "photo", category: ["洗照片"], scenes: ["送禮紀念"], preview: true,
    description: "手機、相機裡的照片，洗成拿得到的一張。",
    suitable: "日常紀念、旅行、家庭相簿、送給家人",
    prepare: ["原始照片檔", "要洗的尺寸：4×6、3×5 或 A4"],
    confirm: ["每種尺寸的張數", "同一張要洗幾份", "要不要留白邊"]
  },
  {
    name: "各國證件照", image: "idphoto", icon: "id", category: ["證件照"], scenes: ["急件辦公"],
    description: "護照、簽證、身分證與履歷用的大頭照。",
    suitable: "護照、身分證、簽證、報名、求職",
    prepare: ["要申請的證件與國家", "申請單位給的規格說明（如果有）"],
    confirm: ["尺寸與張數", "是否需要電子檔", "之後補洗的需求"]
  },
  {
    name: "寫真", image: "portrait", icon: "camera", category: ["洗照片"], scenes: ["送禮紀念"], preview: true,
    description: "在棚內，好好拍一組自己的照片。",
    suitable: "個人紀念、全家福、情侶、畢業",
    prepare: ["喜歡的風格參考圖", "想穿的服裝"],
    confirm: ["拍攝人數", "可以拍攝的時間", "成品形式與數量"]
  },

  /* 客製禮品與生活 */
  {
    name: "馬克杯", image: "mug", icon: "mug", category: ["禮品生活"], scenes: ["送禮紀念"], preview: true,
    description: "把照片印在每天都會用到的杯子上。",
    suitable: "生日、畢業、同事與家人的小禮物",
    prepare: ["原始圖片", "高解析檔案效果較好"],
    confirm: ["數量", "圖案位置與大小", "是否加文字"]
  },
  {
    name: "抱枕", image: "pillow", icon: "pillow", category: ["禮品生活"], scenes: ["送禮紀念"], preview: true,
    description: "寵物、小孩、全家福，抱得到的照片。",
    suitable: "寵物紀念、居家布置、送禮",
    prepare: ["原始圖片", "主角清楚、解析度高的照片"],
    confirm: ["尺寸", "數量", "單面或雙面"]
  },
  {
    name: "拼圖", image: "puzzle", icon: "puzzle", category: ["禮品生活"], scenes: ["送禮紀念"], preview: true,
    description: "一起拼出來的，是你們自己的照片。",
    suitable: "親子活動、情侶禮物、紀念日",
    prepare: ["原始圖片", "細節多的照片拼起來較有趣"],
    confirm: ["尺寸與片數", "數量", "是否需要裱框"]
  },
  {
    name: "鑰匙圈", image: "keyring", icon: "key", category: ["禮品生活"], scenes: ["送禮紀念"], preview: true,
    description: "小小一張，每天跟著出門。",
    suitable: "隨身紀念、班級與社團小物",
    prepare: ["原始圖片", "主角置中的照片"],
    confirm: ["款式與形狀", "數量", "單面或雙面"]
  },
  {
    name: "手提背包", image: "tote", icon: "bag", category: ["禮品生活"], scenes: ["送禮紀念", "開店宣傳"], preview: true,
    description: "印上圖案或店名，自用、團體都合適。",
    suitable: "社團、活動贈品、日常使用",
    prepare: ["原始圖片或標誌檔", "去背檔效果較好"],
    confirm: ["袋型與尺寸", "印刷位置", "數量"]
  },
  {
    name: "滑鼠墊／滑鼠板", image: "mousepad", icon: "mouse", category: ["禮品生活"], scenes: ["送禮紀念", "急件辦公"], preview: true,
    description: "辦公桌上，看得到想念的那張照片。",
    suitable: "辦公室、公司贈品、個人使用",
    prepare: ["原始圖片", "橫式照片較好構圖"],
    confirm: ["尺寸與厚度", "數量"]
  },
  {
    name: "衣服", image: "shirt", icon: "shirt", category: ["禮品生活"], scenes: ["送禮紀念", "開店宣傳"], preview: true,
    description: "班服、親子裝、活動服，圖案由你決定。",
    suitable: "班級、家庭出遊、店家制服、活動",
    prepare: ["原始圖片或設計檔", "去背檔效果較好"],
    confirm: ["衣服尺寸與件數", "顏色", "印刷位置與大小"]
  },
  {
    name: "相框", image: "frame", icon: "frame", category: ["洗照片", "禮品生活"], scenes: ["送禮紀念", "婚禮節慶"], preview: true,
    description: "照片洗好，配上合適的框再帶回家。",
    suitable: "全家福、畢業照、婚紗照、獎狀",
    prepare: ["照片原始檔，或現成的照片", "想擺放或掛的位置"],
    confirm: ["框的尺寸與款式", "桌上擺放或掛牆"]
  },
  {
    name: "無框畫", image: "canvas", big: true, icon: "canvas", category: ["洗照片", "禮品生活"], scenes: ["送禮紀念", "婚禮節慶"], seasonal: true, preview: true,
    description: "照片直接繃成一幅畫，掛上牆就完成。",
    suitable: "客廳與臥室布置、婚紗照、新居禮物",
    prepare: ["高解析原始檔", "牆面大約的寬度與高度"],
    confirm: ["尺寸", "側邊是否延伸圖案", "數量"]
  },

  /* 學生與商業輸出 */
  {
    name: "名片", image: "card", icon: "card", category: ["商業印刷"], scenes: ["急件辦公", "開店宣傳"],
    description: "第一次見面，遞出去要拿得出手。",
    suitable: "業務、工作室、店家、個人品牌",
    prepare: ["設計檔，或姓名、電話等文字內容", "標誌檔"],
    confirm: ["紙質", "單面或雙面", "數量"]
  },
  {
    name: "海報", image: "poster", icon: "poster", category: ["商業印刷"], scenes: ["開店宣傳", "急件辦公"], preview: true,
    description: "活動、報告、店內公告，一眼看清楚。",
    suitable: "學校報告、活動宣傳、店面張貼",
    prepare: ["設計檔或高解析圖片", "成品尺寸"],
    confirm: ["尺寸", "紙質", "數量"]
  },
  {
    name: "布條", image: "banner", icon: "banner", category: ["商業印刷"], scenes: ["開店宣傳"],
    description: "開幕、活動、慶祝，遠遠就看得到。",
    suitable: "開幕、校園活動、應援、社區公告",
    prepare: ["要放的文字內容", "設計檔（如果有）"],
    confirm: ["長度與高度", "懸掛方式", "數量"]
  },
  {
    name: "帆布", image: "tarp", icon: "tarp", category: ["商業印刷"], scenes: ["開店宣傳"], preview: true,
    description: "戶外看板、菜單與大型背景輸出。",
    suitable: "店面看板、攤位背景、戶外活動",
    prepare: ["設計檔或高解析圖片", "懸掛位置的尺寸"],
    confirm: ["尺寸", "是否需要打孔", "使用地點"]
  },
  {
    name: "影印", image: "copy", icon: "copy", category: ["商業印刷"], scenes: ["急件辦公"],
    description: "文件、講義、報告，拿來就能印。",
    suitable: "學生報告、公司文件、講義",
    prepare: ["紙本或電子檔"],
    confirm: ["黑白或彩色", "紙張尺寸", "份數，單面或雙面"]
  },
  {
    name: "護貝", image: "laminate", icon: "laminate", category: ["商業印刷"], scenes: ["急件辦公"], preview: true,
    description: "證書、菜單、照片，封起來更耐用。",
    suitable: "獎狀、菜單、公告、兒童作品",
    prepare: ["要護貝的紙本", "已裁好的尺寸"],
    confirm: ["尺寸", "數量"]
  },

  /* 節慶與婚禮紙品 */
  {
    name: "桌曆年曆", image: "calendar", big: true, icon: "calendar", category: ["婚禮節慶", "禮品生活"], scenes: ["送禮紀念", "開店宣傳"], seasonal: true, preview: true,
    description: "十二張照片，陪你過完一整年。",
    suitable: "年節送禮、公司贈品、家庭紀念",
    prepare: ["每個月要放的照片", "想標註的日子"],
    confirm: ["桌曆或年曆", "尺寸與頁數", "數量"]
  },
  {
    name: "明信片", image: "postcard", icon: "postcard", category: ["婚禮節慶", "洗照片"], scenes: ["送禮紀念", "開店宣傳"], preview: true,
    description: "自己的照片，寫上自己的話。",
    suitable: "旅行紀念、畢業、活動小物",
    prepare: ["原始圖片", "背面想印的內容"],
    confirm: ["尺寸", "紙質", "款式與張數"]
  },
  {
    name: "喜帖", image: "wedding", icon: "wedding", category: ["婚禮節慶"], scenes: ["婚禮節慶"],
    description: "把好消息，慎重地交到對方手上。",
    suitable: "婚禮、訂婚、宴客",
    prepare: ["婚宴日期、時間與地點", "照片或設計檔"],
    confirm: ["款式與紙質", "是否附信封", "數量"]
  },
  {
    name: "紅包袋", image: "redpacket", icon: "redpacket", category: ["婚禮節慶"], scenes: ["婚禮節慶", "送禮紀念", "開店宣傳"], seasonal: true,
    description: "印上姓氏、店名或專屬圖案。",
    suitable: "過年、婚禮、公司行號",
    prepare: ["要放的文字或標誌", "設計檔（如果有）"],
    confirm: ["尺寸與紙質", "數量"]
  },
  {
    name: "撲克牌", image: "poker", icon: "poker", category: ["婚禮節慶", "禮品生活"], scenes: ["送禮紀念", "婚禮節慶"], preview: true,
    description: "整副牌，都是你們的照片。",
    suitable: "婚禮小物、聚會、班級紀念",
    prepare: ["要放的照片", "牌背想放的圖案"],
    confirm: ["每張不同或同一圖案", "數量"]
  }
];

const CATEGORIES = ["全部", "洗照片", "證件照", "禮品生活", "商業印刷", "婚禮節慶"];
const SCENES = ["急件辦公", "送禮紀念", "婚禮節慶", "開店宣傳"];


/* ============================================================
   證件照指南
   有 source 的項目已對照官方網頁；沒有的只寫常見做法。
   規格會變動，頁面上固定顯示「以官方最新規範為準」。
   ============================================================ */

const ID_NOTICE = "實際規格可能依申請機關當期規定調整，送件前請以官方最新規範為準。";

const ID_GUIDE = [
  {
    tab: "護照／身分證", title: "中華民國護照／身分證",
    frames: [{ label: "護照・身分證", w: 3.5, h: 4.5, headMin: 3.2, headMax: 3.6 }],
    size: "3.5 × 4.5 cm（不含邊框），頭頂到下巴 3.2–3.6 cm",
    background: "白色背景，不能有陰影",
    mistakes: ["鏡片反光，或使用粗框眼鏡", "瀏海或頭髮遮到眼睛", "淺色衣服和白色背景太接近", "修圖、濾鏡或左右相反的自拍照"],
    tips: ["護照需要 6 個月內的照片，身分證需要 2 年內的照片", "不要戴有色隱形眼鏡或瞳孔放大片", "嘴巴自然閉合，看向正前方"],
    source: [
      { text: "外交部領事事務局", url: "https://www.boca.gov.tw/np-16-1.html" },
      { text: "內政部戶政司", url: "https://www.ris.gov.tw/documents/html/5/3/187.html" }
    ]
  },
  {
    tab: "台胞證", title: "台胞證",
    frames: [{ label: "常見尺寸", w: 3.3, h: 4.8 }],
    size: "常見為 3.3 × 4.8 cm，請以送件單位的要求為準",
    background: "常見為白色背景，請先向送件單位確認",
    mistakes: ["拿護照用的照片直接送件，尺寸不同", "鏡片反光", "衣服和背景太接近", "頭髮遮到眉毛或眼睛"],
    tips: ["先向旅行社或送件單位確認紙本或電子檔", "拍照前告訴我們是台胞證要用的", "穿深色、有領子的衣服較清楚"],
    source: []
  },
  {
    tab: "美簽／日韓簽證", title: "美簽／日韓簽證",
    frames: [{ label: "美國", w: 5.1, h: 5.1, headMin: 2.5, headMax: 3.5 }, { label: "日本・韓國常見", w: 3.5, h: 4.5 }],
    size: "美國 5.1 × 5.1 cm（2 × 2 吋）；日本、韓國常見 3.5 × 4.5 cm，依簽證種類確認",
    background: "美國為白色或接近白色的素面背景；日本、韓國以白色背景最常見",
    mistakes: ["美簽照片戴著眼鏡拍", "沿用太久以前的照片", "臉部大小不符合比例", "背景有陰影或紋路"],
    tips: ["美簽需要 6 個月內的照片，並且不戴眼鏡", "線上申請另外需要電子檔，請先告訴我們", "日本、韓國請先確認簽證種類"],
    source: [{ text: "美國國務院簽證照片說明", url: "https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/photos.html" }]
  },
  {
    tab: "履歷・大頭照", title: "履歷與大頭照",
    frames: [{ label: "依用途決定", w: 3.5, h: 4.5 }],
    size: "依公司、學校或報名簡章的要求",
    background: "沒有指定時，素面淺色最好用",
    mistakes: ["用生活照裁切", "衣服和背景太接近", "頭髮遮住臉部輪廓", "鏡片反光"],
    tips: ["帶一件應徵時會穿的上衣", "先想好紙本、電子檔或兩者都要", "有簡章就帶來，現場一起核對"],
    source: []
  }
];


/* ============================================================
   尺寸比例（單位：公分，寬 × 高，橫放）
   ============================================================ */

const SIZES = [
  { id: "3x5", name: "3×5", cm: [12.7, 8.9], label: "8.9 × 12.7 cm", fit: ["小本相簿", "隨身與卡片夾頁", "大量日常紀念"], note: "拿在手上剛好一個手掌大。", photo: "cup" },
  { id: "4x6", name: "4×6", cm: [15.2, 10.2], label: "10.2 × 15.2 cm", fit: ["一般相簿", "桌上小相框", "旅行與家庭照"], note: "最常見的尺寸，相簿和相框最好買。", photo: "peak" },
  { id: "a4", name: "A4", cm: [29.7, 21], label: "21 × 29.7 cm", fit: ["桌上或牆面相框", "全家福、畢業照", "獎狀與作品輸出"], note: "大約是四張 4×6 併在一起。", photo: "sea" },
  { id: "c1", name: "無框畫 30×40", cm: [40, 30], label: "30 × 40 cm", fit: ["書房、走道", "單幅小牆面"], note: "常見比例之一，實際尺寸請詢問門市。", photo: "tree", canvas: true },
  { id: "c2", name: "無框畫 40×60", cm: [60, 40], label: "40 × 60 cm", fit: ["客廳、臥室主牆", "婚紗照、風景照"], note: "和 4×6 照片同樣是 3:2，幾乎不用裁切。", photo: "balloon", canvas: true }
];


/* ============================================================
   常見問題
   還沒定案的答案一律用保守說法，確定後直接改這裡。
   ============================================================ */

const FAQ = [
  { q: "怎麼在線上傳照片？", a: "按「立即傳照片」就會打開上傳頁，不用註冊帳號。選好 4×6 或 3×5 和份數，再加入照片送出；可以分批加，一筆訂單最多 199 張。A4 或 200 張以上，請用 LINE 詢價。" },
  { q: "要先付款嗎？", a: "100 張以上需先付訂金 50% 或全付。想用郵局轉帳，請先在上傳頁送出訂單，拿到訂單編號後再匯款。" },
  { q: "少量也可以客製嗎？", a: "各品項的起做數量不同。把想做的品項和數量傳到 LINE，門市會直接回覆能不能做、怎麼報價。" },
  { q: "怎麼知道照片畫質夠不夠洗大圖？", a: "請傳相機或手機裡的原始檔，不要用通訊軟體傳過的版本。上面的「尺寸比例」可以放進您的照片，直接看每個尺寸大約有多清楚。", link: { text: "檢查我的照片", href: "#sizes" } },
  { q: "可以自備檔案來印影印或海報嗎？", a: "可以先把檔案或設計稿的尺寸、頁數告訴我們。不同檔案格式的處理方式不同，建議先透過 LINE 確認。" },
  { q: "證件照可以只拿電子檔嗎？", a: "請在拍攝前告訴我們需要電子檔、紙本或兩者都要，門市會確認可以提供的方式。" },
  { q: "照片多久可以取件？", a: `${CONFIG.pickupSameDay}；${CONFIG.pickupAsk}。${CONFIG.pickupLate}。A4、其他尺寸和客製商品，請用 LINE 詢問。` }
];
