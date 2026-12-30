
let token = localStorage.getItem('tk777_token') || '';
let tkUserNoticeTimer=null,tkUserNoticeSeeded=false,tkUserNoticeSeen=new Set();
let me = null, categories = [], games = [];
let homeBanners = [], homeBannerTimer = null;
let promotionBanners = [];
let supportSettings = {telegram_username:'',telegram_image_url:''};
const DEFAULT_DEPOSIT_CONTENT = {"fields":{"pageTitle":"Deposit","numberLabel":"NUMBER · COPY ONLY","copyButton":"Copy","numberNotice":"সেন্ড মানি করুন এই নাম্বারে।","paymentTitle":"পেমেন্ট পদ্ধতি","amountLabel":"পরিমাণ","amountPlaceholder":"Amount লিখুন","referenceLabel":"Transaction ID (BDT)","referencePlaceholder":"Transaction ID লিখুন","referenceHint":"ID লিখুন।","submitButton":"Submit Request","historyTitle":"আমার Requests","loadingText":"লোড হচ্ছে…","backButton":"Member Center","chooseMethodError":"আগে একটি পেমেন্ট পদ্ধতি সিলেক্ট করুন।","amountError":"সঠিক Amount লিখুন।","referenceError":"একটি Transaction ID লিখুন।","successMessage":"Request জমা হয়েছে। ২ মিনিটের মধ্যে ব্যালেন্স যোগ হবে ।","emptyHistory":"এখনো কোনো Request নেই","historyDemoSuffix":"(BDT)","statusPending":"Pending","statusAccepted":"Accepted","statusCancelled":"Cancelled","currencyPrefix":"৳"},"categories":[]};
let depositContent = DEFAULT_DEPOSIT_CONTENT;
const DEFAULT_DEPOSIT_PAGE_SETTINGS = {"pageTitle":"Deposit","methodTitle":"Deposit Method","channelTitle":"Payment Channel","amountTitle":"Deposit Amounts","amountPlaceholder":"100 - 50,000","depositInfo":"Deposit Info: 24/24","nextLabel":"Next","minAmount":100,"maxAmount":50000,"amounts":[100,300,500,1000,2000,3000,5000,10000,15000,20000,30000,50000],"methods":[{"id":"Nagad Send Money","title":"NAGAD SEND MONEY","short":"NAGAD","kind":"nagad","logoUrl":"","guideUrl":"","channels":["M SEND MONEY - নগদ পেমেন্ট চ্যানেল","A9 SEND MONEY- নগদ পেমেন্ট চ্যানেল","TF SEND MONEY- নগদ পেমেন্ট চ্যানেল"]},{"id":"Nagad VIP Cash Out","title":"NAGAD VIP CASH OUT","short":"NAGAD","kind":"nagad","logoUrl":"","guideUrl":"","channels":["G CASH OUT - নগদ পেমেন্ট চ্যানেল","SR CASH OUT - নগদ পেমেন্ট চ্যানেল"]},{"id":"bKash VIP Cash Out","title":"BKASH VIP CASH OUT","short":"BKASH","kind":"bkash","logoUrl":"","guideUrl":"","channels":["G CASH OUT - বিকাশ পেমেন্ট চ্যানেল"]},{"id":"bKash Send Money","title":"BKASH SEND MONEY","short":"BKASH","kind":"bkash","logoUrl":"","guideUrl":"","channels":["M SEND MONEY - বিকাশ পেমেন্ট চ্যানেল","A9 SEND MONEY- নগদ পেমেন্ট চ্যানেল","TF SEND MONEY- নগদ পেমেন্ট চ্যানেল"]},{"id":"Rocket Send Money","title":"ROCKET SEND MONEY","short":"ROCKET","kind":"rocket","logoUrl":"","guideUrl":"","channels":["SEND MONEY - রকেট পেমেন্ট চ্যানেল"]},{"id":"Rocket VIP Cash Out","title":"ROCKET VIP CASH OUT","short":"ROCKET","kind":"rocket","logoUrl":"","guideUrl":"","channels":["CASH OUT - রকেট পেমেন্ট চ্যানেল"]},{"id":"USDT-TRC20","title":"USDT-TRC20","short":"USDT","kind":"usdt","logoUrl":"","guideUrl":"","channels":["USDT TRC20 - CHANNEL 01"]}],"numbers":{"bkash":[],"nagad":[],"rocket":[]}};
let depositPageSettings = JSON.parse(JSON.stringify(DEFAULT_DEPOSIT_PAGE_SETTINGS));
let depositBonusSettings = {enabled:false,offers:[]};
let depositBonusUsage = {};
const DEFAULT_WITHDRAW_CONTENT = {"fields":{"pageTitle":" Withdrawal","safetyNote":"শুধু নগদমূল্যহীন Virtual Coin-এর Demo Request। বিকাশ/নগদ/রকেট।","methodTitle":"পদ্ধতি নির্বাচন করুন","methodBkash":"bKash","methodNagad":"Nagad","methodRocket":"Rocket","demoBadge":"BDT","demoIdsHint":"বিকাশ বা নগদ নির্বাচন করলে পরিচিতি দেখাবে।","demoIdsLabel":"শুধু পরিচিতি:","noDemoIds":" সমস্যা হলে টেলিগ্রামে যোগাযোগ করুন।","amountLabel":" পরিমাণ","amountPlaceholder":"কত টাকা উইথড্র করতে চান","balanceLabel":"বর্তমান ব্যালেন্স:","coinSuffix":"Coin","submitButton":"Submit Demo Withdrawal","historyTitle":"আমার Withdrawal Requests","loadingText":"লোড হচ্ছে…","emptyHistory":"এখনো কোনো Request নেই","recordTitle":"Withdrawal Record","emptyRecord":"কোনো Withdrawal Record নেই","backButton":"Member Center","chooseMethodError":"বিকাশ, নগদ অথবা রকেট নির্বাচন করুন।","amountError":"সঠিক কয়েনের পরিমাণ লিখুন।","balanceError":"আপনার ব্যালেন্সে পর্যাপ্ত ব্যালেন্স নেই।","successMessage":"উইথড্র রিকুয়েষ্ট জমা দেয়া হয়েছে, সার্ভার গতি ঠিক থাকলে ২-৩ মিনিটের মধ্যেই পাবেন।","statusPending":"Pending","statusApproved":"Approved","statusRejected":"Rejected","historyCoinSuffix":"Virtual Coin","refreshPopupText":"Transfer To Main Wallet"}};
let withdrawContent = DEFAULT_WITHDRAW_CONTENT;
function withdrawText(key){return String((withdrawContent.fields||{})[key] ?? (DEFAULT_WITHDRAW_CONTENT.fields||{})[key] ?? '');}
function depositText(key){return String((depositContent.fields||{})[key] ?? (DEFAULT_DEPOSIT_CONTENT.fields||{})[key] ?? '');}
function depositExtraCategories(){return (Array.isArray(depositContent.categories)?depositContent.categories:[]).map(c=>'<div class="card"><h3>'+esc(c.title||'')+'</h3><p>'+esc(c.text||'')+'</p></div>').join('');}
let demoPaymentImages = {bkash:'',nagad:'',rocket:''};
let withdrawButtonImages = {bkash:'',nagad:'',rocket:''};
let demoMethodNumbers = {bkash:'12345678912',nagad:'55555555555',rocket:'33333333333'};
let withdrawDemoIds = {bkash:['BKASH-01'],nagad:['NAGAD-01'],rocket:['ROCKET-01']};
let slotDisplayImages = {}, slotDisplayHidden = [];
let isPlayingGame = false;
let crashTimer = null;
let crashGameId = null;
let crashPollBusy = false;
let crashPhase = 'countdown';
let crashHistoryData = [];
let crashVisualFrame = null;
let crashVisualValue = 1;
let crashVisualSegment = null;
let crashVisualUpdatedAt = 0;
let crashVisualStartMs = null;
let crashServerClockOffset = 0;
let crashVisualCrashMultiplier = null;
let aviatorCrowdSession = null;
let aviatorFeedTimer = null, aviatorFeedBusy = false;
let aviatorFeedMode = 'all', aviatorFeedPeriod = 'day', aviatorFeedSort = 'huge', aviatorFeedSessionId = null;
let aviatorSimRoundId = null, aviatorSimRoundBets = [];
let aviatorFeedLastRealBets = [], aviatorFeedLastTotal = 0, aviatorFeedHasLoaded = false, aviatorSimLastRenderedCount = -1;
let aviatorCrowdPeak = 1832;


let crashSlots = [
  { roundId:null,busy:false,status:'ready',auto:false,autoBet:false,autoTarget:2,lastAutoSessionId:null,pendingBet:null },
  { roundId:null,busy:false,status:'ready',auto:false,autoBet:false,autoTarget:2,lastAutoSessionId:null,pendingBet:null }
];

const $ = s => document.querySelector(s);

window.addEventListener('message', event => {
  if (event.origin !== location.origin) return;
  const frame = document.getElementById('superAceFrame');
  if (!frame || event.source !== frame.contentWindow) return;
  if (event.data?.type !== 'tk777-balance-update') return;
  const balance = Number(event.data.balance);
  if (!Number.isFinite(balance) || balance < 0) return;
  if (me) me.balance = balance;
  const amount = money(balance);
  ['topBalanceValue','memberBalanceValue','gameBalance'].forEach(id => {
    const element = document.getElementById(id);
    if (element) element.textContent = amount;
  });
});

const api = async (path, body = null) => {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 12000);
  try {
    const r = await fetch('/api' + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        'Content-Type':'application/json',
        ...(token ? {Authorization:'Bearer '+token} : {})
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal
    });

    const raw = await r.text();
    let d;

    try {
      d = JSON.parse(raw);
    } catch {
      throw Error(`API Error: HTTP ${r.status}; JSON response পাওয়া যায়নি`);
    }

    if (!r.ok) throw Error(d.error || 'সমস্যা হয়েছে');
    return d;
  } catch (error) {
    if (error?.name === 'AbortError') throw Error('সার্ভার সাড়া দিতে দেরি করছে। আবার চেষ্টা করুন।');
    throw error;
  } finally {
    window.clearTimeout(timeoutId);
  }
};

const money = n =>
  'BDT ' + Number(n || 0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});

function esc(s = '') {
  return String(s).replace(/[&<>"']/g, c => ({
    '&':'&amp;',
    '<':'&lt;',
    '>':'&gt;',
    '"':'&quot;',
    "'":'&#39;'
  }[c]));
}

function stopCrashMonitor() {
  if (aviatorFeedTimer) clearInterval(aviatorFeedTimer);
  aviatorFeedTimer = null;
  aviatorFeedBusy = false;
  if (crashVisualFrame !== null) cancelAnimationFrame(crashVisualFrame);
  crashVisualFrame = null;
  crashVisualSegment = null;
  crashVisualValue = 1;
  crashVisualUpdatedAt = 0;
  crashVisualStartMs = null;
  if (crashTimer) clearInterval(crashTimer);
  crashTimer = null;
  crashGameId = null;
  crashPollBusy = false;
  crashPhase = 'countdown';
}

const TK777_AVATARS = ['male','female','male','female','male'];
const TK777_AVATAR_SPRITE = 'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22200%22%20viewBox%3D%220%200%20400%20200%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22bg1%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%23071a3a%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%231264a3%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22bg2%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%2324133e%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23a64b83%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%23fff0a8%22%2F%3E%3Cstop%20offset%3D%22.5%22%20stop-color%3D%22%23d99a27%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%238a4b09%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22skin%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%23ffd9b5%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23b96f4d%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22coat%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%23142b50%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23030914%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%0A%3Cg%20transform%3D%22translate(0%200)%22%3E%3Crect%20width%3D%22100%22%20height%3D%22100%22%20fill%3D%22url(%23bg1)%22%2F%3E%3Ccircle%20cx%3D%2250%22%20cy%3D%2249%22%20r%3D%2243%22%20fill%3D%22none%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%222.6%22%2F%3E%3Cpath%20d%3D%22M10%20100Q15%2070%2050%2070Q85%2070%2090%20100%22%20fill%3D%22%23071426%22%20stroke%3D%22%23d9a43b%22%20stroke-width%3D%221.8%22%2F%3E%3Cpath%20d%3D%22M35%2075L50%2091%2065%2075%22%20fill%3D%22none%22%20stroke%3D%22%23e9bd65%22%20stroke-width%3D%222%22%2F%3E%3Cpath%20d%3D%22M29%2040Q25%208%2052%2010Q79%2012%2072%2043L68%2062Q62%2075%2050%2076Q35%2073%2031%2059Z%22%20fill%3D%22%23171923%22%2F%3E%3Cellipse%20cx%3D%2250%22%20cy%3D%2245%22%20rx%3D%2219%22%20ry%3D%2225%22%20fill%3D%22url(%23skin)%22%2F%3E%3Cpath%20d%3D%22M31%2039Q28%2014%2052%2013Q76%2014%2070%2039Q61%2028%2048%2028Q39%2029%2031%2039%22%20fill%3D%22%23171923%22%2F%3E%3Cpath%20d%3D%22M38%2045h7M56%2045h7%22%20stroke%3D%22%2330201d%22%20stroke-width%3D%222.2%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M45%2057Q50%2061%2055%2057%22%20fill%3D%22none%22%20stroke%3D%22%238b3f39%22%20stroke-width%3D%221.8%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M34%2058Q50%2076%2066%2058L64%2068Q50%2083%2036%2068Z%22%20fill%3D%22%2330201d%22%2F%3E%3Cpath%20d%3D%22M43%2068L50%2077%2057%2068%22%20fill%3D%22none%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%221.5%22%2F%3E%3Ccircle%20cx%3D%2250%22%20cy%3D%2219%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%22translate(100%200)%22%3E%3Crect%20width%3D%22100%22%20height%3D%22100%22%20fill%3D%22url(%23bg2)%22%2F%3E%3Ccircle%20cx%3D%2250%22%20cy%3D%2249%22%20r%3D%2243%22%20fill%3D%22none%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%222.6%22%2F%3E%3Cpath%20d%3D%22M10%20100Q15%2070%2050%2070Q85%2070%2090%20100%22%20fill%3D%22%23152d52%22%20stroke%3D%22%23d9a43b%22%20stroke-width%3D%221.8%22%2F%3E%3Cpath%20d%3D%22M35%2075L50%2091%2065%2075%22%20fill%3D%22none%22%20stroke%3D%22%23e9bd65%22%20stroke-width%3D%222%22%2F%3E%3Cpath%20d%3D%22M29%2040Q25%208%2052%2010Q79%2012%2072%2043L68%2062Q62%2075%2050%2076Q35%2073%2031%2059Z%22%20fill%3D%22%2325152a%22%2F%3E%3Cellipse%20cx%3D%2250%22%20cy%3D%2245%22%20rx%3D%2219%22%20ry%3D%2225%22%20fill%3D%22url(%23skin)%22%2F%3E%3Cpath%20d%3D%22M31%2039Q28%2014%2052%2013Q76%2014%2070%2039Q61%2028%2048%2028Q39%2029%2031%2039%22%20fill%3D%22%2325152a%22%2F%3E%3Cpath%20d%3D%22M38%2045h7M56%2045h7%22%20stroke%3D%22%2330201d%22%20stroke-width%3D%222.2%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M45%2057Q50%2061%2055%2057%22%20fill%3D%22none%22%20stroke%3D%22%238b3f39%22%20stroke-width%3D%221.8%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M29%2052Q23%2067%2037%2074M71%2052Q77%2067%2063%2074%22%20fill%3D%22none%22%20stroke%3D%22%23241326%22%20stroke-width%3D%226%22%2F%3E%3Ccircle%20cx%3D%2230%22%20cy%3D%2257%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M43%2068L50%2077%2057%2068%22%20fill%3D%22none%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%221.5%22%2F%3E%3Ccircle%20cx%3D%2250%22%20cy%3D%2219%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%22translate(200%200)%22%3E%3Crect%20width%3D%22100%22%20height%3D%22100%22%20fill%3D%22url(%23bg1)%22%2F%3E%3Ccircle%20cx%3D%2250%22%20cy%3D%2249%22%20r%3D%2243%22%20fill%3D%22none%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%222.6%22%2F%3E%3Cpath%20d%3D%22M10%20100Q15%2070%2050%2070Q85%2070%2090%20100%22%20fill%3D%22%2321162c%22%20stroke%3D%22%23d9a43b%22%20stroke-width%3D%221.8%22%2F%3E%3Cpath%20d%3D%22M35%2075L50%2091%2065%2075%22%20fill%3D%22none%22%20stroke%3D%22%23e9bd65%22%20stroke-width%3D%222%22%2F%3E%3Cpath%20d%3D%22M29%2040Q25%208%2052%2010Q79%2012%2072%2043L68%2062Q62%2075%2050%2076Q35%2073%2031%2059Z%22%20fill%3D%22%23171923%22%2F%3E%3Cellipse%20cx%3D%2250%22%20cy%3D%2245%22%20rx%3D%2219%22%20ry%3D%2225%22%20fill%3D%22url(%23skin)%22%2F%3E%3Cpath%20d%3D%22M31%2039Q28%2014%2052%2013Q76%2014%2070%2039Q61%2028%2048%2028Q39%2029%2031%2039%22%20fill%3D%22%23171923%22%2F%3E%3Cpath%20d%3D%22M38%2045h7M56%2045h7%22%20stroke%3D%22%2330201d%22%20stroke-width%3D%222.2%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M45%2057Q50%2061%2055%2057%22%20fill%3D%22none%22%20stroke%3D%22%238b3f39%22%20stroke-width%3D%221.8%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M34%2058Q50%2076%2066%2058L64%2068Q50%2083%2036%2068Z%22%20fill%3D%22%2330201d%22%2F%3E%3Cpath%20d%3D%22M43%2068L50%2077%2057%2068%22%20fill%3D%22none%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%221.5%22%2F%3E%3Ccircle%20cx%3D%2250%22%20cy%3D%2219%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%22translate(300%200)%22%3E%3Crect%20width%3D%22100%22%20height%3D%22100%22%20fill%3D%22url(%23bg2)%22%2F%3E%3Ccircle%20cx%3D%2250%22%20cy%3D%2249%22%20r%3D%2243%22%20fill%3D%22none%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%222.6%22%2F%3E%3Cpath%20d%3D%22M10%20100Q15%2070%2050%2070Q85%2070%2090%20100%22%20fill%3D%22%23071426%22%20stroke%3D%22%23d9a43b%22%20stroke-width%3D%221.8%22%2F%3E%3Cpath%20d%3D%22M35%2075L50%2091%2065%2075%22%20fill%3D%22none%22%20stroke%3D%22%23e9bd65%22%20stroke-width%3D%222%22%2F%3E%3Cpath%20d%3D%22M29%2040Q25%208%2052%2010Q79%2012%2072%2043L68%2062Q62%2075%2050%2076Q35%2073%2031%2059Z%22%20fill%3D%22%2325152a%22%2F%3E%3Cellipse%20cx%3D%2250%22%20cy%3D%2245%22%20rx%3D%2219%22%20ry%3D%2225%22%20fill%3D%22url(%23skin)%22%2F%3E%3Cpath%20d%3D%22M31%2039Q28%2014%2052%2013Q76%2014%2070%2039Q61%2028%2048%2028Q39%2029%2031%2039%22%20fill%3D%22%2325152a%22%2F%3E%3Cpath%20d%3D%22M38%2045h7M56%2045h7%22%20stroke%3D%22%2330201d%22%20stroke-width%3D%222.2%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M45%2057Q50%2061%2055%2057%22%20fill%3D%22none%22%20stroke%3D%22%238b3f39%22%20stroke-width%3D%221.8%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M29%2052Q23%2067%2037%2074M71%2052Q77%2067%2063%2074%22%20fill%3D%22none%22%20stroke%3D%22%23241326%22%20stroke-width%3D%226%22%2F%3E%3Ccircle%20cx%3D%2230%22%20cy%3D%2257%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M43%2068L50%2077%2057%2068%22%20fill%3D%22none%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%221.5%22%2F%3E%3Ccircle%20cx%3D%2250%22%20cy%3D%2219%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%22translate(0%20100)%22%3E%3Crect%20width%3D%22100%22%20height%3D%22100%22%20fill%3D%22url(%23bg1)%22%2F%3E%3Ccircle%20cx%3D%2250%22%20cy%3D%2249%22%20r%3D%2243%22%20fill%3D%22none%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%222.6%22%2F%3E%3Cpath%20d%3D%22M10%20100Q15%2070%2050%2070Q85%2070%2090%20100%22%20fill%3D%22%23152d52%22%20stroke%3D%22%23d9a43b%22%20stroke-width%3D%221.8%22%2F%3E%3Cpath%20d%3D%22M35%2075L50%2091%2065%2075%22%20fill%3D%22none%22%20stroke%3D%22%23e9bd65%22%20stroke-width%3D%222%22%2F%3E%3Cpath%20d%3D%22M29%2040Q25%208%2052%2010Q79%2012%2072%2043L68%2062Q62%2075%2050%2076Q35%2073%2031%2059Z%22%20fill%3D%22%23171923%22%2F%3E%3Cellipse%20cx%3D%2250%22%20cy%3D%2245%22%20rx%3D%2219%22%20ry%3D%2225%22%20fill%3D%22url(%23skin)%22%2F%3E%3Cpath%20d%3D%22M31%2039Q28%2014%2052%2013Q76%2014%2070%2039Q61%2028%2048%2028Q39%2029%2031%2039%22%20fill%3D%22%23171923%22%2F%3E%3Cpath%20d%3D%22M38%2045h7M56%2045h7%22%20stroke%3D%22%2330201d%22%20stroke-width%3D%222.2%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M45%2057Q50%2061%2055%2057%22%20fill%3D%22none%22%20stroke%3D%22%238b3f39%22%20stroke-width%3D%221.8%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M34%2058Q50%2076%2066%2058L64%2068Q50%2083%2036%2068Z%22%20fill%3D%22%2330201d%22%2F%3E%3Cpath%20d%3D%22M43%2068L50%2077%2057%2068%22%20fill%3D%22none%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%221.5%22%2F%3E%3Ccircle%20cx%3D%2250%22%20cy%3D%2219%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%22translate(100%20100)%22%3E%3Crect%20width%3D%22100%22%20height%3D%22100%22%20fill%3D%22url(%23bg2)%22%2F%3E%3Ccircle%20cx%3D%2250%22%20cy%3D%2249%22%20r%3D%2243%22%20fill%3D%22none%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%222.6%22%2F%3E%3Cpath%20d%3D%22M10%20100Q15%2070%2050%2070Q85%2070%2090%20100%22%20fill%3D%22%2321162c%22%20stroke%3D%22%23d9a43b%22%20stroke-width%3D%221.8%22%2F%3E%3Cpath%20d%3D%22M35%2075L50%2091%2065%2075%22%20fill%3D%22none%22%20stroke%3D%22%23e9bd65%22%20stroke-width%3D%222%22%2F%3E%3Cpath%20d%3D%22M29%2040Q25%208%2052%2010Q79%2012%2072%2043L68%2062Q62%2075%2050%2076Q35%2073%2031%2059Z%22%20fill%3D%22%2325152a%22%2F%3E%3Cellipse%20cx%3D%2250%22%20cy%3D%2245%22%20rx%3D%2219%22%20ry%3D%2225%22%20fill%3D%22url(%23skin)%22%2F%3E%3Cpath%20d%3D%22M31%2039Q28%2014%2052%2013Q76%2014%2070%2039Q61%2028%2048%2028Q39%2029%2031%2039%22%20fill%3D%22%2325152a%22%2F%3E%3Cpath%20d%3D%22M38%2045h7M56%2045h7%22%20stroke%3D%22%2330201d%22%20stroke-width%3D%222.2%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M45%2057Q50%2061%2055%2057%22%20fill%3D%22none%22%20stroke%3D%22%238b3f39%22%20stroke-width%3D%221.8%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M29%2052Q23%2067%2037%2074M71%2052Q77%2067%2063%2074%22%20fill%3D%22none%22%20stroke%3D%22%23241326%22%20stroke-width%3D%226%22%2F%3E%3Ccircle%20cx%3D%2230%22%20cy%3D%2257%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M43%2068L50%2077%2057%2068%22%20fill%3D%22none%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%221.5%22%2F%3E%3Ccircle%20cx%3D%2250%22%20cy%3D%2219%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%22translate(200%20100)%22%3E%3Crect%20width%3D%22100%22%20height%3D%22100%22%20fill%3D%22url(%23bg1)%22%2F%3E%3Ccircle%20cx%3D%2250%22%20cy%3D%2249%22%20r%3D%2243%22%20fill%3D%22none%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%222.6%22%2F%3E%3Cpath%20d%3D%22M10%20100Q15%2070%2050%2070Q85%2070%2090%20100%22%20fill%3D%22%23071426%22%20stroke%3D%22%23d9a43b%22%20stroke-width%3D%221.8%22%2F%3E%3Cpath%20d%3D%22M35%2075L50%2091%2065%2075%22%20fill%3D%22none%22%20stroke%3D%22%23e9bd65%22%20stroke-width%3D%222%22%2F%3E%3Cpath%20d%3D%22M29%2040Q25%208%2052%2010Q79%2012%2072%2043L68%2062Q62%2075%2050%2076Q35%2073%2031%2059Z%22%20fill%3D%22%23171923%22%2F%3E%3Cellipse%20cx%3D%2250%22%20cy%3D%2245%22%20rx%3D%2219%22%20ry%3D%2225%22%20fill%3D%22url(%23skin)%22%2F%3E%3Cpath%20d%3D%22M31%2039Q28%2014%2052%2013Q76%2014%2070%2039Q61%2028%2048%2028Q39%2029%2031%2039%22%20fill%3D%22%23171923%22%2F%3E%3Cpath%20d%3D%22M38%2045h7M56%2045h7%22%20stroke%3D%22%2330201d%22%20stroke-width%3D%222.2%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M45%2057Q50%2061%2055%2057%22%20fill%3D%22none%22%20stroke%3D%22%238b3f39%22%20stroke-width%3D%221.8%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M34%2058Q50%2076%2066%2058L64%2068Q50%2083%2036%2068Z%22%20fill%3D%22%2330201d%22%2F%3E%3Cpath%20d%3D%22M43%2068L50%2077%2057%2068%22%20fill%3D%22none%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%221.5%22%2F%3E%3Ccircle%20cx%3D%2250%22%20cy%3D%2219%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fg%3E%3Cg%20transform%3D%22translate(300%20100)%22%3E%3Crect%20width%3D%22100%22%20height%3D%22100%22%20fill%3D%22url(%23bg2)%22%2F%3E%3Ccircle%20cx%3D%2250%22%20cy%3D%2249%22%20r%3D%2243%22%20fill%3D%22none%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%222.6%22%2F%3E%3Cpath%20d%3D%22M10%20100Q15%2070%2050%2070Q85%2070%2090%20100%22%20fill%3D%22%23152d52%22%20stroke%3D%22%23d9a43b%22%20stroke-width%3D%221.8%22%2F%3E%3Cpath%20d%3D%22M35%2075L50%2091%2065%2075%22%20fill%3D%22none%22%20stroke%3D%22%23e9bd65%22%20stroke-width%3D%222%22%2F%3E%3Cpath%20d%3D%22M29%2040Q25%208%2052%2010Q79%2012%2072%2043L68%2062Q62%2075%2050%2076Q35%2073%2031%2059Z%22%20fill%3D%22%2325152a%22%2F%3E%3Cellipse%20cx%3D%2250%22%20cy%3D%2245%22%20rx%3D%2219%22%20ry%3D%2225%22%20fill%3D%22url(%23skin)%22%2F%3E%3Cpath%20d%3D%22M31%2039Q28%2014%2052%2013Q76%2014%2070%2039Q61%2028%2048%2028Q39%2029%2031%2039%22%20fill%3D%22%2325152a%22%2F%3E%3Cpath%20d%3D%22M38%2045h7M56%2045h7%22%20stroke%3D%22%2330201d%22%20stroke-width%3D%222.2%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M45%2057Q50%2061%2055%2057%22%20fill%3D%22none%22%20stroke%3D%22%238b3f39%22%20stroke-width%3D%221.8%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M29%2052Q23%2067%2037%2074M71%2052Q77%2067%2063%2074%22%20fill%3D%22none%22%20stroke%3D%22%23241326%22%20stroke-width%3D%226%22%2F%3E%3Ccircle%20cx%3D%2230%22%20cy%3D%2257%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M43%2068L50%2077%2057%2068%22%20fill%3D%22none%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%221.5%22%2F%3E%3Ccircle%20cx%3D%2250%22%20cy%3D%2219%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E';
let accountProfile = null;
async function loadAccountProfile(){
  try {
    const data=accountProfile?{profile:accountProfile}:await api('/account/profile');
    accountProfile=data.profile||null;
    const label='VIP LEVEL '+Number(accountProfile?.vip_level||0);
    const top=document.getElementById('topVipBadge'),member=document.getElementById('memberVipBadge');
    if(top){top.textContent=label;top.hidden=false;}
    if(member)member.textContent='🏅 VIP'+Number(accountProfile?.vip_level||0);
    const name=document.getElementById('memberProfileName'),phone=document.getElementById('memberProfilePhone'),gmail=document.getElementById('memberProfileGmail'),joined=document.getElementById('memberProfileJoined');
    if(name){
      name.textContent=accountProfile.phone||'';
      const copy=document.createElement('button');
      copy.type='button';
      copy.className='member-username-copy';
      copy.setAttribute('aria-label','Copy username');
      copy.title='Copy username';
      copy.innerHTML='<svg viewBox="0 0 18 18" aria-hidden="true"><rect x="6" y="2.5" width="9" height="11" rx="1.4"></rect><path d="M12 15.5H4.5A1.5 1.5 0 0 1 3 14V5.5"></path></svg>';
      copy.addEventListener('click',copyMemberUsername);
      name.appendChild(copy);
    }
    if(phone)phone.textContent='Nickname: '+(accountProfile.display_name||'');
    if(gmail)gmail.textContent='Gmail: '+(accountProfile.gmail_masked||'***');
    if(joined){const d=accountProfile.created_at?new Date(String(accountProfile.created_at).replace(' ','T')+'Z'):null;joined.textContent='Joined: '+(d&&!Number.isNaN(d.getTime())?d.toISOString().slice(0,10):'—');}
    return accountProfile;
  } catch(e) { return null; }
}
async function copyMemberUsername(){
  const value=String(accountProfile?.phone||me?.username||'').trim();
  if(!value)return toast('Username পাওয়া যায়নি');
  try{
    if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(value);
    else{
      const field=document.createElement('textarea');
      field.value=value;field.setAttribute('readonly','');
      field.style.position='fixed';field.style.opacity='0';
      document.body.appendChild(field);field.select();
      const copied=document.execCommand('copy');field.remove();
      if(!copied)throw new Error('copy failed');
    }
    toast('Username কপি হয়েছে');
  }catch(e){toast('কপি করা যায়নি');}
}
function selectedAvatar() {
  const n = Number(localStorage.getItem('tk777_profile_avatar') || 0);
  return Number.isInteger(n) && n >= 0 && n < TK777_AVATARS.length ? n : 0;
}
function avatarImage(index, extraClass) {
  const n = Number.isInteger(Number(index)) ? Math.max(0, Math.min(7, Number(index))) : 0;
  const col = n % 4, row = Math.floor(n / 4);
  const x = col * 100 / 3;
  const y = row ? 100 : 0;
  return '<span class="'+(extraClass || '')+'" role="img" aria-label="'+(TK777_AVATARS[n]==='female'?'Woman':'Man')+' photo avatar" style="display:block;width:100%;height:100%;border-radius:50%;background-image:url(\u0027'+TK777_AVATAR_SPRITE+'\u0027);background-repeat:no-repeat;background-size:400% 200%;background-position:'+x+'% '+y+'%;"></span>';
}
function toggleAvatarPicker() {
  const panel = document.getElementById('avatarPicker');
  if (panel) panel.hidden = !panel.hidden;
}
function chooseAvatar(index) {
  if (!Number.isInteger(index) || index < 0 || index >= TK777_AVATARS.length) return;
  localStorage.setItem('tk777_profile_avatar',String(index));
  const col=index%4,row=Math.floor(index/4),x=col*100/3,y=row?100:0;
  document.querySelectorAll('.top-profile-avatar,.member-large-avatar,.account-large-avatar,.tk999-bonus-avatar-img').forEach(el=>{
    el.style.backgroundImage="url('"+TK777_AVATAR_SPRITE+"')";
    el.style.backgroundRepeat='no-repeat';
    el.style.backgroundSize='400% 200%';
    el.style.backgroundPosition=x+'% '+y+'%';
  });
  document.querySelectorAll('.avatar-choice').forEach((el,i)=>el.classList.toggle('selected',i===index));
  const panel = document.getElementById('avatarPicker');
  if (panel) panel.hidden = true;
}

async function refreshBalance(button) {
  if (!me || !token) return showAuth();
  const refreshStartedAt = Date.now();
  if (button) button.classList.add('is-refreshing');
  try {
    const data = await api('/me');
    me = data.user;
    const amount = money(me.balance);
    const top = document.getElementById('topBalanceValue');
    const member = document.getElementById('memberBalanceValue');
    const game = document.getElementById('gameBalance');
    if (top) top.textContent = amount;
    if (member) member.textContent = amount;
    if (game) game.textContent = amount;
    const withdrawMain=document.getElementById('withdrawMainWalletValue');
    const withdrawAvailable=document.getElementById('withdrawAvailableAmountValue');
    if(withdrawMain)withdrawMain.textContent=Number(me.balance||0).toLocaleString('en-US');
    if(withdrawAvailable)withdrawAvailable.textContent=Number(me.balance||0).toLocaleString('en-US');
    toast('ব্যালেন্স আপডেট হয়েছে');
  } catch (e) {
    toast(e.message || 'ব্যালেন্স রিফ্রেশ করা যায়নি');
  } finally {
    const remainingSpin = Math.max(0, 700 - (Date.now() - refreshStartedAt));
    if (remainingSpin) await new Promise(resolve => setTimeout(resolve, remainingSpin));
    if (button) button.classList.remove('is-refreshing');
  }
}

function showWithdrawRefreshPopup(){const modal=document.getElementById('withdrawRefreshPopup');if(modal)modal.hidden=false;}
async function confirmWithdrawRefresh(){const modal=document.getElementById('withdrawRefreshPopup');if(modal)modal.hidden=true;await refreshBalance(document.getElementById('withdrawRefreshBalanceButton'));}

function memberCenter() {
  if (document.querySelector('#app .member-reference-profile')) return;
  const memberIcons = [
    '<path d="M7 4h10v5a5 5 0 0 1-10 0Z"/><path d="M7 6H4v2a4 4 0 0 0 4 4M17 6h3v2a4 4 0 0 1-4 4M12 14v4m-4 2h8l-1-2H9Z"/><path d="m12 5 1 2 2 .3-1.5 1.4.4 2-1.9-1-1.9 1 .4-2L9 7.3 11 7Z"/>',
    '<circle cx="12" cy="12" r="9"/><path d="m12 3 2.2 6.1-2.2 2.9-2.2-2.9ZM21 12l-6.1 2.2-2.9-2.2 2.9-2.2ZM12 21l-2.2-6.1 2.2-2.9 2.2 2.9ZM3 12l6.1-2.2 2.9 2.2-2.9 2.2Z"/>',
    '<path d="M5 3.5h11l3 3V21H5Z"/><path d="M16 3.8v3h3M8 10h8M8 13h8M8 16h5"/><path d="M11.5 9v8m2-6c-.4-.7-1.1-1-2-1-1.2 0-2 .6-2 1.4 0 2 4.2 1 4.2 3 0 .9-.9 1.6-2.2 1.6-1 0-1.8-.4-2.2-1"/>',
    '<path d="M6 3.5h12a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z"/><path d="M8 7h8M8 10h6"/><circle cx="17" cy="17" r="4" fill="#fff4d8"/><path d="M17 19v-4m-1.7 1.7L17 15l1.7 1.7"/>',
    '<path d="M6 3.5h12a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z"/><path d="M8 7h8M8 10h6"/><circle cx="17" cy="17" r="4" fill="#fff4d8"/><path d="M17 15v4m-1.7-1.7L17 19l1.7-1.7"/>',
    '<rect x="3" y="5" width="18" height="13" rx="1.5"/><path d="M6 8h12M6 15h4M8 18v2m8-2v2M6 21h12"/><circle cx="14" cy="12" r="3.2" fill="#fff4d8"/><path d="M14 10v4m-1.5-2h3"/>',
    '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.7-3.6 3-5.5 7-5.5s6.3 1.9 7 5.5"/>',
    '<path d="M12 2.5 20 6v5.5c0 4.5-3 7.7-8 10-5-2.3-8-5.5-8-10V6Z"/><circle cx="12" cy="9" r="2.3"/><path d="M7.8 16.5c.6-2 2-3 4.2-3s3.6 1 4.2 3"/>',
    '<circle cx="9" cy="7.5" r="3"/><path d="M3.5 19.5c.5-3.5 2.3-5.3 5.5-5.3 2 0 3.4.7 4.3 2.2"/><circle cx="18" cy="17" r="4"/><path d="M18 14.8v4.4m-2.2-2.2h4.4"/>',
    '<path d="M12 8v13M4.5 12h15"/><path d="M12 8C9 8 6.5 6.8 6.5 4.8c0-1.2.8-2 2-2 2 0 3.5 3 3.5 5.2Zm0 0c3 0 5.5-1.2 5.5-3.2 0-1.2-.8-2-2-2-2 0-3.5 3-3.5 5.2Z"/><path d="M4.5 12v8.5h15V12"/>',
    '<circle cx="12" cy="12" r="8.5"/><circle cx="9" cy="9" r="1.25"/><circle cx="15" cy="15" r="1.25"/><path d="m16 8-8 8"/><path d="M18.8 5.8 21 6l-.2-2.2M5.2 18.2 3 18l.2 2.2"/>',
    '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="m4.5 7 7.5 6 7.5-6M4.5 17l5-4m10 4-5-4"/>',
    '<path d="M4 5h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9l-5 4Z"/><path d="M7 9h8M7 12h5"/><path d="m18 2 1.2 2.2 2.3.4-1.7 1.6.4 2.3L18 7.4l-2.2 1.1.4-2.3-1.7-1.6 2.3-.4Z"/>',
    '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M10 5h4M10 18.5h4M12 8v6m-2.5-2.5L12 14l2.5-2.5"/>',
    '<path d="M4 13v-2a8 8 0 0 1 16 0v2"/><path d="M4 12H3v5h3v-5Zm16 0h1v5h-3v-5Z"/><path d="M17 18c-1 2-2.5 3-5 3h-1"/><circle cx="10" cy="21" r="1"/><text x="12" y="13" text-anchor="middle" font-size="5" font-weight="700" fill="currentColor" stroke="none">24/7</text>',
    '<circle cx="12" cy="12" r="9"/><path d="M4.5 12h12m-4-4 4 4-4 4"/><path d="M7 5.5 4.5 8 7 10.5"/>'
  ];
  const memberItems = [
    ['reward','My Rewards'],['history','Bet History'],['profitloss','Profit And Loss'],['depositRecord','Deposit Record'],
    ['withdrawRecord','Withdrawal Record'],['history','Transaction History'],['account','My Account'],['security','Security Center'],
    ['invite','Invite Friends'],['mission','Mission'],['rebate','Rebate'],['messages','Internal Message'],
    ['suggestion','Suggestion'],['download','Download App'],['service','Customer Service'],['logout','Logout']
  ];
  shell(`
    <div class="member-page member-reference-page">
      <div class="member-reference-heading"><button type="button" onclick="home()" aria-label="Back">‹</button><h1>My Account</h1><span></span></div>
      <section class="member-profile-card member-reference-profile">
        <div class="member-reference-ribbon" aria-hidden="true"></div>
        <div class="member-profile-main member-reference-profile-main">
          <button class="member-avatar-button member-reference-avatar" onclick="toggleAvatarPicker()" aria-label="প্রোফাইল ছবি পরিবর্তন">
            ${avatarImage(selectedAvatar(),'member-large-avatar').replace('<img ','<img id="memberProfileAvatar" ')}
          </button>
          <div class="member-identity member-reference-identity">
            <button type="button" class="member-level" id="memberVipBadge" onclick="page('vip')">🏅 VIP0</button>
            <h2 id="memberProfileName">${esc(me.username || 'Member')}</h2>
            <p id="memberProfilePhone">Nickname: —</p>
            <p id="memberProfileJoined" class="member-profile-joined">Joined: —</p>
            <p id="memberProfileGmail" hidden>Gmail: ***</p>
          </div>
        </div>
        <div class="member-balance member-reference-balance">
          <div><small>AVAILABLE BALANCE</small><strong id="memberBalanceValue">${money(me.balance)}</strong></div>
          <button type="button" onclick="refreshBalance(this)" aria-label="Refresh balance"><span class="member-balance-refresh-icon">↻</span></button>
        </div>
        <div class="member-shortcuts member-reference-shortcuts">
          <button onclick="openHomeDeposit()">Deposit</button>
          <button onclick="openHomeWithdraw()">Withdrawal</button>
          <button onclick="page('bank')">Bank Account</button>
        </div>
      </section>
      <div class="member-section-title member-reference-section-title"><span>Member Center</span></div>
      <div class="member-menu-grid member-reference-menu-grid">
        ${memberItems.map(([route,label],i)=>'<button class="'+(route==='messages'?'internal-message-menu':'')+'" onclick="'+(route==='logout'?'logout()':"page('"+route+"')")+'"><i aria-hidden="true">'+'<svg viewBox="0 0 24 24">'+memberIcons[i]+'</svg>'+'</i><span>'+label+'</span>'+(route==='messages'?'<em id="internalMessageBadge" class="internal-message-badge" hidden>0</em>':'')+'</button>').join('')}
      </div>
    </div>
  `, {hideBottomNav:true, hideSupportFloats:true});
  loadAccountProfile();
  loadUnreadMessages();
}
async function profitLossPage() {
  if (!me) return showAuth();
  try {
    const d = await api('/history');
    const rounds = d.rounds || [];
    const wagered = rounds.reduce((sum,r)=>sum+Number(r.bet_amount||0),0);
    const returned = rounds.reduce((sum,r)=>sum+Number(r.payout||0),0);
    const net = returned - wagered;
    shell(`
      <div class="page member-subpage profit-loss-page">
        <div class="member-subpage-heading"><button onclick="page('member')" aria-label="Back">‹</button><h2>Profit And Loss</h2></div>
        <div class="card profit-summary">
          <small>Total Bet</small><strong>${money(wagered)}</strong>
          <small>Total Payout</small><strong>${money(returned)}</strong>
          <small>Net ${net >= 0 ? 'Profit' : 'Loss'}</small><strong class="${net >= 0 ? 'gold' : 'loss'}">${net >= 0 ? '+' : ''}${money(net)}</strong>
        </div>
        <div class="card">
          ${rounds.map(r=>'<div class="history-row"><span>'+esc(r.game_id)+'<small>Bet '+Number(r.bet_amount||0)+' · '+Number(r.multiplier||0)+'x</small></span><b>'+money(r.payout||0)+'</b></div>').join('') || 'এখনো কোনো গেম রেকর্ড নেই'}
        </div>
      </div>
    `, {fullScreen:true});
  } catch(e) { toast(e.message); }
}

function toggleTk777Menu(open){
  const panel=document.getElementById('tk777SideMenu');
  const backdrop=document.getElementById('tk777MenuBackdrop');
  if(!panel||!backdrop)return;
  const show=Boolean(open);
  panel.classList.toggle('is-open',show);
  panel.setAttribute('aria-hidden',show?'false':'true');
  backdrop.hidden=!show;
  document.body.classList.toggle('tk777-menu-open',show);
}
function tk777MenuGo(route){
  toggleTk777Menu(false);
  if(route==='home')return home();
  page(route);
}

function shell(content, options = {}) {
  const fullScreen = !!options.fullScreen;
  const resetScroll = window.__tk777ResetScrollOnNextShell === true;
  const previousScrollY = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
  window.__tk777ResetScrollOnNextShell = false;
  if (resetScroll) {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }
  $('#app').innerHTML = `
    <div class="shell${fullScreen ? ' tk-shell-fullscreen' : ''}">
      ${options.topBanner || ''}
      ${fullScreen ? '' : `<header class="top">
        <div class="brand"><button class="tk777-menu-trigger" type="button" onclick="toggleTk777Menu(true)" aria-label="মেনু খুলুন"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 6.5h17M3.5 12h17M3.5 17.5h17"/></svg></button><span class="brand-word">TK777</span></div>
        <div class="top-actions">
          ${me ? '<div class="balance-chip"><span id="topBalanceValue">'+money(me.balance)+'</span><button class="balance-refresh" type="button" onclick="refreshBalance(this)" aria-label="Refresh balance">↻</button></div>' : '<div class="guest-auth-actions"><button class="guest-login-button" onclick="showAuth()">Login</button><button class="guest-register-button" onclick="showAuth();authMode(\'register\')">Register</button></div>'}
          ${me ? '<button class="top-profile-button" aria-label="Choose profile picture" onclick="toggleAvatarPicker()">'+avatarImage(selectedAvatar(),'top-profile-avatar').replace('<img ','<img id="topProfileAvatar" ')+'</button>' : ''}
        </div>
        ${me ? '<div class="avatar-picker" id="avatarPicker" hidden><b>Choose Profile</b><div class="avatar-choices">'+TK777_AVATARS.map((_,i)=>'<button class="avatar-choice '+(i===selectedAvatar()?'selected':'')+'" onclick="chooseAvatar('+i+')">'+avatarImage(i,'')+'</button>').join('')+'</div></div>' : ''}
      </header>`}
      <div class="tk777-menu-backdrop" id="tk777MenuBackdrop" onclick="toggleTk777Menu(false)" hidden></div>
      <aside class="tk777-side-menu" id="tk777SideMenu" aria-label="প্রধান মেনু" aria-hidden="true">
        <div class="tk777-side-menu-head"><div><b>TK777</b><small>GAME MENU</small></div><button type="button" onclick="toggleTk777Menu(false)" aria-label="মেনু বন্ধ করুন">×</button></div>
        <nav class="tk777-side-menu-list">
          <button type="button" onclick="tk777MenuGo('home')"><span>⌂</span> Home</button>
          <button type="button" onclick="tk777MenuGo('deposit')"><span>＋</span> Deposit</button>
          <button type="button" onclick="tk777MenuGo('withdraw')"><span>↗</span> Withdraw</button>
          <button type="button" onclick="tk777MenuGo('promotion')"><span>🎁</span> Promotion</button>
          <button type="button" onclick="tk777MenuGo('reward')"><span>🏆</span> Rewards</button>
          <button type="button" onclick="tk777MenuGo('invite')"><span>♧</span> Invite Friends</button>
          <button type="button" onclick="tk777MenuGo('history')"><span>▤</span> Transaction History</button>
          <button type="button" onclick="tk777MenuGo('depositRecord')"><span>↓</span> Deposit History</button>
          <button type="button" onclick="tk777MenuGo('withdrawRecord')"><span>↑</span> Withdrawal History</button>
          <button type="button" onclick="tk777MenuGo('vip')"><span>♛</span> VIP</button>
          <button type="button" onclick="tk777MenuGo('member')"><span>♙</span> Member Center</button>
          <button type="button" onclick="tk777MenuGo('service')"><span>☏</span> Customer Service</button>
          <button type="button" onclick="tk777MenuGo('download')"><span class="tk777-menu-download-icon"><img src="/tk777-icon.svg" alt=""></span> APP Download</button>
        </nav>
      </aside>

      ${content}

      ${fullScreen || options.hideBottomNav ? '' : `<nav class="bottom tk777-bottom-nav">
        <button class="tk777-nav-home" onclick="home()"><b aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M4 14.5 16 4l12 10.5M7.5 13v14h17V13M12 27v-8h8v8"/></svg></b><span>Home</span></button>
        <button onclick="page('promotion')"><b aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M5 13h22v15H5zM3 9h26v5H3zM16 9v19M16 9c-8 0-10-7-5-7 4 0 5 7 5 7Zm0 0c8 0 10-7 5-7-4 0-5 7-5 7Z"/></svg></b><span>Promotion</span></button>
        <button class="tk777-nav-invite" onclick="page('invite')"><b aria-hidden="true"><svg viewBox="0 0 32 32"><circle cx="11" cy="10" r="4"/><circle cx="23" cy="8" r="3"/><circle cx="22" cy="23" r="4"/><path d="M4 25c0-5 3-8 7-8s7 3 7 8M15 11l5-2M14 16l5 5M25 12l-2 7"/></svg></b><span>Invite</span></button>
        <button onclick="page('reward')"><b aria-hidden="true"><svg viewBox="0 0 32 32"><circle cx="16" cy="11" r="8"/><path d="m11 18-2 11 7-4 7 4-2-11M13 11l2 2 4-5"/></svg></b><span>Reward</span></button>
        <button onclick="page('member')"><b aria-hidden="true"><svg viewBox="0 0 32 32"><path d="m16 3 12 9-12 17L4 12 16 3Z M4 12h24M16 3l-4 9 4 17 4-17-4-9Z"/></svg></b><span>Member</span></button>
      </nav>`}
      ${!fullScreen && !isPlayingGame && !options.hideSupportFloats ? `<button class="customer-service-float" type="button" onclick="servicePage()" aria-label="Customer Service"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="12" width="4" height="7" rx="2"/><rect x="17" y="12" width="4" height="7" rx="2"/><path d="M19 19a5 5 0 0 1-5 3h-2"/></svg></button><button class="telegram-support-float" type="button" onclick="openTelegramSupport()" aria-label="Telegram Support">${supportSettings.telegram_image_url ? `<img src="${esc(supportSettings.telegram_image_url)}" alt="Support">` : '<span>➤</span>'}</button>` : ''}
    </div>`;
  requestAnimationFrame(() => {
    const targetY = resetScroll ? 0 : previousScrollY;
    window.scrollTo(0, targetY);
    document.documentElement.scrollTop = targetY;
    document.body.scrollTop = targetY;
  });
}

function openCustomerServicePopup() {
  const app = document.getElementById('app');
  if (!app) return;
  app.innerHTML = '<div class="customer-service-loading"><div class="customer-service-loading-mark">✦</div><div class="customer-service-loading-title">CUSTOMER SERVICE</div><div class="customer-service-loading-track"><span></span></div></div>';
  window.setTimeout(() => servicePage(), 1000);
}

function openTelegramSupport() {
  const username = String(supportSettings.telegram_username || '').trim().replace(/^@/,'').replace(/[^A-Za-z0-9_]/g,'');
  if (!username) return toast('Telegram Support এখনো সেট করা হয়নি');
  window.open('https://t.me/' + username,'_blank','noopener');
}

function toast(t, type = '') {
  let e = document.createElement('div');
  e.className = 'toast' + (type ? ' toast-' + type : '');
  e.textContent = t;
  $('#app').prepend(e);
  setTimeout(() => e.remove(), 3000);
}

function updateBootProgress(percent) {
  const value = Math.max(0, Math.min(100, Math.round(percent)));
  const bar = document.getElementById('tk777BootProgress');
  const label = document.getElementById('tk777BootPercent');
  if (bar) bar.style.width = value + '%';
  if (label) label.textContent = value + '%';
}

let tk777BackgroundSettingsPromise = Promise.resolve();

function applySupportSettings(data) {
  if (data) supportSettings = data;
  demoPaymentImages = supportSettings.demo_payment_images || {bkash:'',nagad:'',rocket:''};
  withdrawButtonImages = supportSettings.withdraw_button_images || {bkash:'',nagad:'',rocket:''};
  demoMethodNumbers = supportSettings.demo_numbers || demoMethodNumbers;
  withdrawDemoIds = supportSettings.withdraw_demo_ids || withdrawDemoIds;
  depositContent = supportSettings.deposit_content || DEFAULT_DEPOSIT_CONTENT;
  depositPageSettings = supportSettings.deposit_page_settings || JSON.parse(JSON.stringify(DEFAULT_DEPOSIT_PAGE_SETTINGS));
  depositBonusSettings = supportSettings.deposit_bonus_settings || {enabled:false,offers:[]};
  depositBonusUsage = supportSettings.deposit_bonus_usage || {};
  withdrawContent = supportSettings.withdraw_content || DEFAULT_WITHDRAW_CONTENT;
}

function applySlotDisplaySettings(data) {
  slotDisplayImages = {...(data?.images || {})};
  const originalPgLogos = {
    'slot-display-fortune-rabbit': 'https://res.cloudinary.com/dqwcjnzgz/image/upload/f_auto/spacecas/games/pg-soft/fortune-rabbit-logo.png',
    'slot-display-fortune-ox': 'https://res.cloudinary.com/dqwcjnzgz/image/upload/f_auto/spacecas/games/pg-soft/fortune-ox-logo.png',
    'slot-display-treasures-of-aztec': 'https://res.cloudinary.com/dqwcjnzgz/image/upload/f_auto/spacecas/games/pg-soft/treasures-of-aztec-logo.png'
  };
  const previousPgArtwork = {
    'slot-display-fortune-rabbit': 'https://apostas.gazetaesportiva.com/static/wp/imagem-destaque-fortune-rabbit-2.webp',
    'slot-display-fortune-ox': 'https://es-mx.fortune-ox.online/image/fortune-ox-logo-poster.webp',
    'slot-display-treasures-of-aztec': 'https://www.casinoplus.com.ph/cp-games/game/pg/treasures-of-aztec/icon.png'
  };
  Object.entries(originalPgLogos).forEach(([id, url]) => {
    if (!slotDisplayImages[id] || slotDisplayImages[id] === previousPgArtwork[id]) slotDisplayImages[id] = url;
  });
  slotDisplayHidden = Array.isArray(data?.hiddenIds) ? data.hiddenIds : [];
  const slotNameOverrides = data?.nameOverrides || {};
  displaySlotGames.forEach(g => { if (typeof slotNameOverrides[g.id] === 'string' && slotNameOverrides[g.id].trim()) g.name = slotNameOverrides[g.id].trim(); });
}

const TK777_VAPID_PUBLIC_KEY='BBE4-wpWZ4v3ki7GwlZwfzNAULqGphMLjY3syYCqp6cqFkYatHbCyR0t57dCdeaq3IQjEsdD53ZIgW5ey9IQcnI';
let tkUserPushReady=false,tkUserPushRegistration=null;
function tk777Base64UrlToBytes(value){
 const padding='='.repeat((4-value.length%4)%4);
 const base64=(value+padding).replace(/-/g,'+').replace(/_/g,'/');
 return Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
}
async function requestUserNotificationPermission(promptPermission=false){
 try{
  if(!('Notification'in window)||!('serviceWorker'in navigator)||!('PushManager'in window))return false;
  let permission=Notification.permission;
  if(permission==='default'&&promptPermission)permission=await Notification.requestPermission();
  if(permission!=='granted')return false;
  const registration=tkUserPushRegistration||await navigator.serviceWorker.ready;
  tkUserPushRegistration=registration;
  let subscription=await registration.pushManager.getSubscription();
  if(!subscription)subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:tk777Base64UrlToBytes(TK777_VAPID_PUBLIC_KEY)});
  const saved=await api('/user-push-subscription',{subscription:subscription.toJSON()});
  if(!saved||saved.ok!==true)throw Error('Push subscription সার্ভারে সেভ হয়নি');
  tkUserPushReady=true;
  return true;
 }catch(error){
  console.warn('TK777 push subscription unavailable',error?.message||error);
  return false;
 }
}
async function pollUserNotifications(){
 if(!me||!token)return;
 try{
  const d=await api('/user-notifications'),items=d.notifications||[],fresh=[];
  for(const n of items){if(!tkUserNoticeSeen.has(String(n.id)))fresh.push(n);}
  if(!tkUserNoticeSeeded){for(const n of items)tkUserNoticeSeen.add(String(n.id));tkUserNoticeSeeded=true;return;}
  fresh.reverse().forEach(n=>{
   tkUserNoticeSeen.add(String(n.id));
   if(!tkUserPushReady&&'Notification'in window&&Notification.permission==='granted'){
    try{new Notification(String(n.title||'TK777'),{body:String(n.body||''),tag:'tk777-user-'+n.id,icon:'/tk777-icon.svg'});}catch(_){}
   }
  });
 }catch(_){}
}
function startUserNotifications(){
 if(tkUserNoticeTimer)clearInterval(tkUserNoticeTimer);
 tkUserNoticeSeeded=false;tkUserNoticeSeen=new Set();tkUserPushReady=false;
 if('serviceWorker'in navigator){
  navigator.serviceWorker.register('/service-worker.js').then(reg=>{tkUserPushRegistration=reg;}).catch(error=>console.warn('TK777 service worker unavailable',error?.message||error));
 }
 if(!tkUserPushRegistration&&'serviceWorker'in navigator)navigator.serviceWorker.ready.then(reg=>{tkUserPushRegistration=reg;return requestUserNotificationPermission(false);}).catch(()=>{});
 pollUserNotifications();tkUserNoticeTimer=setInterval(pollUserNotifications,8000);
}

async function init() {
  updateBootProgress(1);

  // Keep counting upward continuously until all essential startup data is ready.
  let bootProgress = 1;
  let bootProgressTimer;
  let resolveBootProgress;
  const bootProgressComplete = new Promise(resolve => { resolveBootProgress = resolve; });
  const advanceBootProgress = () => {
    if (bootProgress >= 100) return;
    bootProgress = Math.min(100, bootProgress + 1);
    updateBootProgress(bootProgress);
    if (bootProgress < 100) bootProgressTimer = window.setTimeout(advanceBootProgress, bootProgress < 80 ? 60 : 200);
    else resolveBootProgress();
  };
  bootProgressTimer = window.setTimeout(advanceBootProgress, 60);

  // Load the first home banner together with the essential home data.
  const [meData, categoriesData, gamesData, homeBannerData, profileData] = await Promise.all([
    token ? api('/me').catch(() => null) : Promise.resolve(null),
    api('/categories').catch(() => null),
    api('/games').catch(() => null),
    api('/home-banners').catch(() => null),
    token ? api('/account/profile').catch(() => null) : Promise.resolve(null)
  ]);

  if (token) {
    if (meData?.user) me = meData.user;
    else {
      token = '';
      localStorage.removeItem('tk777_token');
    }
  }
  accountProfile = me ? (profileData?.profile || null) : null;

  if(me)startUserNotifications();

  categories = categoriesData?.categories || [];
  games = gamesData?.games || [];
  homeBanners = homeBannerData?.banners || [];

  // Give the first visible banner a chance to finish loading before showing home.
  const firstBannerUrl = homeBanners[0];
  if (firstBannerUrl) {
    await Promise.race([
      new Promise(resolve => {
        const image = new Image();
        image.onload = resolve;
        image.onerror = resolve;
        image.src = firstBannerUrl;
        if (image.complete) resolve();
      }),
      new Promise(resolve => window.setTimeout(resolve, 1200))
    ]);
  }

  await bootProgressComplete;
  window.clearTimeout(bootProgressTimer);
  updateBootProgress(100);
  window.setTimeout(() => {
    const inviteCode = new URLSearchParams(window.location.search).get('ref');
    if (inviteCode && !me) { showAuth(); authMode('register'); }
    else home();


    // Load remaining secondary content after the home page is visible.
    Promise.all([
      api('/promotion-banners').catch(() => null),
      api('/support-settings').catch(() => null),
      api('/slot-display-images').catch(() => null),
      api('/announcement-settings').catch(() => null)
    ]).then(([promotionBannerData, supportData, slotDisplayData, announcementData]) => {
      promotionBanners = promotionBannerData?.banners || [];
      applySupportSettings(supportData);
      applySlotDisplaySettings(slotDisplayData);
      applyHomeAnnouncementSettings(announcementData);
    });
  }, 80);
}

function applyHomeAnnouncementSettings(settings) {
  const bar = document.getElementById('homeAnnouncementBar');
  if (!bar || !settings) return;
  if (settings.enabled === false) { bar.hidden = true; return; }
  const message = String(settings.text || '').trim();
  if (!message) return;
  bar.hidden = false;
  bar.querySelectorAll('.home-announcement-copy').forEach(node => { node.textContent = message; });
}

function renderHomeBanners() {
  if (!homeBanners.length) return '<div class="hero"><div class="hero-copy"><span class="hero-tag">WELCOME TO</span><h2>TK777</h2><p>PLAY • EXPLORE • ENJOY</p><small>Free-play arcade experience</small></div><div class="hero-mark">777</div></div>';
  return '<div class="home-banner-wrap"><div class="home-banner-track" id="homeBannerTrack">' + homeBanners.map((url,i) => '<div class="home-banner-slide"><img src="' + esc(url) + '" alt="TK777 Banner ' + (i+1) + '"></div>').join('') + '</div>' + (homeBanners.length > 1 ? '<div class="home-banner-dots">' + homeBanners.map((_,i) => '<button class="' + (i===0?'active':'') + '" onclick="goHomeBanner(' + i + ')" aria-label="Banner ' + (i+1) + '"></button>').join('') + '</div>' : '') + '</div>';
}
function setupHomeBanners() {
  const track = document.getElementById('homeBannerTrack');
  if (!track || homeBanners.length < 2) return;
  let index = 0;
  const dots = document.querySelectorAll('.home-banner-dots button');
  window.goHomeBanner = function(n) {
    index = (n + homeBanners.length) % homeBanners.length;
    track.scrollTo({left:track.clientWidth * index,behavior:'smooth'});
    dots.forEach((d,i) => d.classList.toggle('active',i===index));
  };
  let sx = 0;
  track.addEventListener('touchstart',e => {sx=e.touches[0].clientX;},{passive:true});
  track.addEventListener('touchend',e => {const dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>35)window.goHomeBanner(index+(dx<0?1:-1));},{passive:true});
  homeBannerTimer = setInterval(() => window.goHomeBanner(index+1),5000);
}

/* HOME */

function openHomeDeposit() {
  const app = document.getElementById('app');
  if (!app || window.tk777DepositLoading) return;
  window.tk777DepositLoading = true;
  const overlay = document.createElement('div');
  overlay.id = 'homeDepositLoading';
  overlay.innerHTML = '<div style="display:flex;flex-direction:column;align-items:center;gap:12px"><div style="width:34px;height:34px;border:4px solid rgba(255,255,255,.25);border-top-color:#f5c542;border-radius:50%;animation:tk777DepositSpin .7s linear infinite"></div><strong>লোড হচ্ছে...</strong></div>';
  overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(5,8,18,.82);display:flex;align-items:center;justify-content:center;color:#fff;font-size:16px;backdrop-filter:blur(3px)';
  if (!document.getElementById('tk777DepositLoadingStyle')) {
    const style = document.createElement('style');
    style.id = 'tk777DepositLoadingStyle';
    style.textContent = '@keyframes tk777DepositSpin{to{transform:rotate(360deg)}}';
    document.head.appendChild(style);
  }
  document.body.appendChild(overlay);
  window.setTimeout(() => {
    overlay.remove();
    window.tk777DepositLoading = false;
    page('deposit');
  }, 1000);
}

function openHomeWithdraw() {
  const app = document.getElementById('app');
  if (!app || window.tk777WithdrawLoading) return;
  window.tk777WithdrawLoading = true;
  const overlay = document.createElement('div');
  overlay.id = 'homeWithdrawLoading';
  overlay.innerHTML = '<div style="display:flex;flex-direction:column;align-items:center;gap:12px"><div style="width:34px;height:34px;border:4px solid rgba(255,255,255,.25);border-top-color:#f5c542;border-radius:50%;animation:tk777DepositSpin .7s linear infinite"></div><strong>লোড হচ্ছে...</strong></div>';
  overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(5,8,18,.82);display:flex;align-items:center;justify-content:center;color:#fff;font-size:16px;backdrop-filter:blur(3px)';
  if (!document.getElementById('tk777DepositLoadingStyle')) {
    const style = document.createElement('style');
    style.id = 'tk777DepositLoadingStyle';
    style.textContent = '@keyframes tk777DepositSpin{to{transform:rotate(360deg)}}';
    document.head.appendChild(style);
  }
  document.body.appendChild(overlay);
  Promise.resolve(page('withdraw')).catch(error => {
    const message = document.getElementById('withdrawAccountHint') || document.getElementById('withdrawPasswordMsg');
    if (message) message.textContent = error?.message || 'Withdrawal পেজ লোড করা যায়নি';
  }).finally(() => {
    overlay.remove();
    window.tk777WithdrawLoading = false;
  });
}

function showSignupBonusPopup(amount=109,message='নতুন প্লেয়ার বোনাস {amount} টাকা পেয়েছেন। গেম খেলুন ও জয়ী হন।') {
  const old = document.getElementById('tk777SignupBonusPopup');
  if (old) old.remove();
  if (!document.getElementById('tk777SignupBonusPopupStyle')) {
    const style = document.createElement('style');
    style.id = 'tk777SignupBonusPopupStyle';
    style.textContent = `
      @keyframes tk777BonusFade{from{opacity:0}to{opacity:1}}
      @keyframes tk777BonusEnter{0%{opacity:0;transform:translateY(22px) scale(.82)}65%{opacity:1;transform:translateY(-3px) scale(1.025)}100%{opacity:1;transform:translateY(0) scale(1)}}
      @keyframes tk777BonusShine{0%{transform:translateX(-150%) rotate(18deg)}100%{transform:translateX(150%) rotate(18deg)}}
      #tk777SignupBonusPopup{position:fixed;inset:0;z-index:2147483600;display:flex;align-items:center;justify-content:center;padding:22px;background:rgba(5,8,18,.78);backdrop-filter:blur(5px);animation:tk777BonusFade .25s ease}
      #tk777SignupBonusPopup .bonus-card{position:relative;overflow:hidden;box-sizing:border-box;width:min(100%,370px);padding:28px 22px 24px;border:2px solid #d7ad55;border-radius:22px;background:radial-gradient(ellipse at 50% 0%,#4b347c 0%,#17132d 48%,#090d1c 100%);box-shadow:0 0 0 4px rgba(215,173,85,.13),0 18px 55px rgba(0,0,0,.55),inset 0 0 28px rgba(255,208,105,.12);color:#fff;text-align:center;animation:tk777BonusEnter .55s cubic-bezier(.2,.85,.25,1)}
      #tk777SignupBonusPopup .bonus-card:before{content:"";position:absolute;top:-50%;left:-30%;width:35%;height:200%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.22),transparent);animation:tk777BonusShine 2.4s ease-in-out .2s}
      #tk777SignupBonusPopup .bonus-close{position:absolute;right:2px;top:2px;width:30px;height:30px;border:1px solid rgba(255,255,255,.35);border-radius:50%;background:rgba(0,0,0,.25);color:#fff;font-size:22px;line-height:1;z-index:2}
      #tk777SignupBonusPopup .bonus-crown{font-size:36px;line-height:1.2;filter:drop-shadow(0 3px 8px rgba(255,196,74,.55))}
      #tk777SignupBonusPopup .bonus-label{margin:8px 0 4px;color:#f5d78d;font-size:13px;font-weight:800;letter-spacing:2px}
      #tk777SignupBonusPopup .bonus-amount{margin:7px 0 10px;color:#ffe49a;font-size:42px;font-weight:900;line-height:1.15;text-shadow:0 2px 0 #8a5a1c,0 0 20px rgba(255,205,91,.35)}
      #tk777SignupBonusPopup .bonus-message{position:relative;margin:0 auto 20px;max-width:280px;color:#fff;font-size:17px;font-weight:700;line-height:1.65}
      #tk777SignupBonusPopup .bonus-ok{position:relative;min-width:150px;padding:12px 28px;border:1px solid #fff0b9;border-radius:999px;background:linear-gradient(180deg,#ffe9a7,#d9a33e);color:#39240b;font-size:15px;font-weight:900;box-shadow:0 5px 16px rgba(0,0,0,.28)}
    `;
    document.head.appendChild(style);
  }
  const popup = document.createElement('div');
  popup.id = 'tk777SignupBonusPopup';
  popup.innerHTML = '<section class="bonus-card" role="dialog" aria-modal="true" aria-label="নতুন প্লেয়ার বোনাস"><button type="button" class="bonus-close" aria-label="বন্ধ করুন">×</button><div class="bonus-crown">👑</div><div class="bonus-label">VIP NEW PLAYER REWARD</div><div class="bonus-amount">৳ '+Number(amount).toLocaleString('en-US')+'</div><p class="bonus-message">'+esc(String(message).replace(/\{amount\}/g,String(amount)))+'</p><button type="button" class="bonus-ok">ধন্যবাদ</button></section>';
  const close = () => popup.remove();
  popup.querySelector('.bonus-close').addEventListener('click', close);
  popup.querySelector('.bonus-ok').addEventListener('click', close);
  popup.querySelector('.bonus-card').addEventListener('click', event => event.stopPropagation());
  const gameStage = document.getElementById('aviatorStage');
  (gameStage || document.body).appendChild(popup);
}

function home() {
  isPlayingGame = false;
  stopCrashMonitor();
  if (homeBannerTimer) clearInterval(homeBannerTimer);
  homeBannerTimer = null;

  const tk777NativeWebView = /(;\s*wv\)|\bwv\b)/i.test(navigator.userAgent || '');
  const tk777AppDownloadBanner = (!tk777NativeWebView) ? `<div class="tk777-app-download" id="tk777AppDownloadBanner"><img src="/tk777-icon.svg" alt="TK777"><div class="tk777-app-download-copy"><strong>TK777 APP</strong><span class="tk777-bonus-3d">APP ডাউনলোডে ৫৮ টাকা বোনাস!</span></div><a href="/TK777-BD.apk" download="TK777-BD.apk">DOWNLOAD</a><button type="button" aria-label="বন্ধ করুন" onclick="(function(){var b=document.getElementById('tk777AppDownloadBanner');if(b)b.remove()})()">×</button></div>` : '';

  shell(`\n    <div class="home-announcement" id="homeAnnouncementBar" role="status" aria-label="TK777 ঘোষণা"><span class="home-announcement-icon" aria-hidden="true">📢</span><div class="home-announcement-viewport"><div class="home-announcement-track"><span class="home-announcement-copy">🎉 TK777-এ আপনাকে স্বাগতম! নতুন আপডেট ও আকর্ষণীয় গেম উপভোগ করুন।</span><span class="home-announcement-copy" aria-hidden="true">🎉 TK777-এ আপনাকে স্বাগতম! নতুন আপডেট ও আকর্ষণীয় গেম উপভোগ করুন।</span></div></div></div>
    ${renderHomeBanners()}

    <div class="home-money-actions"><button onclick="openHomeDeposit()">＋ Deposit</button><button onclick="openHomeWithdraw()">↗ Withdraw</button></div>
    <div class="quick">
      <button onclick="page('member')"><b>◉</b><span>Balance</span></button>
      <button onclick="page('history')"><b>▤</b><span>History</span></button>
      <button onclick="page('promotion')"><b>🎁</b><span>Rewards</span></button>
      <button onclick="page('member')"><b>♙</b><span>Account</span></button>
    </div>

    <div class="section">
      <div class="section-head">
        <span>GAME CATEGORIES</span>
        <small>ALL CATEGORIES ›</small>
      </div>
      <div class="cats">
        ${categories.map((c,i) => `
          <button class="cat" onclick="filterGames('${esc(c.id)}')">
            ${c.image_url
              ? `<img src="${esc(c.image_url)}" alt="" onerror="this.style.display='none'">`
              : `<span>${['🔥','♥','🎰','♛','⚽','🏆','♠','🐟','🎟','🎯','👑','🎁'][i%12]}</span>`}
            <b>${esc(c.name)}</b>
          </button>
        `).join('')}
      </div>
    </div>

    <div class="section">
      <div class="section-head">
        <span>🔥 HOT GAMES</span>
        <small>${homeGamesWithSlots().length} GAMES</small>
      </div>
      <div class="games">${homeGamesWithSlots().map(g => g.__tkSlotProviderName ? gameCard(g, true, g.__tkSlotProviderName) : g.id.startsWith('slot-display-') ? displaySlotCard(g) : gameCard(g)).join('')}</div>
    </div>

    <div class="section">
      <div class="notice">
        ভাগ্য পরীক্ষা করতে পছন্দের গেম বেছে নিন। TK777-এ উপভোগ করুন আকর্ষণীয় গেমিং অভিজ্ঞতা
      </div>
    </div>
  `, { topBanner: tk777AppDownloadBanner });
  setupHomeBanners();

  // Keep the home announcement synchronized with Admin changes while Home is open.
  const refreshHomeAnnouncement = () => {
    if (!document.getElementById('homeAnnouncementBar')) return false;
    api('/announcement-settings')
      .then(applyHomeAnnouncementSettings)
      .catch(() => {});
    return true;
  };
  if (window.tk777HomeAnnouncementRefreshTimer) {
    window.clearInterval(window.tk777HomeAnnouncementRefreshTimer);
  }
  refreshHomeAnnouncement();
  window.tk777HomeAnnouncementRefreshTimer = window.setInterval(() => {
    if (!refreshHomeAnnouncement()) {
      window.clearInterval(window.tk777HomeAnnouncementRefreshTimer);
      window.tk777HomeAnnouncementRefreshTimer = null;
    }
  }, 15000);
}

function favoriteIds() {
  try {
    return JSON.parse(localStorage.getItem('tk777_favorites') || '[]');
  } catch {
    return [];
  }
}

function toggleFavorite(id, el) {
  let ids = favoriteIds();
  ids = ids.includes(id) ? ids.filter(x => x !== id) : [...ids,id];
  localStorage.setItem('tk777_favorites',JSON.stringify(ids));
  if (el) el.textContent = ids.includes(id) ? '♥' : '♡';
}

const TK777_GAME_COVER_ART = {
  aviator: 'https://d204vpor8h38p3.cloudfront.net/Game_Image/287x200/Online-Casino-Instant-Game-CRAZY-Aviator.webp?v=1795234292',
  superace: 'https://slotcatalog.com/userfiles/image/games/Jili-Games/24610/Super-Ace-hot_cold.webp'
};
function openSlotGameOptions(gameId, providerName = '') {
  const game = games.find(item => item.id === gameId);
  if (!game) return toast('গেমটি পাওয়া যায়নি');
  closeSlotGameOptions();
  const overlay = document.createElement('div');
  overlay.id = 'slotGameOptionsOverlay';
  overlay.dataset.previousOverflow = document.body.style.overflow;
  overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.72);display:flex;align-items:flex-end;justify-content:center;font-family:Arial,sans-serif;';
  const sheet = document.createElement('div');
  sheet.style.cssText = 'position:relative;box-sizing:border-box;width:100%;max-width:560px;max-height:72vh;min-height:0;background:#fff;color:#222;border-radius:22px 22px 0 0;padding:0 16px calc(18px + env(safe-area-inset-bottom));';
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = '×';
  close.setAttribute('aria-label','বন্ধ করুন');
  close.style.cssText = 'position:absolute;right:18px;top:-38px;width:34px;height:34px;border:0;border-radius:50%;background:#fff;color:#222;font-size:27px;line-height:32px;box-shadow:0 2px 8px #0003;';
  close.onclick = closeSlotGameOptions;
  const info = document.createElement('div');
  info.style.cssText = 'display:flex;align-items:center;gap:12px;min-height:118px;padding-top:0;';
  const cover = document.createElement('img');
  cover.src = String(game.image_url || '');
  cover.alt = String(game.name || 'Game');
  cover.style.cssText = 'width:min(32vw,228px);height:min(32vw,228px);max-width:228px;max-height:228px;min-width:104px;min-height:104px;object-fit:cover;border-radius:16px;flex:0 0 auto;margin-top:-34px;background:#eee;';
  cover.onerror = () => { cover.style.visibility = 'hidden'; };
  const labels = document.createElement('div');
  labels.style.cssText = 'min-width:0;display:flex;flex-direction:column;gap:8px;padding-top:4px;font-size:15px;font-weight:700;overflow-wrap:anywhere;';
  const provider = document.createElement('span');
  provider.textContent = String(providerName || (String(game.game_type || '').toLowerCase() === 'jili-demo' ? 'Jili' : 'Slot'));
  const title = document.createElement('span');
  title.textContent = String(game.name || '');
  labels.append(provider,title);
  info.append(cover,labels);
  const buttons = document.createElement('div');
  buttons.style.cssText = 'display:flex;flex-direction:column;gap:10px;margin-top:12px;';
  const play = document.createElement('button');
  play.type = 'button';
  play.textContent = 'Play Now';
  play.style.cssText = 'width:100%;height:42px;border:0;border-radius:12px;background:#168fe5;color:#fff;font-size:18px;font-weight:700;';
  play.onclick = () => { closeSlotGameOptions(); jiliPlayNow(game.id); };
  const trial = document.createElement('button');
  trial.type = 'button';
  trial.textContent = 'Free Trial';
  trial.style.cssText = 'width:100%;height:42px;display:flex;align-items:center;justify-content:center;padding:0;line-height:1;border:2px solid #168fe5;border-radius:12px;background:#fff;color:#168fe5;font-size:16px;font-weight:700;';
  trial.onclick = () => startSlotFreeTrial(game.id);
  buttons.append(play,trial);
  sheet.append(info,buttons);
  overlay.append(sheet,close);
  overlay.addEventListener('click', event => { if (event.target === overlay) closeSlotGameOptions(); });
  document.body.appendChild(overlay);
  document.body.style.overflow = 'hidden';
  document.addEventListener('keydown', closeSlotGameOptionsOnEscape);
}
function startSlotFreeTrial(gameId) {
  const game = games.find(item => item.id === gameId);
  if (!game) return toast('গেমটি পাওয়া যায়নি');
  const type = String(game.game_type || '').toLowerCase();
  closeSlotGameOptions();
  if (type === 'jili-demo') return startJiliFreeTrial(gameId);
  if (type === 'provider-demo') return openProviderDemo(gameId);
  const name = String(game.name || '');
  if (type === 'aviator' || type === 'superace' || type === 'minigame' || /aviator|super\s*ace/i.test(name)) return openGame(gameId);
  if (type === 'html' && game.html_content) return openGame(gameId);
  return toast('এই গেমের Free Trial লিংক এখনো যোগ করা হয়নি');
}
function closeSlotGameOptionsOnEscape(event) {
  if (event.key === 'Escape') closeSlotGameOptions();
}
function closeSlotGameOptions() {
  const overlay = document.getElementById('slotGameOptionsOverlay');
  if (!overlay) return;
  document.body.style.overflow = overlay.dataset.previousOverflow || '';
  overlay.remove();
  document.removeEventListener('keydown', closeSlotGameOptionsOnEscape);
}

function openJiliDemo(gameId) {
  const game = games.find(item => item.id === gameId && item.game_type === 'jili-demo');
  if (!game) return toast('ডেমো গেমটি পাওয়া যায়নি');
  let target;
  try { target = new URL(String(game.html_content || '')); } catch { return toast('ডেমো লিংক সঠিক নয়'); }
  if (target.protocol !== 'https:' || target.hostname !== 'jiligames.com') return toast('শুধু JILI-এর অফিসিয়াল ডেমো লিংক অনুমোদিত');
  const pathParts = target.pathname.split('/').filter(Boolean);
  const gameNumber = pathParts[0] === 'PlusIntro' ? pathParts[1] : pathParts[0] === 'plusplayer' && pathParts[1] === 'PlusTrial' ? pathParts[2] : '';
  if (!/^\d+$/.test(gameNumber)) return toast('এই JILI ডেমোটি এমবেড করার উপযোগী লিংক নয়');

  closeJiliDemo();
  const overlay = document.createElement('div');
  overlay.id = 'jiliDemoOverlay';
  overlay.dataset.previousOverflow = document.body.style.overflow;
  overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.72);display:flex;align-items:flex-end;justify-content:center;font-family:Arial,sans-serif;';
  const sheet = document.createElement('div');
  sheet.style.cssText = 'position:relative;box-sizing:border-box;width:100%;max-width:560px;max-height:82vh;min-height:420px;background:#fff;color:#222;border-radius:26px 26px 0 0;padding:0 22px calc(28px + env(safe-area-inset-bottom));';
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = '×';
  close.setAttribute('aria-label','বন্ধ করুন');
  close.style.cssText = 'position:absolute;right:24px;top:-48px;width:42px;height:42px;border:0;border-radius:50%;background:#fff;color:#222;font-size:32px;line-height:38px;box-shadow:0 2px 8px #0003;';
  close.onclick = closeJiliDemo;

  const info = document.createElement('div');
  info.style.cssText = 'display:flex;align-items:center;gap:14px;min-height:205px;padding-top:0;';
  const cover = document.createElement('img');
  cover.src = String(game.image_url || '');
  cover.alt = String(game.name || 'JILI game');
  cover.style.cssText = 'width:min(36vw,228px);height:min(36vw,228px);max-width:228px;max-height:228px;min-width:132px;min-height:132px;object-fit:cover;border-radius:22px;flex:0 0 auto;margin-top:-48px;background:#eee;';
  cover.onerror = () => { cover.style.visibility = 'hidden'; };
  const labels = document.createElement('div');
  labels.style.cssText = 'min-width:0;display:flex;flex-direction:column;gap:12px;padding-top:8px;font-size:17px;font-weight:700;overflow-wrap:anywhere;';
  const provider = document.createElement('span');
  provider.textContent = 'Jili';
  const title = document.createElement('span');
  title.textContent = String(game.name || '');
  labels.append(provider,title);
  info.append(cover,labels);

  const buttons = document.createElement('div');
  buttons.style.cssText = 'display:flex;flex-direction:column;gap:14px;margin-top:22px;';
  const play = document.createElement('button');
  play.type = 'button';
  play.textContent = 'Play Now';
  play.style.cssText = 'width:100%;height:74px;border:0;border-radius:20px;background:#168fe5;color:#fff;font-size:24px;font-weight:700;';
  play.onclick = () => jiliPlayNow(game.id);
  const trial = document.createElement('button');
  trial.type = 'button';
  trial.textContent = 'Free Trial';
  trial.style.cssText = 'width:100%;height:74px;border:2px solid #168fe5;border-radius:20px;background:#fff;color:#168fe5;font-size:24px;font-weight:700;';
  trial.onclick = () => startJiliFreeTrial(game.id);
  buttons.append(play,trial);
  sheet.append(info,buttons);
  overlay.append(sheet,close);
  overlay.addEventListener('click', event => { if (event.target === overlay) closeJiliDemo(); });
  document.body.appendChild(overlay);
  document.body.style.overflow = 'hidden';
  document.addEventListener('keydown', closeJiliDemoOnEscape);
}

function startJiliFreeTrial(gameId) {
  const game = games.find(item => item.id === gameId && item.game_type === 'jili-demo');
  if (!game) return toast('ডেমো গেমটি পাওয়া যায়নি');
  let target;
  try { target = new URL(String(game.html_content || '')); } catch { return toast('ডেমো লিংক সঠিক নয়'); }
  const pathParts = target.pathname.split('/').filter(Boolean);
  const gameNumber = pathParts[0] === 'PlusIntro' ? pathParts[1] : pathParts[0] === 'plusplayer' && pathParts[1] === 'PlusTrial' ? pathParts[2] : '';
  if (target.protocol !== 'https:' || target.hostname !== 'jiligames.com' || !/^\d+$/.test(gameNumber)) return toast('JILI ডেমো লিংক সঠিক নয়');
  const trialUrl = 'https://jiligames.com/plusplayer/PlusTrial/' + gameNumber + '/en-US';

  if (!document.querySelector('link[data-jili-preconnect]')) {
    const dns = document.createElement('link');
    dns.rel = 'dns-prefetch';
    dns.href = '//jiligames.com';
    dns.dataset.jiliPreconnect = 'dns';
    document.head.appendChild(dns);
    const preconnect = document.createElement('link');
    preconnect.rel = 'preconnect';
    preconnect.href = 'https://jiligames.com';
    preconnect.crossOrigin = 'anonymous';
    preconnect.dataset.jiliPreconnect = 'true';
    document.head.appendChild(preconnect);
  }

  closeJiliDemo();
  const overlay = document.createElement('div');
  overlay.id = 'jiliDemoOverlay';
  overlay.dataset.previousOverflow = document.body.style.overflow;
  overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#000;display:flex;flex-direction:column;';
  const bar = document.createElement('div');
  bar.style.cssText = 'height:48px;min-height:48px;background:#101010;display:flex;align-items:center;justify-content:space-between;padding:0 14px;color:#fff;font:600 14px Arial,sans-serif;';
  bar.innerHTML = '<span>JILI DEMO</span>';
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = '✕';
  close.setAttribute('aria-label','Close demo');
  close.style.cssText = 'border:0;border-radius:8px;background:#292929;color:#fff;font-size:22px;width:38px;height:36px;';
  close.onclick = closeJiliDemo;
  bar.appendChild(close);
  const frame = document.createElement('iframe');
  frame.loading = 'eager';
  frame.fetchPriority = 'high';
  frame.src = trialUrl;
  frame.title = String(game.name || 'JILI Demo');
  frame.allow = 'autoplay; fullscreen; gamepad; clipboard-read; clipboard-write';
  frame.allowFullscreen = true;
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.style.cssText = 'display:block;flex:1;width:100%;height:calc(100% - 48px);border:0;background:#000;';
  overlay.append(bar,frame);
  document.body.appendChild(overlay);
  document.body.style.overflow = 'hidden';
  document.addEventListener('keydown', closeJiliDemoOnEscape);
}

async function jiliPlayNow(gameId) {
  if (!token) {
    closeJiliDemo();
    showAuth();
    toast('Play Now ব্যবহার করতে Login করুন');
    return;
  }
  let hasSuccessfulDeposit = false;
  try {
    const data = await api('/me');
    if (data?.user) {
      me = data.user;
      hasSuccessfulDeposit = !!data.user.has_successful_deposit;
    }
  } catch (_) {
    return toast('তথ্য যাচাই করা যায়নি। আবার চেষ্টা করুন।');
  }
  closeJiliDemo();
  const existing = document.getElementById('gameDepositPopup');
  if (existing) existing.remove();
  if (gameDepositPopupTimer) clearTimeout(gameDepositPopupTimer);
  const popup = document.createElement('div');
  popup.id = 'gameDepositPopup';
  popup.className = 'game-deposit-overlay';
  popup.innerHTML = hasSuccessfulDeposit ? `
    <div class="game-deposit-modal" role="dialog" aria-modal="true" aria-labelledby="gameDepositTitle">
      <button class="game-deposit-close" type="button" aria-label="বন্ধ করুন" onclick="closeGameDepositPopup()">×</button>
      <div class="game-deposit-icon">৳</div>
      <h3 id="gameDepositTitle">সর্বনিম্ন ডিপোজিট ২০০ টাকা</h3>
      <p>এই গেম খেলতে সর্ব নিম্ন ২০০ টাকা ডিপোজিট করতে হবে।</p>
      <button class="game-deposit-button" type="button" onclick="closeGameDepositPopup();page('deposit')">ডিপোজিট</button>
    </div>` : `
    <div class="game-deposit-modal" role="dialog" aria-modal="true" aria-labelledby="gameDepositTitle">
      <button class="game-deposit-close" type="button" aria-label="বন্ধ করুন" onclick="closeGameDepositPopup()">×</button>
      <div class="game-deposit-icon">＋</div>
      <h3 id="gameDepositTitle">আগে ডিপোজিট করুন</h3>
      <p>এই গেমটি খেলতে আগে ডিপোজিট করে অনুমোদন নিতে হবে।</p>
      <button class="game-deposit-button" type="button" onclick="closeGameDepositPopup();page('deposit')">ডিপোজিট</button>
    </div>`;
  document.body.appendChild(popup);
}

function openProviderDemo(gameId) {
  const game = games.find(item => item.id === gameId && item.game_type === 'provider-demo');
  if (!game) return toast('ডেমো গেমটি পাওয়া যায়নি');
  let target;
  try { target = new URL(String(game.html_content || '')); } catch { return toast('ডেমো লিংক সঠিক নয়'); }
  if (target.protocol !== 'https:' || target.hostname !== 'demojoy.com' || !target.pathname.startsWith('/en/games/')) {
    return toast('শুধু যাচাইকৃত ডেমো পেজ অনুমোদিত');
  }
  closeProviderDemo();
  const overlay = document.createElement('div');
  overlay.id = 'providerDemoOverlay';
  overlay.dataset.previousOverflow = document.body.style.overflow;
  overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#000;display:flex;flex-direction:column;';
  const bar = document.createElement('div');
  bar.style.cssText = 'height:48px;min-height:48px;background:#101010;display:flex;align-items:center;justify-content:space-between;padding:0 14px;color:#fff;font:600 14px Arial,sans-serif;';
  const label = document.createElement('span');
  label.textContent = String(game.name || 'DEMO GAME');
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = '✕';
  close.setAttribute('aria-label','Close demo');
  close.style.cssText = 'border:0;border-radius:8px;background:#292929;color:#fff;font-size:22px;width:38px;height:36px;';
  close.onclick = closeProviderDemo;
  bar.append(label,close);
  const frame = document.createElement('iframe');
  frame.loading = 'eager';
  frame.src = target.href;
  frame.title = String(game.name || 'Provider Demo');
  frame.allow = 'autoplay; fullscreen; gamepad';
  frame.allowFullscreen = true;
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.style.cssText = 'display:block;flex:1;width:100%;height:calc(100% - 48px);border:0;background:#000;';
  overlay.append(bar,frame);
  document.body.appendChild(overlay);
  document.body.style.overflow = 'hidden';
  document.addEventListener('keydown', closeProviderDemoOnEscape);
}
function closeProviderDemoOnEscape(event) {
  if (event.key === 'Escape') closeProviderDemo();
}
function closeProviderDemo() {
  const overlay = document.getElementById('providerDemoOverlay');
  if (!overlay) return;
  document.body.style.overflow = overlay.dataset.previousOverflow || '';
  overlay.remove();
  document.removeEventListener('keydown', closeProviderDemoOnEscape);
}

function closeJiliDemoOnEscape(event) {
  if (event.key === 'Escape') closeJiliDemo();
}

function closeJiliDemo() {
  const overlay = document.getElementById('jiliDemoOverlay');
  if (!overlay) return;
  document.body.style.overflow = overlay.dataset.previousOverflow || '';
  overlay.remove();
  document.removeEventListener('keydown', closeJiliDemoOnEscape);
}

function gameCard(g, slotOptions = false, slotProviderName = '') {
  const type = String(g.game_type || '').toLowerCase();
  const name = String(g.name || '').toLowerCase();
  const id = String(g.id || '').toLowerCase();
  const playableException = type === 'aviator' || /aviator/i.test(name) || type === 'minigame';
  const cardClick = slotOptions ? `openSlotGameOptions('${esc(g.id)}','${esc(slotProviderName)}')` : type === 'jili-demo' ? `openJiliDemo('${esc(g.id)}')` : type === 'provider-demo' ? `openProviderDemo('${esc(g.id)}')` : playableException ? `openGame('${esc(g.id)}')` : 'showGameDepositPopup()';
  const liveArt = {
    'european-roulette': ['🎡', 'EUROPEAN ROULETTE', 'live-roulette'],
    'baccarat': ['🃏', 'BACCARAT', 'live-cards'],
    'live-roulette': ['🎯', 'LIVE ROULETTE', 'live-roulette'],
    'live-blackjack': ['♠️', 'LIVE BLACKJACK', 'live-cards'],
    'live-baccarat': ['♦️', 'LIVE BACCARAT', 'live-cards'],
    'evo-crazy-time': ['🎡', 'CRAZY TIME', 'live-show'],
    'evo-funky-time': ['🪩', 'FUNKY TIME', 'live-show'],
    'evo-disco-balls': ['🪩', 'DISCO BALLS', 'live-show'],
    'evo-mega-ball': ['🔮', 'MEGA BALL', 'live-show'],
    'evo-dream-catcher': ['🌙', 'DREAM CATCHER', 'live-show'],
    'evo-lightning-roulette': ['⚡', 'LIGHTNING ROULETTE', 'live-show'],
    'evo-monopoly-live': ['🏙️', 'MONOPOLY LIVE', 'live-show'],
    'evo-deal-or-no-deal': ['💼', 'DEAL OR NO DEAL', 'live-show'],
    'evo-crazy-coin-flip': ['🪙', 'CRAZY COIN FLIP', 'live-show'],
    'evo-xxx-lightning': ['⚡', 'XXXTREME LIGHTNING', 'live-show']
  };
  const live = liveArt[id] || (type === 'evolution-demo' ? ['🎲', name.toUpperCase(), 'live-show'] : type === 'live' && /roulette/.test(name)
    ? ['🎡', name.toUpperCase(), 'live-roulette']
    : type === 'live' && /blackjack/.test(name)
      ? ['♠️', name.toUpperCase(), 'live-cards']
      : type === 'live' && /baccarat/.test(name)
        ? ['🃏', name.toUpperCase(), 'live-cards'] : null);
  const officialCover = /aviator/.test(name) || type === 'aviator'
    ? TK777_GAME_COVER_ART.aviator
    : /super\s*ace/.test(name) || type === 'superace'
      ? TK777_GAME_COVER_ART.superace
      : '';
  const liveCoverArt = {
    'evo-crazy-time': 'https://games.evolution.com/wp-content/uploads/2023/03/crazy-time-logo.svg',
    'evo-funky-time': 'https://games.evolution.com/wp-content/uploads/2023/05/funky_time_logo_eng_2023_01.svg',
    'evo-disco-balls': 'https://games.evolution.com/wp-content/uploads/2026/07/disco_balls_ui_logo_eng_2026_05.svg',
    'evo-mega-ball': 'https://games.evolution.com/wp-content/uploads/2023/03/mega-ball-logo.svg',
    'evo-dream-catcher': 'https://games.evolution.com/wp-content/uploads/2023/03/dream-catcher-logo.svg',
    'evo-lightning-roulette': 'https://games.evolution.com/wp-content/uploads/2023/03/lightning-roulette-logo.svg',
    'evo-monopoly-live': 'https://games.evolution.com/wp-content/uploads/2023/03/monopoly-live-game-logo.png',
    'evo-deal-or-no-deal': 'https://games.evolution.com/wp-content/uploads/2023/03/deal-or-no-deal-logo.svg',
    'evo-crazy-coin-flip': 'https://games.evolution.com/wp-content/uploads/2023/05/crazy-coin-flip-logo-s-1.png',
    'evo-xxx-lightning': 'https://games.evolution.com/wp-content/uploads/2023/03/xxxtreme-lightning-roulette-logo.svg'
  };
  const cover = g.image_url || officialCover || liveCoverArt[id] || '';
  const placeholder = live
    ? `<div class="placeholder live-game-cover ${live[2]}"><span>${live[0]}</span><small>${esc(live[1])}</small></div>`
    : `<div class="placeholder">${type === 'aviator' ? '✈️' : type === 'superace' ? '🂡' : '🎮'}</div>`;
  return `
    <button class="game" onclick="${cardClick}">
      <span class="favorite-toggle"
        onclick="event.stopPropagation();toggleFavorite('${esc(g.id)}',this)">
        ${favoriteIds().includes(g.id) ? '♥' : '♡'}
      </span>
      ${cover
        ? `<img ${live ? 'class="live-game-logo"' : ''} src="${esc(cover)}" data-fallback="${esc(liveCoverArt[id] || '')}" alt="${esc(g.name)}" loading="lazy" onerror="if(this.dataset.fallback && this.src!==this.dataset.fallback){this.src=this.dataset.fallback}else{this.style.display='none'}">`
        : placeholder}
      <strong>${esc(g.name)}</strong>
      <small>${type === 'jili-demo' ? 'OFFICIAL JILI DEMO' : live ? 'LIVE CASINO' : type === 'aviator' ? 'CRASH GAME' : type === 'superace' ? 'CARD GAME' : 'ARCADE GAME'}</small>
    </button>`;
}

// Display-only Slot cards; no game files or play links yet.
const displaySlotGames = [
  {id:'slot-display-super-elements',name:'Super Elements',mark:'⚡',tone:'elements'},
  {id:'slot-display-azteca-legacy',name:'Azteca Legacy',mark:'☀',tone:'azteca'},
  {id:'slot-display-flyx',name:'FlyX',mark:'✈',tone:'flyx'},
  {id:'slot-display-magic-ace',name:'Magic Ace',mark:'♣',tone:'magic'},
  {id:'slot-display-circus-joker',name:'Circus Joker',mark:'🃏',tone:'circus'},
  {id:'slot-display-fortune-gems-3',name:'Fortune Gems 3',mark:'💎',tone:'fortune'},
  {id:'slot-display-super-ace-ii',name:'Super Ace II',mark:'♛',tone:'ace2'},
  {id:'slot-display-boxing-king',name:'Boxing King',mark:'🥊',tone:'boxing'},
  {id:'slot-display-super-ace-deluxe',name:'Super Ace Deluxe',mark:'♛',tone:'deluxe'},
  {id:'slot-display-dragon-gems',name:'Dragon Gems',mark:'🐉',tone:'dragon'},
  {id:'slot-display-treasures-of-aztec',name:'Treasures of Aztec',mark:'☀',tone:'treasures'},
  {id:'slot-display-anubis-wrath',name:'Anubis Wrath',mark:'𓃥',tone:'anubis'},
  {id:'slot-display-golden-empire',name:'Golden Empire',mark:'👑',tone:'azteca'},
  {id:'slot-display-money-coming',name:'Money Coming',mark:'💰',tone:'fortune'},
  {id:'slot-display-fortune-gems',name:'Fortune Gems',mark:'💎',tone:'fortune'},
  {id:'slot-display-fortune-gems-2',name:'Fortune Gems 2',mark:'💎',tone:'fortune'},
  {id:'slot-display-devil-fire-2',name:'Devil Fire 2',mark:'🔥',tone:'flyx'},
  {id:'slot-display-zeus',name:'Zeus',mark:'⚡',tone:'elements'},
  {id:'slot-display-wild-ace',name:'Wild Ace',mark:'🂡',tone:'ace2'},
  {id:'slot-display-golden-bank',name:'Golden Bank',mark:'🏦',tone:'deluxe'},
  {id:'slot-display-party-night',name:'Party Night',mark:'🎉',tone:'circus'},
  {id:'slot-display-lucky-goldbricks',name:'Lucky Goldbricks',mark:'🧱',tone:'treasures'},
  {id:'slot-display-mahjong-ways',name:'Mahjong Ways',mark:'🀄',tone:'elements'},
  {id:'slot-display-mahjong-ways-2',name:'Mahjong Ways 2',mark:'🀄',tone:'elements'},
  {id:'slot-display-fortune-tiger',name:'Fortune Tiger',mark:'🐯',tone:'fortune'},
  {id:'slot-display-fortune-ox',name:'Fortune Ox',mark:'🐂',tone:'azteca'},
  {id:'slot-display-fortune-rabbit',name:'Fortune Rabbit',mark:'🐇',tone:'magic'},
  {id:'slot-display-lucky-neko',name:'Lucky Neko',mark:'🐱',tone:'fortune'},  {id:'slot-display-dragon-hatch',name:'Dragon Hatch',mark:'🐉',tone:'dragon'},  {id:'slot-display-ganesha-fortune',name:'Ganesha Fortune',mark:'🐘',tone:'treasures'},  {id:'slot-display-wild-bandito',name:'Wild Bandito',mark:'🤠',tone:'flyx'},
  {id:'slot-display-ways-of-the-qilin',name:'Ways of the Qilin',mark:'🐉',tone:'anubis'}
];

// Verified game artwork. Admin-uploaded artwork takes priority over these defaults.
const TK777_SLOT_LOGOS = {
  'slot-display-super-elements': 'https://fachaigaming.com/uploads/d5b58980-9bdc-4e61-9584-bc01d71e1ddd-22055_feature-front_en.webp',
  'slot-display-flyx': 'https://www.fluffyspins.com/images/local/misc/FlyXSlotCrashStyleCasinoGame.jpg',
  'slot-display-treasures-of-aztec': 'https://www.casinoplus.com.ph/cp-games/game/pg/treasures-of-aztec/icon.png',
  'slot-display-anubis-wrath': 'https://casinocompendium.com/wp-content/uploads/2024/05/PG-Soft-releases-Anubis-Wrath.jpg',
  'slot-display-mahjong-ways-2': 'https://www.casinomeerkat.com/_next/image?q=100&url=https%3A%2F%2Fv2-prod-supabase.casinomeerkat.com%2Fstorage%2Fv1%2Fobject%2Fpublic%2Fimages%2Fmahjong-ways-2_demo_slot.webp%3Fv%3D1750968003876&w=1920',
  'slot-display-wild-bandito': 'https://www.casinos.com/cdn-cgi/image/f%3Dwebp%2Cq%3D86%2Cg%3Dauto/https%3A/objects.kaxmedia.com/genesis/wild-bandito-slot.jpg?v=d254865b199cf6775b2b2a9f0027a69e9a3cb105',
  'slot-display-circus-joker': 'https://www.ph-golden-panda.com/casino/images/circus-joker-4096.webp',
  'slot-display-fortune-gems-3': 'https://www.jiligames.shop/Games%20_%20JILI%20Games_files/bPW0fMkqGM6aXc0p4UeegcJp6kGI1L1vvYwqe0oa.png',
  'slot-display-super-ace-ii': 'https://www.ph-royal-panda.com/casino/images/super-ace-ii.webp',
  'slot-display-boxing-king': 'https://www.jiligames.shop/Games%20_%20JILI%20Games_files/7aygh0MAxhIcoy8eEQLaiEi2YkALj8vzQL5eAVz3.png',
  'slot-display-super-ace-deluxe': 'https://www.jiligames.shop/Games%20_%20JILI%20Games_files/wyk22swsN05seukkxRdqAjzOIZCwhkvsUGFedrC6.png',
  'slot-display-golden-empire': 'https://www.jiligames.shop/Games%20_%20JILI%20Games_files/hGWLb9j2LOPPHyKFxKV2iiFb6ZUyTqvqVDkIhtPi.png',
  'slot-display-money-coming': 'https://www.newvvjl.net/casino/images/money-coming.webp',
  'slot-display-fortune-gems': 'https://www.bejilifish.net/casino/images/fortune-gems.webp',
  'slot-display-fortune-gems-2': 'https://www.jiligames.shop/Games%20_%20JILI%20Games_files/KZv0aJk9dsNFcVWIfOPPhtZ22NVxM1rhpGr1ZI9k.png',
  'slot-display-devil-fire-2': 'https://www.jiligames.shop/Games%20_%20JILI%20Games_files/j5wu4aZMm9X8b1w9sg8cDFprm9hSfcxzYV3H7LMO.png',
  'slot-display-zeus': 'https://www.jiligames.shop/Games%20_%20JILI%20Games_files/MBHlzTphKgp5qXO9qwVxxsCXEghEZeJm0YySTchp.png',
  'slot-display-wild-ace': 'https://miro.medium.com/v2/resize%3Afit%3A623/1%2AtkK6fXUpd3p2lDbdnQwgXw.png',
  'slot-display-fortune-tiger': 'https://resourcesbr.sbcnoticias.com/sbcnoticiasbr/sites/3/2026/06/Onde-Jogar-O-Jogo-do-Tigrinho.jpg',
  'slot-display-fortune-ox': 'https://es-mx.fortune-ox.online/image/fortune-ox-logo-poster.webp',
  'slot-display-fortune-rabbit': 'https://apostas.gazetaesportiva.com/static/wp/imagem-destaque-fortune-rabbit-2.webp',
  'slot-display-lucky-neko': 'https://slotcatalog.com/userfiles/image/games/PG-Soft/19433/Lucky-Neko-1_sq.jpg',
  'slot-display-dragon-hatch': 'https://slotslaunch.nyc3.digitaloceanspaces.com/18193/dragon-hatch.jpg',
  'slot-display-ganesha-fortune': 'https://www.play-mx.com/casino/images/pgs-ganesha-fortune.webp',
  'slot-display-mahjong-ways': 'https://media.leovegas.com/images/games/mahjong-ways/mahjong-ways-tile-auth.jpg?tr=w-800',
  'slot-display-azteca-legacy': 'https://auth.spindex.net/storage/v1/object/public/slot-thumbnails/azteca-legacy.webp',
  'slot-display-magic-ace': 'https://assets.socino.com/game/magic-ace-66e93a311c73e24c12d4150e/magic-ace-thumb-en.webp',
  'slot-display-dragon-gems': 'https://img.rationalcdn.com/starsweb/prod/43384_0.png',
  'slot-display-golden-bank': 'https://wbgame.jlfafafa3.com/All-In-One/production/img/jiliPlusPlayer/games/CzjCNYAOnopzNiDJgdfg7I6ZqWoO2bwqxGRMV8t5.png',
  'slot-display-party-night': 'https://www.jiligames.games/wp-content/uploads/2022/07/Party-Night.png',
  'slot-display-lucky-goldbricks': 'https://wbgame.jlfafafa3.com/All-In-One/production/img/jiliPlusPlayer/games/wb6WqSCuNMSdhjDBksI5jFNlUPDuJiOsT5nO0UCB.png',
  'slot-display-ways-of-the-qilin': 'https://surebet247.com/static/img/icons/PG%20Soft/ways-of-the-qilin.png'
};

function displaySlotCard(g) {
  const image = slotDisplayImages[g.id] || TK777_SLOT_LOGOS[g.id] || '';
  const art = image
    ? '<img class="slot-admin-image" src="' + esc(image) + '" alt="' + esc(g.name) + '" loading="lazy" onerror="this.style.display=\'none\'">'
    : '<div class="slot-poster slot-' + esc(g.tone) + '"><span class="slot-poster-mark">' + g.mark + '</span></div>';
  const exempt = /super\s*ace/i.test(String(g.name || ''));
  const clickAction = exempt ? '' : ' onclick="showGameDepositPopup()"';
  return '<div class="game display-slot-game" role="button" tabindex="0" aria-label="' + esc(g.name) + '"' + clickAction + '><div class="slot-art">' + art + '</div><strong>' + esc(g.name) + '</strong><small>SLOT GAME</small></div>';
}

function isLiveGame(g) {
  const type = String(g?.game_type || '').toLowerCase();
  const id = String(g?.id || '').toLowerCase();
  return type === 'live' || type === 'evolution-demo' || id.startsWith('evo-') || id.startsWith('live-');
}

function slotProviderGameList(provider) {
  const providerDemoPrefix = ({'pg-soft':'pg-','pragmatic':'pp-','yellow-bat':'yb-','habanero':'hb-','jdb':'jdb-','hacksaw':'hsw-','funky':'fg-'})[provider.id] || '';
  return provider.id === 'jili'
    ? games.filter(g => String(g.game_type || '').toLowerCase() === 'jili-demo')
    : games.filter(g => (providerDemoPrefix && String(g.game_type || '').toLowerCase() === 'provider-demo' && String(g.id || '').startsWith(providerDemoPrefix)) || g.category_id === 'slot-' + provider.id || String(g.provider_id || g.provider || g.game_provider || '').toLowerCase() === provider.id);
}

function homeGamesWithSlots() {
  const providerLists = SLOT_GAME_PROVIDERS.map(provider => ({provider, games: slotProviderGameList(provider)}));
  const providerGameIds = new Set(providerLists.flatMap(item => item.games.map(g => g.id)));
  const homeProviderCopies = providerLists.flatMap(({provider, games: providerGames}) =>
    providerGames.slice(0, Math.ceil(providerGames.length / 2)).map(g => ({...g, __tkSlotProviderName: provider.name}))
  );
  const list = games.filter(g => !providerGameIds.has(g.id) && g.game_type !== 'jili-demo' && (!isLiveGame(g) || String(g.game_type || '').toLowerCase() === 'minigame'));
  const superAceIndex = list.findIndex(g => /super\s*ace/i.test(String(g.name || '')));
  const insertAt = superAceIndex < 0 ? list.length : superAceIndex + 1;
  list.splice(insertAt, 0, ...homeProviderCopies, ...displaySlotGames.filter(g => !slotDisplayHidden.includes(g.id)));
  return list;
}

const SLOT_GAME_PROVIDERS = [
  {id:'jili',name:'JILI',logo:'https://img.capalangresource.com/images/public/cpwl/footer/SLOT/JILI/footer_default_JILI.webp?v=20261124101028'},
  {id:'pg-soft',name:'PG SOFT',logo:'https://img.capalangresource.com/images/public/cpwl/footer/SLOT/PGSS/footer_default_PGSS.webp?v=20261124101028'},
  {id:'yellow-bat',name:'YELLOW BAT',logo:'https://www.yellowbat.com/icons/brand/logo-header.webp'},
  {id:'amigo',name:'AMIGO',logo:'https://img.capalangresource.com/images/public/cpwl/footer/SLOT/AMIGO/footer_default_AMIGO.webp?v=20261124101028'},
  {id:'jdb',name:'JDB',logo:'https://img.capalangresource.com/images/public/cpwl/footer/SLOT/JDB/footer_default_JDB.webp?v=20261124101028'},
  {id:'pragmatic',name:'PRAGMATIC PLAY',logo:'https://img.capalangresource.com/images/public/cpwl/footer/SLOT/PPDSO/footer_default_PPDSO.webp?v=20261124101028'},
  {id:'dstplay',name:'DSTPLAY',logo:'https://img.capalangresource.com/images/public/cpwl/footer/SLOT/DSTPLAY/footer_default_DSTPLAY.webp?v=20261124101028'},
  {id:'habanero',name:'HABANERO',logo:'https://img.capalangresource.com/images/public/cpwl/footer/SLOT/HBRDS/footer_default_HBRDS.webp?v=20261124101028'},
  {id:'hacksaw',name:'HACKSAW',logo:'https://img.capalangresource.com/images/public/cpwl/footer/SLOT/HACKSAW/footer_default_HACKSAW.webp?v=20261124101028'},
  {id:'smartsoft',name:'SMARTSOFT',logo:'https://img.capalangresource.com/images/public/cpwl/footer/SLOT/SMARTS/footer_default_SMARTS.webp?v=20261124101028'},
  {id:'funky',name:'FUNKY GAMES',logo:'https://resourceshub.cc/images/public/cpwl/companyProvider/JILI77_NPR/SLOT/provider_FKY.webp?v=20260610030034'},
  {id:'mascot',name:'MASCOT GAMING',logo:'https://resourceshub.cc/images/public/cpwl/companyProvider/JILI77_NPR/SLOT/provider_MASCOT.webp?v=20260610030034'}
];
function slotProviderPage(providerId = 'jili') {
  const previousProviderScroll = document.querySelector('.slot-provider-strip')?.scrollLeft || 0;
  const provider = SLOT_GAME_PROVIDERS.find(p => p.id === providerId) || SLOT_GAME_PROVIDERS[0];
  isPlayingGame = false;
  stopCrashMonitor();
  const list = slotProviderGameList(provider);
  shell(`
    <div class="page slot-provider-page">
      <div class="section-head slot-provider-heading">
        <button type="button" onclick="home()" aria-label="Back">‹</button>
        <span>SLOT GAMES</span>
        <small>${list.length} GAMES</small>
      </div>
      <div class="slot-provider-strip" aria-label="Game providers">
        ${SLOT_GAME_PROVIDERS.map(p => `
          <button type="button" class="slot-provider-item ${p.id === provider.id ? 'active' : ''}" onclick="slotProviderPage('${p.id}')" aria-pressed="${p.id === provider.id ? 'true' : 'false'}">
            <span class="slot-provider-logo">${p.logo ? `<img src="${p.logo}" alt="${esc(p.name)}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.hidden=false"><b hidden>${esc(p.name)}</b>` : `<b class="slot-provider-wordmark">${esc(p.name)}</b>`}</span>
            <small>${esc(p.name)}</small>
          </button>
        `).join('')}
      </div>
      <div class="section-head slot-provider-games-heading">
        <span>${esc(provider.name)}</span>
        <small>${list.length} GAMES</small>
      </div>
      <div class="games">
        ${list.map(g => gameCard(g, true, provider.name)).join('') || '<p class="muted slot-provider-empty">এই প্রোভাইডারের গেম এখনো যোগ করা হয়নি।</p>'}
      </div>
    </div>
  `);
  requestAnimationFrame(() => {
    const strip = document.querySelector('.slot-provider-strip');
    if (strip) strip.scrollLeft = previousProviderScroll;
  });
}

function filterGames(id) {
  isPlayingGame = false;
  const c = categories.find(x => x.id === id);
  const categoryName = String(c?.name || '');
  const isSlotsCategory = /slot/i.test(categoryName);
  if (isSlotsCategory) return slotProviderPage('jili');
  const isLiveCategory = /live/i.test(categoryName);
  const categoryGames = games.filter(g => g.category_id === id);
  const list = id === 'favorites'
    ? games.filter(g => favoriteIds().includes(g.id) && !isLiveGame(g))
    : [...categoryGames.filter(g => isLiveCategory ? isLiveGame(g) : !isLiveGame(g)), ...(isSlotsCategory ? displaySlotGames.filter(g => !slotDisplayHidden.includes(g.id)) : [])];

  stopCrashMonitor();

  shell(`
    <div class="page">
      <div class="section-head">
        <span>${esc(c?.name || 'Games')}</span>
        <small>${list.length} GAMES</small>
      </div>
      <div class="games${isLiveCategory ? " live-games-grid" : ""}">
        ${list.map(g => g.id.startsWith('slot-display-') ? displaySlotCard(g) : gameCard(g)).join('') || '<p class="muted">এই ক্যাটাগরিতে এখনো গেম যোগ করা হয়নি।</p>'}
      </div>
      <button class="secondary" onclick="home()">ফিরে যান</button>
    </div>
  `);
}

/* LOGIN AND REGISTER */

function showAuth() {
  isPlayingGame = false;
  stopCrashMonitor();
  shell(`
    <div class="page"><div class="card auth-card">
      <h2>Welcome to TK777</h2>
      <div class="tabs">
        <button id="loginTab" class="active" onclick="authMode('login')">Login</button>
        <button id="registerTab" onclick="authMode('register')">Create Account</button>
      </div>
      <style>
        .password-field{position:relative;display:flex;align-items:center}
        .password-field .field{width:100%;padding-right:48px}
        .password-toggle{position:absolute;right:8px;top:50%;transform:translateY(-50%);width:36px;height:36px;padding:0;border:0;background:transparent;color:inherit;display:grid;place-items:center;cursor:pointer}
        .password-toggle svg{width:20px;height:20px}
      </style>
      <form id="authform">
        <label>মোবাইল নম্বর</label>
        <input class="field" name="phone" type="tel" inputmode="numeric" required autocomplete="tel" placeholder="01XXXXXXXXX">
        <label>Password</label>
        <div class="password-field">
          <input class="field" name="password" type="password" minlength="6" maxlength="128" required autocomplete="current-password" placeholder="কমপক্ষে ৬ অক্ষর">
          <button class="password-toggle" type="button" data-toggle-password="password" aria-label="পাসওয়ার্ড দেখান" title="পাসওয়ার্ড দেখান"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A11.8 11.8 0 0 1 12 5c6.4 0 10 7 10 7a16 16 0 0 1-3.1 3.8"/><path d="M6.2 6.2C3.6 8 2 12 2 12s3.6 7 10 7a10.8 10.8 0 0 0 4-.8"/></svg></button>
        </div>
        <div id="confirmPasswordWrap" class="hidden">
          <label>Confirm Password</label>
          <div class="password-field">
            <input class="field" name="confirmPassword" type="password" minlength="6" maxlength="128" autocomplete="new-password" placeholder="পাসওয়ার্ড আবার লিখুন">
            <button class="password-toggle" type="button" data-toggle-password="confirmPassword" aria-label="কনফার্ম পাসওয়ার্ড দেখান" title="পাসওয়ার্ড দেখান"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A11.8 11.8 0 0 1 12 5c6.4 0 10 7 10 7a16 16 0 0 1-3.1 3.8"/><path d="M6.2 6.2C3.6 8 2 12 2 12s3.6 7 10 7a10.8 10.8 0 0 0 4-.8"/></svg></button>
          </div>
        </div>
        <button class="primary" id="authSubmit">Login</button>
      </form>
      <button type="button" class="auth-forgot-button" id="authForgotButton" onclick="openCustomerServicePopup()">Forgot Password?</button>
      <p class="muted" id="authHint">লগইন করুন</p>
    </div></div>`);
  authMode('login');
}
let mode = 'login';
function authMode(m) {
  mode = m;
  const currentMode = m;
  const f = $('#authform');
  if (!f) return;
  const authCard = f.closest('.auth-card');
  if (authCard) {
    authCard.classList.remove('auth-login-mode','auth-register-mode');
    void authCard.offsetWidth;
    authCard.classList.add(m === 'register' ? 'auth-register-mode' : 'auth-login-mode');
  }
  $('#confirmPasswordWrap').classList.toggle('hidden',m !== 'register');
  f.elements.confirmPassword.required = m === 'register';
  f.elements.password.autocomplete = m === 'register' ? 'new-password' : 'current-password';
  $('#loginTab').classList.toggle('active',m === 'login');
  $('#registerTab').classList.toggle('active',m === 'register');
  $('#authSubmit').textContent = m === 'register' ? 'Create Account' : 'Login';
  $('#authHint').textContent = m === 'register' ? 'রেজিষ্ট্রেশন করুন' : 'লগইন করুন';
  const forgotButton = $('#authForgotButton');
  if (forgotButton) forgotButton.hidden = m !== 'login';
  f.querySelectorAll('[data-toggle-password]').forEach(btn => {
    btn.onclick = () => {
      const input = f.querySelector('[name="' + btn.dataset.togglePassword + '"]');
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.setAttribute('aria-label', show ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখান');
      btn.title = show ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখান';
      btn.innerHTML = show
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A11.8 11.8 0 0 1 12 5c6.4 0 10 7 10 7a16 16 0 0 1-3.1 3.8"/><path d="M6.2 6.2C3.6 8 2 12 2 12s3.6 7 10 7a10.8 10.8 0 0 0 4-.8"/></svg>';
    };
  });
  f.onsubmit = async e => {
    e.preventDefault();
    const notificationPermissionPromise = currentMode === 'login' ? requestUserNotificationPermission(true) : null;
    const passwordInput = f.querySelector('input[name="password"]');
    const confirmInput = f.querySelector('input[name="confirmPassword"]');
    const password = passwordInput.value;
    const confirmPassword = confirmInput.value;
    // Ignore accidental leading/trailing whitespace and equivalent Unicode forms.
    if (currentMode === 'register' && password !== confirmPassword) {
      toast('পাসওয়ার্ড ও কনফার্ম পাসওয়ার্ড মিলছে না', 'error');
      confirmInput.focus();
      return;
    }
    const data = { phone: f.querySelector('input[name="phone"]').value, password };
    if(currentMode==='register'){
      data.confirmPassword=confirmPassword;
      data.referralCode=new URLSearchParams(window.location.search).get('ref')||'';
    }
    try {
      const r = await api('/'+currentMode,data);
      token = r.token;
      localStorage.setItem('tk777_token',token);
      me = r.user;
      startUserNotifications();
      if(notificationPermissionPromise)notificationPermissionPromise.then(()=>requestUserNotificationPermission(false));
      home();
      if (currentMode === 'register' && r.signupBonusAwarded === true) showSignupBonusPopup(r.signupBonusAmount??109,r.signupBonusMessage||'নতুন প্লেয়ার বোনাস {amount} টাকা পেয়েছেন। গেম খেলুন ও জয়ী হন।');
    } catch (err) {
      if (currentMode === 'login') {
        const hint = $('#authHint');
        if (hint) hint.textContent = err.message || 'লগইন করা যায়নি। আবার চেষ্টা করুন।';
      } else {
        toast(err.message, 'error');
      }
    }
  };
}
/* MEMBER AND PAGES */



let withdrawMinimumAmount=100,withdrawMethodLimits={bkash:100,nagad:100,rocket:100},withdrawAmountPlaceholder='100 ~ 15,000',withdrawMethodPlaceholders={bkash:'100 ~ 15,000',nagad:'100 ~ 15,000',rocket:'100 ~ 15,000'};
async function loadWithdrawMinimumAmount(){try{const config=await api('/support-settings');withdrawMethodLimits={bkash:Math.max(1,Number(config.withdrawal_limits?.bkash)||Number(config.minimum_withdraw_amount)||100),nagad:Math.max(1,Number(config.withdrawal_limits?.nagad)||Number(config.minimum_withdraw_amount)||100),rocket:Math.max(1,Number(config.withdrawal_limits?.rocket)||Number(config.minimum_withdraw_amount)||100)};withdrawAmountPlaceholder=String(config.withdraw_amount_placeholder||'100 ~ 15,000');withdrawMethodPlaceholders={bkash:String(config.withdrawal_amount_placeholders?.bkash||withdrawAmountPlaceholder),nagad:String(config.withdrawal_amount_placeholders?.nagad||withdrawAmountPlaceholder),rocket:String(config.withdrawal_amount_placeholders?.rocket||withdrawAmountPlaceholder)};updateWithdrawMethodLimit();updateWithdrawSubmitState();}catch(e){}}
function updateWithdrawMethodLimit(){const method=selectedWithdrawAccount?.method||selectedWithdrawMethod.replace(/^Demo\\s+/i,'');const key=method==='bKash'?'bkash':method==='Nagad'?'nagad':method==='Rocket'?'rocket':'';withdrawMinimumAmount=key?withdrawMethodLimits[key]:Math.min(...Object.values(withdrawMethodLimits));const input=document.getElementById('withdrawCoinAmount');if(input){input.min=String(withdrawMinimumAmount);input.placeholder=key?withdrawMethodPlaceholders[key]:withdrawAmountPlaceholder;}updateWithdrawSubmitState();}
let selectedWithdrawMethod = '';
function setWithdrawAmount(amount){const input=document.getElementById('withdrawCoinAmount');if(input){input.value=String(amount);input.dispatchEvent(new Event('input',{bubbles:true}));}}
function selectWithdrawMethod(method){
  selectedWithdrawMethod=method;
  document.querySelectorAll('.withdraw-method').forEach(el=>{
    const on=el.dataset.method===method;
    el.classList.toggle('selected',on);
    el.setAttribute('aria-pressed',on?'true':'false');
  });
}
function showWithdrawDemoIds(kind){
 const box=document.getElementById('withdrawDemoIdList');if(!box)return;
 const ids=kind?(withdrawDemoIds[kind]||[]):[];
 box.innerHTML=ids.length?'<small>'+esc(withdrawText('demoIdsLabel'))+' </small>'+ids.map(x=>'<span class="demo-withdraw-code">'+esc(x)+'</span>').join(' '):'<small>'+esc(withdrawText('noDemoIds'))+'</small>';
}
let withdrawBankAccounts=[],selectedWithdrawAccount=null,withdrawActiveMethod='Nagad',withdrawActiveCard=0,withdrawCardScrollLock=false;
const withdrawMethods=['Nagad','bKash','Rocket'];
function withdrawAccountsForMethod(method){return withdrawBankAccounts.filter(x=>x.method===method);}
function withdrawFormatDate(value){
 if(!value)return 'তারিখ পাওয়া যায়নি';
 const raw=String(value).replace(' ','T');
 const date=new Date(/[zZ]|[+-]\d{2}:?\d{2}$/.test(raw)?raw:raw+'Z');
 if(Number.isNaN(date.getTime()))return String(value);
 const pad=n=>String(n).padStart(2,'0');return date.getFullYear()+'-'+pad(date.getMonth()+1)+'-'+pad(date.getDate())+' '+pad(date.getHours())+':'+pad(date.getMinutes())+':'+pad(date.getSeconds());
}
function withdrawMaskedNumber(value){
 const digits=String(value||'').replace(/\D/g,'');
 return '••••••'+digits.slice(-4);
}
function renderWithdrawAccountCards(){
 const tabs=document.getElementById('withdrawMethodTabs');
 const title=document.getElementById('withdrawBoundTitle');
 const track=document.getElementById('withdrawCardTrack');
 const dots=document.getElementById('withdrawCardDots');
 if(!tabs||!title||!track||!dots)return;
 tabs.innerHTML=withdrawMethods.map(method=>{
  const count=withdrawAccountsForMethod(method).length;
  const key=method==='bKash'?'bkash':method==='Nagad'?'nagad':'rocket';
  const image=withdrawButtonImages[key];
  return '<button type="button" class="withdraw-bank-tab'+(withdrawActiveMethod===method?' active':'')+'" onclick="setWithdrawActiveMethod(\''+method+'\')">'+(image?'<img src="'+esc(image)+'" alt="'+method+'">':'<span>'+method+'</span>')+'</button>';
 }).join('');
 const accounts=withdrawAccountsForMethod(withdrawActiveMethod);
 title.textContent='Saved Numbers ('+withdrawBankAccounts.length+'/5)';
 if(!accounts.length){
  track.innerHTML='<div class="withdraw-empty-card">এই পদ্ধতিতে কোনো নম্বর যোগ করা হয়নি।</div>';
  dots.innerHTML='';
  selectedWithdrawAccount=null;
  selectedWithdrawMethod='';
  return;
 }
 withdrawActiveCard=Math.max(0,Math.min(withdrawActiveCard,accounts.length-1));
 track.innerHTML=accounts.map((account,index)=>{
  const selected=selectedWithdrawAccount&&selectedWithdrawAccount.number===account.number&&selectedWithdrawAccount.method===account.method;
  return '<button type="button" class="withdraw-bank-card'+(selected?' selected':'')+'" data-card-index="'+index+'" onclick="chooseWithdrawCard('+index+')"><span class="withdraw-card-brand"><span class="withdraw-card-wallet">▣</span>'+esc(account.method)+'</span><strong>'+esc(withdrawMaskedNumber(account.number))+'</strong><time>'+esc(withdrawFormatDate(account.created_at))+'</time></button>';
 }).join('');
 dots.innerHTML=accounts.length>1?accounts.map((x,i)=>'<button type="button" class="withdraw-card-dot'+(i===withdrawActiveCard?' active':'')+'" aria-label="নম্বর '+(i+1)+'" onclick="chooseWithdrawCard('+i+')"></button>').join(''):'';
 const current=accounts[withdrawActiveCard];
 if(current&&!selectedWithdrawAccount)chooseWithdrawCard(withdrawActiveCard,false);
 else if(current&&selectedWithdrawAccount&&current.number!==selectedWithdrawAccount.number)chooseWithdrawCard(withdrawActiveCard,false);
}
function chooseWithdrawMethod(method){
 const wanted=String(method||'').replace(/^Demo\\s+/i,'');
 if(!withdrawAccountsForMethod(wanted).length){toast('এই পদ্ধতিতে কোনো সংরক্ষিত নম্বর নেই।');return;}
 setWithdrawActiveMethod(wanted);
}
function setWithdrawActiveMethod(method){
 if(!withdrawMethods.includes(method))return;
 withdrawActiveMethod=method;withdrawActiveCard=0;
 const accounts=withdrawAccountsForMethod(method);
 selectedWithdrawAccount=null;selectedWithdrawMethod='';
 if(accounts.length)chooseWithdrawCard(0,false);
 renderWithdrawAccountCards();
}
function chooseWithdrawCard(index,rerender=true){
 const accounts=withdrawAccountsForMethod(withdrawActiveMethod);
 const account=accounts[Number(index)];if(!account)return;
 withdrawActiveCard=Number(index);selectedWithdrawAccount=account;
 selectWithdrawMethod('Demo '+account.method);
 updateWithdrawMethodLimit();
 if(rerender){
  renderWithdrawAccountCards();
  const track=document.getElementById('withdrawCardTrack');
  if(track){const card=track.querySelectorAll('.withdraw-bank-card')[Number(index)];if(card){const trackRect=track.getBoundingClientRect(),cardRect=card.getBoundingClientRect();track.scrollTo({left:track.scrollLeft+(cardRect.left+cardRect.width/2)-(trackRect.left+trackRect.width/2),behavior:'smooth'});}}
 }
}
function handleWithdrawCardScroll(){
 const track=document.getElementById('withdrawCardTrack');if(!track||withdrawCardScrollLock)return;
 const cards=[...track.querySelectorAll('.withdraw-bank-card')];
 const trackRect=track.getBoundingClientRect(),center=trackRect.left+trackRect.width/2;
 const index=cards.reduce((best,card,i)=>Math.abs(card.getBoundingClientRect().left+card.getBoundingClientRect().width/2-center)<Math.abs(cards[best]?.getBoundingClientRect().left+cards[best]?.getBoundingClientRect().width/2-center)?i:best,0);
 if(index!==withdrawActiveCard){
  chooseWithdrawCard(index,false);
  track.querySelectorAll('.withdraw-bank-card').forEach((card,i)=>card.classList.toggle('selected',i===index));
  document.querySelectorAll('#withdrawCardDots .withdraw-card-dot').forEach((dot,i)=>dot.classList.toggle('active',i===index));
 }
}
let withdrawAddMethod='bKash';
function openWithdrawAddModal(){
 const modal=document.getElementById('withdrawAddModal');if(!modal)return;
 
 if(withdrawBankAccounts.length>=5){toast('সর্বোচ্চ ৫টি নাম্বার যোগ করা যাবে। নতুন নাম্বার যোগ করতে একটি পুরোনো নাম্বার মুছে দিন।');return;}
 withdrawAddMethod=withdrawActiveMethod||'bKash';
 const number=document.getElementById('withdrawAddNumber');if(number)number.value='';
 const message=document.getElementById('withdrawAddMessage');if(message)message.textContent='';
 renderWithdrawAddMethods();modal.hidden=false;document.body.classList.add('withdraw-modal-open');
}
function closeWithdrawDuplicateWalletPopup(){const popup=document.getElementById('withdrawDuplicateWalletPopup');if(popup)popup.hidden=true;}
function closeWithdrawAddModal(){
 const modal=document.getElementById('withdrawAddModal');if(modal)modal.hidden=true;
 document.body.classList.remove('withdraw-modal-open');
}
function renderWithdrawAddMethods(){
 const box=document.getElementById('withdrawAddMethods'),type=document.getElementById('withdrawAddType');if(!box)return;
 box.innerHTML=withdrawMethods.map(method=>{const key=method==='bKash'?'bkash':method==='Nagad'?'nagad':'rocket',img=withdrawButtonImages[key];return '<button type="button" class="withdraw-add-method'+(method===withdrawAddMethod?' active':'')+'" onclick="setWithdrawAddMethod(\''+method+'\')">'+(img?'<img src="'+esc(img)+'" alt="'+method+'">':'<span>'+method+'</span>')+'</button>';}).join('');
 if(type)type.textContent=withdrawAddMethod;
}
function setWithdrawAddMethod(method){if(!withdrawMethods.includes(method))return;withdrawAddMethod=method;renderWithdrawAddMethods();}
async function saveWithdrawAddedAccount(){
 const input=document.getElementById('withdrawAddNumber'),message=document.getElementById('withdrawAddMessage'),button=document.querySelector('.withdraw-add-confirm');
 const number=String(input?.value||'').replace(/\D/g,'');
 if(withdrawBankAccounts.length>=5){if(message)message.textContent='সর্বোচ্চ ৫টি নাম্বার যোগ করা যাবে।';return;}
 if(!/^01[3-9]\d{8}$/.test(number)){if(message)message.textContent='সঠিক ১১ সংখ্যার বাংলাদেশি নম্বর দিন';return;}
 
 if(button){button.disabled=true;button.textContent='Saving...';}
 try{
  const result=await api('/bank-accounts',{method:withdrawAddMethod,number});
  withdrawBankAccounts=Array.isArray(result.accounts)?result.accounts:[...withdrawBankAccounts,{method:withdrawAddMethod,number}];
  withdrawActiveMethod=withdrawAddMethod;
  const list=withdrawAccountsForMethod(withdrawActiveMethod);
  withdrawActiveCard=Math.max(0,list.findIndex(x=>x.number===number));
  selectedWithdrawAccount=list[withdrawActiveCard]||null;
  selectedWithdrawMethod='Demo '+withdrawAddMethod;
  closeWithdrawAddModal();renderWithdrawAccountCards();chooseWithdrawCard(withdrawActiveCard,true);
  toast('নম্বর সফলভাবে যোগ হয়েছে');
 }catch(error){
  const errorText=String(error?.message||'');
  if(/আগে থেকেই|যুক্ত আছে|already|duplicate/i.test(errorText)){
   const popup=document.getElementById('withdrawDuplicateWalletPopup');
   const duplicateNumberTitle=popup?.querySelector('.withdraw-duplicate-dialog h3');
   if(duplicateNumberTitle)duplicateNumberTitle.textContent=number;
   if(popup)popup.hidden=false;
  }else if(message)message.textContent=errorText||'নম্বর যোগ করা যায়নি';
 }
 finally{if(button){button.disabled=false;button.textContent='OK';}}
}
async function loadWithdrawBankAccounts(){
 const hint=document.getElementById('withdrawAccountHint');
 try{
  const d=await api('/bank-accounts');withdrawBankAccounts=Array.isArray(d.accounts)?d.accounts:[];
  if(!withdrawBankAccounts.length){
   if(hint)hint.innerHTML='উইথড্র করার আগে <a href="#" onclick="page(\'bank\');return false">Bank Account</a> থেকে নম্বর যোগ করুন।';
   renderWithdrawAccountCards();return;
  }
  const first=withdrawMethods.find(method=>withdrawAccountsForMethod(method).length);
  withdrawActiveMethod=first||'Nagad';
  withdrawActiveCard=0;
  chooseWithdrawCard(0,false);
  renderWithdrawAccountCards();
 }catch(e){if(hint)hint.textContent=e.message||'নম্বর লোড করা যায়নি';}
}
async function withdrawPage(){
 if(!me)return showAuth();
 await tk777BackgroundSettingsPromise;selectedWithdrawMethod='';selectedWithdrawAccount=null;withdrawBankAccounts=[];withdrawActiveMethod='Nagad';withdrawActiveCard=0;
 shell(`<div class="page member-subpage withdraw-reference-page"><header class="withdraw-reference-header"><button type="button" onclick="page('member')" aria-label="ফিরে যান">‹</button><h2>${esc(withdrawText('pageTitle'))}</h2><button type="button" class="withdraw-history-shortcut" onclick="page('withdrawRecord')" aria-label="উইথড্র হিস্ট্রি">▤</button></header>
 <main class="withdraw-reference-content"><section id="withdrawPasswordGate" class="withdraw-password-setup" hidden><h3>Set Withdrawal Password</h3><div class="withdraw-input-row"><label for="withdrawPasswordSet">Transaction<br>Password</label><input id="withdrawPasswordSet" class="field" type="password" inputmode="numeric" autocomplete="new-password" maxlength="50" placeholder="নিম্ন ৬ টি পাসওয়ার্ড দিন"><button type="button" class="withdraw-eye" onclick="toggleWithdrawPassword('withdrawPasswordSet',this)" aria-label="পাসওয়ার্ড দেখান">${withdrawEyeIcon(false)}</button></div><button id="saveWithdrawPasswordBtn" type="button" class="withdraw-save-password" onclick="saveWithdrawPassword()">Save Password</button><small id="withdrawPasswordMsg" class="muted"></small></section><div id="withdrawMainContent" hidden>
 <div id="withdrawEligibleAccounts" hidden><section class="withdraw-bank-selector"><div id="withdrawMethodTabs" class="withdraw-method-tabs"></div><h3 id="withdrawBoundTitle" class="withdraw-bound-title">Bound accounts</h3><div id="withdrawCardTrack" class="withdraw-card-track" onscroll="handleWithdrawCardScroll()"><div class="withdraw-empty-card">নম্বর লোড হচ্ছে...</div></div><div id="withdrawCardDots" class="withdraw-card-dots"></div><button type="button" class="withdraw-add-account-fab" onclick="openWithdrawAddModal()" aria-label="নতুন নম্বর যোগ করুন">+</button><small id="withdrawAccountHint" class="muted">Bank Account-এ সংরক্ষিত নম্বরগুলো এখানে দেখা যাবে।</small></section>
 <section class="withdraw-reference-details"><p class="withdraw-time-note">Withdrawal time: <b>24 hours</b></p><p class="withdraw-safety-note">${esc(withdrawText('safetyNote'))}</p><p class="withdraw-daily-note">Daily withdrawal 99 (Times), Remaining withdrawal 99 (Times)</p><p class="withdraw-wallet-line">Main Wallet : ৳ <span id="withdrawMainWalletValue">${Number(me.balance||0).toLocaleString('en-US')}</span><br>Available Amount : ৳ <span id="withdrawAvailableAmountValue">${Number(me.balance||0).toLocaleString('en-US')}</span></p><button type="button" class="withdraw-refresh-balance" id="withdrawRefreshBalanceButton" onclick="showWithdrawRefreshPopup()">⟳ Refresh Balance</button></section>
 </div>
 <section id="withdrawTurnoverSection" class="withdraw-turnover-section" aria-live="polite"><h3>Withdrawal turnover</h3><p id="withdrawTurnoverNotice" class="withdraw-turnover-notice" hidden>Complete turnover to withdraw.</p><div class="withdraw-turnover-table-wrap"><table class="withdraw-turnover-table"><thead><tr><th>Game type</th><th>Remaining turnover</th></tr></thead><tbody id="withdrawTurnoverRows"><tr><td colspan="2">লোড হচ্ছে...</td></tr></tbody></table></div><button type="button" class="withdraw-turnover-ok" onclick="home()">OK</button></section>
 <div id="withdrawEligibleForm" hidden><div class="withdraw-form-caption">${esc(withdrawText('amountLabel'))}</div><div class="withdraw-input-row"><label for="withdrawCoinAmount">Amount</label><input id="withdrawCoinAmount" class="field" type="number" min="1" step="1" inputmode="numeric" oninput="updateWithdrawSubmitState()" placeholder="${esc(withdrawAmountPlaceholder)}"></div>
 
 <div id="withdrawPasswordEntry" class="withdraw-input-row withdraw-password-entry" hidden><label for="withdrawPassword">Transaction<br>Password</label><input id="withdrawPassword" class="field" type="password" inputmode="numeric" autocomplete="current-password" maxlength="50" oninput="updateWithdrawSubmitState()" placeholder="Enter password"><button type="button" class="withdraw-eye" onclick="toggleWithdrawPassword('withdrawPassword',this)" aria-label="পাসওয়ার্ড দেখান">${withdrawEyeIcon(false)}</button></div><button class="primary withdraw-reference-submit" disabled onclick="submitWithdrawRequest()">${esc(withdrawText('submitButton'))}</button><p id="withdrawRequestMsg" class="muted" hidden></p></div></div></main><div id="withdrawRequestPopup" class="withdraw-request-popup" hidden><button class="withdraw-request-popup-backdrop" type="button" onclick="closeWithdrawRequestPopup()" aria-label="বন্ধ করুন"></button><section class="withdraw-request-popup-box" role="dialog" aria-modal="true"><p id="withdrawRequestPopupText"></p><button type="button" onclick="closeWithdrawRequestPopup()">OK</button></section></div><div id="withdrawRefreshPopup" class="withdraw-refresh-popup" hidden><div class="withdraw-refresh-popup-backdrop"></div><section class="withdraw-refresh-popup-box" role="dialog" aria-modal="true"><p>${esc(withdrawText('refreshPopupText')||'Transfer To Main Wallet')}</p><button type="button" onclick="confirmWithdrawRefresh()">OK</button></section></div><div id="withdrawAddModal" class="withdraw-add-modal" hidden><div class="withdraw-add-backdrop" onclick="closeWithdrawAddModal()"></div><section class="withdraw-add-dialog" role="dialog" aria-modal="true" aria-labelledby="withdrawAddTitle"><header><button type="button" onclick="closeWithdrawAddModal()" aria-label="বন্ধ করুন">‹</button><h3 id="withdrawAddTitle">Link E-wallet</h3><span></span></header><div class="withdraw-add-body"><p class="withdraw-add-label">Select E-wallet group</p><div id="withdrawAddMethods" class="withdraw-add-methods"></div><div class="withdraw-add-type-box"><p>E-wallet type</p><div id="withdrawAddType" class="withdraw-add-type-pill">bKash</div><label for="withdrawAddNumber">Account number</label><input id="withdrawAddNumber" class="field" type="tel" inputmode="numeric" maxlength="11" placeholder="১১ সংখ্যার নাম্বার বসান"></div><button type="button" class="withdraw-add-confirm" onclick="saveWithdrawAddedAccount()">OK</button><p id="withdrawAddMessage" class="withdraw-add-message"></p></div></section></div><div id="withdrawDuplicateWalletPopup" class="withdraw-duplicate-popup" hidden><button type="button" class="withdraw-duplicate-backdrop" onclick="closeWithdrawDuplicateWalletPopup()" aria-label="বন্ধ করুন"></button><section class="withdraw-duplicate-dialog" role="alertdialog" aria-modal="true"><div class="withdraw-duplicate-icon">!</div><h3>নাম্বারটি আগে থেকেই যুক্ত</h3><p>এই ওয়ালেট নাম্বার টি আগে থেকে অন্য একাউন্ট এর সাথে যুক্ত আছে</p><button type="button" onclick="closeWithdrawDuplicateWalletPopup()">ঠিক আছে</button></section></div></div>`);
 await Promise.all([loadWithdrawBankAccounts(),loadWithdrawPassword(),loadWithdrawMinimumAmount()]);
 updateWithdrawSubmitState();
}
function withdrawEyeIcon(show){return !show?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 3 18 18M10.6 5.2A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a16 16 0 0 1-3.1 3.8M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7a10 10 0 0 0 4-.8M9.9 9.9a3 3 0 0 0 4.2 4.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';}
function toggleWithdrawPassword(id,button){const input=document.getElementById(id);if(!input)return;input.type=input.type==='password'?'text':'password';if(button){const visible=input.type==='text';button.innerHTML=withdrawEyeIcon(visible);button.setAttribute('aria-label',visible?'পাসওয়ার্ড লুকান':'পাসওয়ার্ড দেখান');}}
function updateWithdrawSubmitState(){const amount=Number(document.getElementById('withdrawCoinAmount')?.value),password=String(document.getElementById('withdrawPassword')?.value||''),button=document.querySelector('.withdraw-reference-submit');if(!button)return;const ready=Number.isSafeInteger(amount)&&amount>=withdrawMinimumAmount&&/^\d{6,50}$/.test(password);button.disabled=!ready;button.classList.toggle('is-ready',ready);}
async function loadWithdrawTurnover(){
 const section=document.getElementById('withdrawTurnoverSection'),rows=document.getElementById('withdrawTurnoverRows'),notice=document.getElementById('withdrawTurnoverNotice'),accounts=document.getElementById('withdrawEligibleAccounts'),form=document.getElementById('withdrawEligibleForm');
 if(!section||!rows)return;
 section.hidden=true;
 if(accounts)accounts.hidden=true;if(form)form.hidden=true;
 rows.innerHTML='<tr><td colspan="2">লোড হচ্ছে...</td></tr>';
 if(notice)notice.hidden=true;
 try{
  const d=await api('/withdraw-turnover');
  const remaining=Math.max(0,Number(d.remaining||0));
  const complete=d.isComplete===true||remaining<=0.009;
  rows.innerHTML='<tr><td>'+esc(d.gameType||'General')+'</td><td class="'+(complete?'is-complete':'is-pending')+'">'+remaining.toFixed(2)+'</td></tr>';
  section.hidden=complete;
  if(notice){notice.hidden=complete;notice.textContent='Please complete the required turnover for withdrawal.';}
  if(accounts)accounts.hidden=false;if(form)form.hidden=!complete;
 }catch(e){
  section.hidden=false;
  rows.innerHTML='<tr><td colspan="2">'+esc(e.message||'টার্নওভার লোড করা যায়নি')+'</td></tr>';
  if(notice){notice.hidden=false;notice.textContent='টার্নওভার যাচাই করা যাচ্ছে না। পরে আবার চেষ্টা করুন।';}
 }
}
async function loadWithdrawPassword(){
 const gate=document.getElementById('withdrawPasswordGate'),main=document.getElementById('withdrawMainContent'),entry=document.getElementById('withdrawPasswordEntry');if(!gate||!main||!entry)return;
 try{const d=await api('/withdraw-password/status');if(d.passwordSet){gate.hidden=true;main.hidden=false;entry.hidden=false;await loadWithdrawTurnover();}else{gate.hidden=false;main.hidden=true;}updateWithdrawSubmitState();}
 catch(e){gate.hidden=false;main.hidden=true;const msg=document.getElementById('withdrawPasswordMsg');if(msg)msg.textContent=e.message||'পাসওয়ার্ড যাচাই করা যায়নি।';}
}
async function saveWithdrawPassword(){
 const input=document.getElementById('withdrawPasswordSet'),msg=document.getElementById('withdrawPasswordMsg'),btn=document.getElementById('saveWithdrawPasswordBtn'),password=String(input?.value||'');
 if(!/^\d{6,50}$/.test(password)){if(msg)msg.textContent='নিম্ন ৬ টি পাসওয়ার্ড দিন।';return;}
 if(!confirm('এই উইথড্র পাসওয়ার্ডটি একবার সেট করবেন? পরে নিজে পরিবর্তন করতে পারবেন না।'))return;
 try{await api('/withdraw-password/set',{password});const gate=document.getElementById('withdrawPasswordGate'),main=document.getElementById('withdrawMainContent'),entry=document.getElementById('withdrawPasswordEntry');if(gate)gate.hidden=true;if(main)main.hidden=false;if(entry)entry.hidden=false;loadWithdrawTurnover();const pass=document.getElementById('withdrawPassword');if(pass)pass.focus();updateWithdrawSubmitState();}catch(e){if(msg)msg.textContent=e.message;}
}
async function loadWithdrawRequests(){
 const box=document.getElementById('withdrawRequestHistory');if(!box)return;
 try{const d=await api('/withdraw-requests');box.innerHTML=(d.requests||[]).map(x=>'<div class="history-row"><span>'+esc(x.method)+' · '+Number(x.amount)+' '+'টাকা'+'<small>'+esc(x.created_at)+'</small></span><b>'+esc(x.status==='approved'?withdrawText('statusApproved'):x.status==='rejected'?withdrawText('statusRejected'):withdrawText('statusPending'))+'</b></div>').join('')||esc(withdrawText('emptyHistory'));}catch(e){box.textContent=e.message;}
}

function showWithdrawRequestPopup(message){const popup=document.getElementById('withdrawRequestPopup'),text=document.getElementById('withdrawRequestPopupText');if(text)text.textContent=String(message||'');if(popup)popup.hidden=false;}
function closeWithdrawRequestPopup(){const popup=document.getElementById('withdrawRequestPopup');if(popup)popup.hidden=true;}
async function submitWithdrawRequest(){
 const amount=Number(document.getElementById('withdrawCoinAmount')?.value);
 const password=String(document.getElementById('withdrawPassword')?.value||'');
 if(!selectedWithdrawMethod){showWithdrawRequestPopup(withdrawText('chooseMethodError'));return;}
 if(!selectedWithdrawAccount){showWithdrawRequestPopup('আগে Bank Account থেকে একটি নম্বর নির্বাচন করুন।');return;}
 if(!/^\d{6,50}$/.test(password)){showWithdrawRequestPopup('নিম্ন ৬ টি পাসওয়ার্ড দিন।');return;}
 if(!Number.isSafeInteger(amount)||amount<withdrawMinimumAmount){showWithdrawRequestPopup('সর্বনিম্ন Withdrawal Amount '+withdrawMinimumAmount.toLocaleString('en-US')+' টাকা।');return;}
 if(amount>Number(me.balance||0)){showWithdrawRequestPopup(withdrawText('balanceError'));return;}
 try{
  const result=await api('/withdraw-requests',{method:selectedWithdrawMethod,amount,withdrawPassword:password,walletNumber:selectedWithdrawAccount.number});
  if(result&&result.balance!==undefined){
   me.balance=Number(result.balance);
   const shown=money(me.balance);
   for(const id of ['topBalanceValue','memberBalanceValue','gameBalance']){const el=document.getElementById(id);if(el)el.textContent=shown;}
   for(const id of ['withdrawMainWalletValue','withdrawAvailableAmountValue']){const el=document.getElementById(id);if(el)el.textContent=me.balance.toLocaleString('en-US');}
  }else{
   me.balance=Math.max(0,Number(me.balance||0)-amount);
  }
  const pass=document.getElementById('withdrawPassword');if(pass)pass.value='';
  showWithdrawRequestPopup(withdrawText('successMessage'));
  loadWithdrawRequests().catch(()=>{});
 }catch(e){showWithdrawRequestPopup(e.message);}
}



async function inviteFriendsPage(){
 if(!me)return showAuth();
 shell('<div class="page invite-page"><div class="member-subpage-heading invite-heading"><button onclick="page(\'member\')">‹</button><h2>Invite Friends</h2></div><nav class="invite-tabs"><button class="active" data-invite-tab="overview" onclick="inviteTab(\'overview\')">Overview</button><button data-invite-tab="rewards" onclick="inviteTab(\'rewards\')">Rewards</button><button data-invite-tab="earnings" onclick="inviteTab(\'earnings\')">Earnings</button><button data-invite-tab="records" onclick="inviteTab(\'records\')">Records</button><button data-invite-tab="invited" onclick="inviteTab(\'invited\')">Invited List</button></nav><div id="invitePageContent" class="invite-content">লোড হচ্ছে...</div></div>');
 const inviteShell=document.querySelector('.shell');if(inviteShell)inviteShell.classList.add('invite-shell');
 const inviteBottomNav=document.querySelector('.bottom');if(inviteBottomNav)inviteBottomNav.remove();
 try{
  const d=await api('/referral'),link=location.origin+'/?ref='+encodeURIComponent(d.code),cash=n=>'৳ '+Number(n||0).toLocaleString('en-US');
  window.tk777InviteData=d;window.tk777InviteLink=link;
  const claimed=(d.milestones||[]).filter(x=>x.claimed).reduce((s,x)=>s+Number(x.amount||0),0);
  const rewardTiers=[{milestone:3,amount:30,icon:'🎁'},{milestone:7,amount:40,icon:'🏅'},{milestone:12,amount:50,icon:'🏆'},{milestone:20,amount:100,icon:'🎖️'},{milestone:50,amount:300,icon:'🌟'},{milestone:100,amount:500,icon:'🏆'},{milestone:200,amount:1000,icon:'💎'},{milestone:500,amount:3000,icon:'👑'},{milestone:1000,amount:5000,icon:'💎'}];
  const rewards=rewardTiers.map(t=>{const x=(d.milestones||[]).find(v=>Number(v.milestone)===t.milestone)||{};const done=!!x.claimed,ready=!!x.available;return '<article class="invite-achievement-card"><span class="invite-achievement-icon">'+t.icon+'</span><div class="invite-achievement-copy"><b>Over '+t.milestone+' valid referral in total.</b><small>🪙 '+Number(t.amount).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+'</small></div><div class="invite-achievement-action"><strong>'+Number(d.qualified||0)+'<small>/ '+t.milestone+'</small></strong><button '+(!ready||done?'disabled':'')+' onclick="claimReferralMilestone('+t.milestone+')">'+(done?'Received':'Available')+'</button></div></article>';}).join('');
  const c=document.getElementById('invitePageContent');
  c.innerHTML=String.raw`<section class="invite-panel active" data-invite-panel="overview">
   <div class="invite-hero"><small>Invite 1 Friend and Earn Up to BDT 1,000</small><h2>Invite Friends</h2><p>Share your invite link and earn rewards</p><strong>৳ ${Number(d.bonus||108).toLocaleString('en-US')}</strong><small>per qualified referral</small></div>
   <div class="invite-join-banner"><span>🎁</span><div><small>Invite Friends & Earn 3 Ways!</small><h2>Join Now!</h2><b>৳ 15,000.00</b><small>Invite friends and enjoy lifetime commission</small></div></div>
   <div class="invite-link-card"><h3>Share with your friends</h3><div class="invite-share-row"><div class="invite-qr-art"><img id="inviteQrImage" alt="Invite QR Code"></div><div class="invite-link-side"><small>Your Invite Link</small><p id="inviteLinkValue"></p><button onclick="copyInviteLink()">Copy Invite Link</button></div></div><div class="invite-socials"><button onclick="shareInvite('facebook')">f</button><button onclick="shareInvite('x')">𝕏</button><button onclick="shareInvite('telegram')">➤</button><button onclick="shareInvite('whatsapp')">◉</button><button onclick="shareInvite('share')">•••</button></div></div>
   <div class="invite-stats-grid"><div><small>Today's Income</small><b>৳ 0.00</b></div><div><small>Yesterday's Income</small><b>৳ 0.00</b></div><div><small>Registers</small><b>${Number(d.total||0)}</b></div><div><small>Valid Referral</small><b>${Number(d.qualified||0)}</b></div></div>
   <h3 class="invite-section-heading">Rewards Released to Date</h3><div class="invite-reward-cards"><article><span>🌟</span><b>Invitation Rewards</b><strong>${cash(d.earned)}</strong></article><article><span>🏅</span><b>Achievement Rewards</b><strong>${cash(claimed)}</strong></article><article><span>🎁</span><b>Deposit Rebate</b><strong>—</strong></article><article><span>💎</span><b>Betting Rebate</b><strong>—</strong></article></div>
   <div class="invite-info-card"><h3>Agent Commission Recommendation Award</h3><div class="invite-table-wrap"><table class="invite-table"><tr><th>VIP Level</th><th>Referral Bonus / Person</th><th>Requirements</th></tr><tr><td>VIP0</td><td>150</td><td>Deposit 200<br>Bet 3,500</td></tr><tr><td>VIP1–3</td><td>150</td><td>Deposit 200<br>Bet 3,500</td></tr><tr><td>VIP5–15</td><td>250</td><td>Deposit 300<br>Bet 5,000</td></tr><tr><td>VIP16–19</td><td>300</td><td>Deposit 400<br>Bet 8,000</td></tr><tr><td>VIP20–25</td><td>400</td><td>Deposit 500<br>Bet 10,000</td></tr></table></div><div class="invite-commission-box"><small>Deposit commission</small><b>2.2%</b><small>Betting commission</small><b>Level based</b></div><small class="invite-note">কমিশনের হারগুলো ভিডিওর ডিজাইন অনুযায়ী; সার্ভার এখনো কমিশন হিসাব করে না।</small></div>
   <div class="invite-info-card"><h3>Leaderboard</h3><p>Who received the rewards</p><div class="invite-no-data">Leaderboard data is not connected yet.</div></div>
   <div class="invite-calculator"><div class="invite-calculator-head"><span class="invite-calculator-icon" aria-hidden="true">💌</span><h3>Income<br>calculator</h3></div><strong class="invite-calculator-total" id="inviteCalcResult">${cash(d.bonus)}</strong><div class="invite-calculator-caption">Invite <b id="inviteCalcCountLabel">1</b> active users, expected revenue</div><input class="invite-calculator-range" id="inviteCalcCount" type="range" min="1" max="1000" step="1" value="1" oninput="calculateInviteIncome()"><div class="invite-calculator-scale"><span>1</span><span>1,000</span></div></div>
   <div class="invite-info-card"><h3>Referral Summary</h3><p>প্রতি সফল রেফারে সদস্যকে কমপক্ষে ${Number(d.threshold||200).toLocaleString('en-US')} টাকা ডিপোজিট করতে হবে এবং গেম টার্নওভার কমপক্ষে ${Number(d.turnoverThreshold||3000).toLocaleString('en-US')} টাকা হতে হবে। দুটি শর্ত পূরণ হলে ${cash(d.bonus)} বোনাস পাবেন।</p><div class="invite-summary-line"><span>Total Invites</span><b>${Number(d.total||0)}</b></div><div class="invite-summary-line"><span>Qualified Referrals</span><b>${Number(d.qualified||0)}</b></div><div class="invite-summary-line"><span>Total Referral Bonus</span><b>${cash(d.earned)}</b></div></div>
  </section>
  <section class="invite-panel invite-achievement-panel" data-invite-panel="rewards"><div class="invite-reward-list">${rewards}</div></section>
  <section class="invite-panel" data-invite-panel="earnings"><h3>Earnings</h3><div class="invite-earnings-total"><small>Total Income</small><strong>${cash(d.earned)}</strong></div><div class="invite-earnings-list"><div><span>Invitation Rewards</span><b>${cash(d.earned)}</b></div><div><span>Achievement Rewards</span><b>${cash(claimed)}</b></div><div><span>Deposit Rebate</span><b>—</b></div><div><span>Betting Rebate</span><b>—</b></div><div><span>Registers</span><b>${Number(d.total||0)}</b></div><div><span>Valid Referral</span><b>${Number(d.qualified||0)}</b></div></div><p class="invite-note">অন্যান্য আয়ের ক্যাটাগরির তথ্য সার্ভারে যুক্ত নেই।</p></section>
  <section class="invite-panel" data-invite-panel="records"><h3>Records</h3><div class="invite-filter-card"><label>Record Type<select id="inviteRecordType" onchange="loadInviteRecords()"><option value="invitation">Invitation Rewards</option><option value="achievement">Achievement Rewards</option><option value="deposit">Deposit Rebate</option><option value="betting">Betting Rebate</option></select></label><label>Date range<button type="button" class="invite-date-range-button" onclick="openInviteDateRange()">▦ <span id="inviteRecordRangeText">12/10 - 12/10</span></button></label></div><div id="inviteDateRangePopup" class="invite-date-popup" hidden><div class="invite-date-sheet"><div class="invite-date-popup-top"><b id="inviteDateRangePreview">12/10 - 12/10</b><button type="button" onclick="clearInviteDateRange()">Clear</button></div><div class="invite-date-month"><button type="button" class="prev" onclick="changeInviteDateMonth(-1)">‹</button><strong id="inviteDateMonthTitle"></strong><button type="button" class="next" onclick="changeInviteDateMonth(1)">›</button></div><div class="invite-date-week"><span>SUN</span><span>MON</span><span>TUE</span><span>WED</span><span>THU</span><span>FRI</span><span>SAT</span></div><div id="inviteDateCalendar" class="invite-date-calendar"></div><button type="button" class="invite-date-ok" onclick="applyInviteDateRange()">OK</button></div></div><div class="invite-record-table"><div><b>Registration date</b><b>Username</b><b>Amount</b></div><div id="inviteRecordRows" class="invite-no-data"><span>▱</span><b>লোড হচ্ছে...</b></div><footer>Total <strong id="inviteRecordTotal">0.00</strong></footer></div></section>
  <section class="invite-panel" data-invite-panel="invited"><h3>Invited List</h3><div class="invite-invited-summary"><div><b>💎</b><span>Default</span><strong>${Number(d.total||0)}</strong></div><div><b>👥</b><span>Registers</span><strong>${Number(d.total||0)}</strong></div><div><b>✔</b><span>Valid Referral</span><strong>${Number(d.qualified||0)}</strong></div><div><b>📅</b><span>Current Month</span><strong>—</strong></div></div><div class="invite-filter-card invite-filter-inline"><label>Status<select id="inviteStatusFilter" onchange="loadInviteList()"><option value="all">All</option><option value="qualified">Qualified</option><option value="unqualified">Not Qualified</option></select></label><button type="button" onclick="setInviteToday()">Today</button><label>Date<button type="button" class="invite-date-range-button" onclick="openInviteDateRange('list')"><span id="inviteListRangeText">12/10 - 12/10</span></button></label></div><div id="inviteListRows" class="invite-no-data-large"><span>✉</span><b>লোড হচ্ছে...</b></div></section>`;
  document.getElementById('inviteLinkValue').textContent=link;const qr=document.getElementById('inviteQrImage');if(qr)qr.src='https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=4&data='+encodeURIComponent(link);inviteTab('overview');
 }catch(e){const c=document.getElementById('invitePageContent');if(c)c.textContent=e.message||'তথ্য লোড করা যায়নি';}
}
let inviteRangeStart=null,inviteRangeEnd=null,inviteCalendarMonth=new Date(),inviteDateTarget='records',inviteAppliedStart=new Date(),inviteAppliedEnd=new Date();
function inviteDateFmt(d){return String(d.getMonth()+1).padStart(2,'0')+'/'+String(d.getDate()).padStart(2,'0');}
function inviteDateIso(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function inviteDateLabel(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function openInviteDateRange(target='records'){inviteDateTarget=target;inviteRangeStart=new Date(inviteAppliedStart);inviteRangeEnd=new Date(inviteAppliedEnd);const base=inviteRangeStart||new Date();inviteCalendarMonth=new Date(base.getFullYear(),base.getMonth(),1);const p=document.getElementById('inviteDateRangePopup');if(p){if(p.parentElement!==document.body)document.body.appendChild(p);p.hidden=false;}renderInviteDateCalendar();}
function closeInviteDateRange(){const p=document.getElementById('inviteDateRangePopup');if(p)p.hidden=true;}
function clearInviteDateRange(){inviteRangeStart=null;inviteRangeEnd=null;renderInviteDateCalendar();}
function changeInviteDateMonth(n){inviteCalendarMonth=new Date(inviteCalendarMonth.getFullYear(),inviteCalendarMonth.getMonth()+n,1);renderInviteDateCalendar();}
function renderInviteDateCalendar(){const title=document.getElementById('inviteDateMonthTitle'),grid=document.getElementById('inviteDateCalendar'),preview=document.getElementById('inviteDateRangePreview');if(!grid)return;title.textContent=inviteCalendarMonth.toLocaleDateString('en-US',{month:'short',year:'numeric'}).toUpperCase();preview.textContent=(inviteRangeStart?inviteDateFmt(inviteRangeStart):'MM/DD')+' - '+(inviteRangeEnd?inviteDateFmt(inviteRangeEnd):'MM/DD');const y=inviteCalendarMonth.getFullYear(),m=inviteCalendarMonth.getMonth(),first=new Date(y,m,1),offset=first.getDay(),start=new Date(y,m,1-offset);let h='';for(let i=0;i<42;i++){const date=new Date(start.getFullYear(),start.getMonth(),start.getDate()+i),sameMonth=date.getMonth()===m,key=date.toDateString(),sel=(inviteRangeStart&&key===inviteRangeStart.toDateString())||(inviteRangeEnd&&key===inviteRangeEnd.toDateString()),between=inviteRangeStart&&inviteRangeEnd&&date>inviteRangeStart&&date<inviteRangeEnd;h+='<button type="button" class="'+(!sameMonth?'muted ':'')+(sel?'selected':between?'in-range':'')+'" onclick="selectInviteRangeDate('+date.getFullYear()+','+date.getMonth()+','+date.getDate()+')">'+date.getDate()+'</button>';}grid.innerHTML=h;}
function selectInviteRangeDate(y,m,d){const date=new Date(y,m,d);if(date.getMonth()!==inviteCalendarMonth.getMonth())inviteCalendarMonth=new Date(y,m,1);if(!inviteRangeStart||inviteRangeEnd){inviteRangeStart=date;inviteRangeEnd=null;}else{inviteRangeEnd=date;if(inviteRangeEnd<inviteRangeStart){const swap=inviteRangeStart;inviteRangeStart=inviteRangeEnd;inviteRangeEnd=swap;}}renderInviteDateCalendar();}
function applyInviteDateRange(){if(!inviteRangeStart||!inviteRangeEnd){toast('শুরু ও শেষের তারিখ নির্বাচন করুন');return;}inviteAppliedStart=new Date(inviteRangeStart);inviteAppliedEnd=new Date(inviteRangeEnd);const label=inviteDateFmt(inviteRangeStart)+' - '+inviteDateFmt(inviteRangeEnd);if(inviteDateTarget==='records'){const el=document.getElementById('inviteRecordRangeText');if(el)el.textContent=label;loadInviteRecords();}else{const el=document.getElementById('inviteListRangeText');if(el)el.textContent=label;loadInviteList();}closeInviteDateRange();}
function setInviteToday(){const n=new Date();inviteAppliedStart=new Date(n.getFullYear(),n.getMonth(),n.getDate());inviteAppliedEnd=new Date(n.getFullYear(),n.getMonth(),n.getDate());const el=document.getElementById('inviteListRangeText');if(el)el.textContent=inviteDateFmt(n)+' - '+inviteDateFmt(n);loadInviteList();}
function inviteQueryParams(){return '&start='+(inviteAppliedStart?inviteDateIso(inviteAppliedStart):'')+'&end='+(inviteAppliedEnd?inviteDateIso(inviteAppliedEnd):'');}
function inviteMaskUsername(value){const s=String(value||'');if(s.length<=3)return s;return s.slice(0,2)+'*'.repeat(Math.max(0,s.length-3))+s.slice(-1);}
async function loadInviteRecords(){const host=document.getElementById('inviteRecordRows');if(!host)return;host.innerHTML='<b>লোড হচ্ছে...</b>';try{const type=document.getElementById('inviteRecordType').value,d=await api('/referral/records?type='+encodeURIComponent(type)+inviteQueryParams()),rows=d.rows||[];host.classList.toggle('invite-no-data',!rows.length);host.innerHTML=rows.length?rows.map(r=>{const stamp=String(r.created_at||'');const datePart=stamp.slice(0,10).replace(/-/g,'/');const timePart=stamp.length>=19?stamp.slice(11,19):'';return '<div class="invite-record-row"><span>'+esc(datePart+' '+timePart)+'</span><span>'+esc(inviteMaskUsername(r.username))+'</span><b>'+Number(r.amount||0).toFixed(2)+'</b></div>';}).join(''):'<div class="invite-record-empty"><svg viewBox="0 0 180 180" aria-hidden="true"><g fill="none" stroke="#1495dc" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M36 91l18-30h72l18 30v54H36z"/><path d="M36 91h34q2 15 20 15t20-15h34M36 112h54q18 0 18-18M90 106v10"/><path d="M82 55c-15-13 1-30 12-19 8 8-3 15-9 22-7 8-3 17 8 19 9 2 17-5 15-14"/><path d="M97 42l37-24-11 40-10-12-10 5z"/><path d="M118 42l16-24M123 58l11-40"/></g><g fill="#1495dc"><path d="M20 54l3 7 7 3-7 3-3 7-3-7-7-3 7-3zM153 75l3 7 7 3-7 3-3 7-3-7-7-3 7-3zM62 16l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM31 27a3 3 0 1 0 0 .1M151 12a4 4 0 1 0 0 .1M18 88a3 3 0 1 0 0 .1"/></g></svg><b>No data</b></div>';const total=document.getElementById('inviteRecordTotal');if(total)total.textContent=Number(d.total||0).toFixed(2);}catch(e){host.textContent=e.message||'তথ্য লোড করা যায়নি';}}
async function loadInviteList(){const host=document.getElementById('inviteListRows');if(!host)return;host.innerHTML='<b>লোড হচ্ছে...</b>';try{const status=document.getElementById('inviteStatusFilter').value,d=await api('/referral/invited?status='+encodeURIComponent(status)+inviteQueryParams()),rows=d.rows||[];host.innerHTML=rows.length?rows.map(r=>'<div class="invite-invited-row"><span>'+esc(inviteMaskUsername(r.username))+'</span><b>'+(Number(r.reward_paid)?'Qualified':'Not Qualified')+'</b><small>'+esc(r.created_at||'')+'</small></div>').join(''):'<span>✉</span><b>No data</b>';const month=document.querySelector('.invite-invited-summary>div:last-child strong');if(month)month.textContent=String(d.currentMonth||0);}catch(e){host.textContent=e.message;}}

function inviteTab(tab){document.querySelectorAll('[data-invite-panel]').forEach(x=>x.classList.toggle('active',x.dataset.invitePanel===tab));document.querySelectorAll('[data-invite-tab]').forEach(x=>x.classList.toggle('active',x.dataset.inviteTab===tab));if(tab==='records')loadInviteRecords();if(tab==='invited')loadInviteList();}
async function copyInviteLink(){const link=window.tk777InviteLink||'';if(!link)return;try{await navigator.clipboard.writeText(link);toast('Invite Link কপি হয়েছে');}catch{const t=document.createElement('textarea');t.value=link;document.body.appendChild(t);t.select();document.execCommand('copy');t.remove();toast('Invite Link কপি হয়েছে');}}
function shareInvite(target){const link=window.tk777InviteLink||'',msg=encodeURIComponent('Join TK777 using my invite link: '+link),urls={facebook:'https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(link),x:'https://twitter.com/intent/tweet?text='+msg,telegram:'https://t.me/share/url?url='+encodeURIComponent(link)+'&text='+encodeURIComponent('Join TK777'),whatsapp:'https://wa.me/?text='+msg};if(target==='share'&&navigator.share){navigator.share({title:'TK777 Invite',text:'Join TK777',url:link}).catch(()=>{});return;}if(target==='share'){copyInviteLink();return;}if(urls[target])window.open(urls[target],'_blank','noopener');}
function calculateInviteIncome(){const d=window.tk777InviteData||{},n=Math.max(1,Math.min(1000,Number(document.getElementById('inviteCalcCount')?.value||1))),o=document.getElementById('inviteCalcResult'),label=document.getElementById('inviteCalcCountLabel');if(o)o.textContent='৳ '+(n*Number(d.bonus||108)).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});if(label)label.textContent=n.toLocaleString('en-US');}
async function claimReferralMilestone(milestone){
  try{
    const result=await api('/referral/claim',{milestone});
    toast(result.message+' ('+result.amount+' টাকা)');
    await refreshBalance();
    await inviteFriendsPage();
  }catch(e){toast(e.message);}
}

async function myAccountPage(){
  shell('<div class="page member-subpage my-account-page"><div class="member-subpage-heading"><button onclick="page(\'member\')">‹</button><h2>My Account</h2></div><div class="account-profile-card"><button class="account-avatar-button" onclick="toggleAvatarPicker()" aria-label="প্রোফাইল ছবি পরিবর্তন">'+avatarImage(selectedAvatar(),'account-large-avatar')+'</button><h2 id="accountDisplayName">লোড হচ্ছে...</h2></div><section class="my-account-details"><h3>Account Details</h3><div class="my-account-detail-row"><span>Full Name</span><b id="accountDetailName">—</b></div><div class="my-account-detail-row"><span>Username / Mobile</span><b id="accountDetailPhone">—</b></div><div class="my-account-detail-row"><span>Registered Email</span><b id="accountDetailEmail">—</b></div><div class="my-account-detail-row"><span>Gmail</span><b id="accountDetailGmail">—</b></div><div class="my-account-detail-row"><span>Registration Date</span><b id="accountDetailJoined">—</b></div><div class="my-account-detail-row"><span>Account Status</span><b id="accountDetailStatus">—</b></div><div class="my-account-detail-row"><span>Last Login</span><b id="accountDetailLastLogin">—</b></div></section></div>', {fullScreen:true});
  const profile=await loadAccountProfile();
  if(!profile){const n=document.getElementById('accountDisplayName');if(n)n.textContent='প্রোফাইল লোড করা যায়নি';return;}
  const set=(id,value)=>{const el=document.getElementById(id);if(el)el.textContent=value;};
  const joined=profile.created_at?new Date(String(profile.created_at).replace(' ','T')+'Z'):null;
  const joinedText=joined&&!Number.isNaN(joined.getTime())?joined.toLocaleDateString('en-GB',{timeZone:'Asia/Dhaka',day:'2-digit',month:'short',year:'numeric'}):'তথ্য পাওয়া যায়নি';
  set('accountDisplayName',profile.display_name||'নাম সেট করা হয়নি');
  set('accountDetailName',profile.display_name||'সেট করা হয়নি');
  set('accountDetailPhone',profile.phone||'তথ্য পাওয়া যায়নি');
  set('accountDetailEmail',profile.email||'তথ্য পাওয়া যায়নি');
  set('accountDetailGmail',profile.gmail_masked||'সেট করা হয়নি');
  set('accountDetailJoined',joinedText);
  set('accountDetailStatus',profile.account_status||'তথ্য পাওয়া যায়নি');
  set('accountDetailLastLogin',profile.last_login_device||'পরবর্তী লগইনের পর ডিভাইসের নাম দেখাবে');
}

async function vipLevelPage(){
  if(!me)return showAuth();
  shell('<div class="page member-subpage vip-page"><div class="member-subpage-heading"><button onclick="page(\'member\')">‹</button><h2>VIP Level</h2></div><div class="account-profile-card vip-current-profile"><span class="account-vip-badge" id="vipPageCurrentBadge">VIP LEVEL —</span><div class="vip-current-caption">আপনার বর্তমান VIP লেভেল</div></div><div id="vipMemberPanel" class="vip-member-panel"><div class="vip-panel-loading">VIP তথ্য লোড হচ্ছে...</div></div><button class="secondary" onclick="page(\'member\')">Member Center</button></div>');
  const profile=await loadAccountProfile();
  if(!profile){const panel=document.getElementById('vipMemberPanel');if(panel)panel.innerHTML='<div class="card">VIP তথ্য লোড করা যায়নি। আবার চেষ্টা করুন।</div>';return;}
  const set=(id,value)=>{const el=document.getElementById(id);if(el)el.textContent=value;},money=n=>'৳ '+Number(n||0).toLocaleString('en-US');
  set('vipPageCurrentBadge','VIP LEVEL '+Number(profile.vip_level||0));
  const tiers=Array.isArray(profile.vip_tiers)?profile.vip_tiers:[],current=Number(profile.vip_level||0),dep=Number(profile.monthly_deposit||0),bet=Number(profile.monthly_turnover||0),next=profile.next_vip,progress=(value,target)=>target>0?Math.min(100,value/target*100):0,panel=document.getElementById('vipMemberPanel');
  if(!panel)return;
  const nextHtml=next?'<div class="vip-next-card"><div class="vip-next-head"><b>পরবর্তী ধাপ · VIP '+next.level+' '+esc(next.name)+'</b><span>এই মাসের অগ্রগতি</span></div><div class="vip-progress-row"><div><span>Deposit</span><b>'+money(dep)+' / '+money(next.deposit)+'</b></div><div class="vip-progress-track"><i style="width:'+progress(dep,next.deposit)+'%"></i></div></div>'+(Number(next.turnover)>0?'<div class="vip-progress-row"><div><span>Turnover</span><b>'+money(bet)+' / '+money(next.turnover)+'</b></div><div class="vip-progress-track"><i style="width:'+progress(bet,next.turnover)+'%"></i></div></div>':'<div class="vip-progress-row"><div><span>Turnover</span><b>অ্যাডমিন শর্ত সেট করেননি</b></div></div>')+'</div>':'<div class="vip-next-card"><b>সর্বোচ্চ VIP Level অর্জন করেছেন</b></div>';
  panel.innerHTML='<div class="vip-month-summary"><div><small>এই মাসের Deposit</small><b>'+money(dep)+'</b></div><div><small>এই মাসের Turnover</small><b>'+money(bet)+'</b></div></div>'+nextHtml+'<h3 class="vip-level-title">VIP LEVELS</h3><div class="vip-level-list">'+tiers.map(t=>'<div class="vip-level-card '+(Number(t.level)===current?'is-current':Number(t.level)<current?'is-passed':'')+'"><div class="vip-level-emblem">♛</div><div class="vip-level-info"><b>VIP '+t.level+' · '+esc(t.name)+'</b><small>Deposit '+money(t.deposit)+' · Turnover '+money(t.turnover)+'</small></div><span class="vip-level-status">'+(Number(t.level)===current?'CURRENT':Number(t.level)<current?'UNLOCKED':'LOCKED')+'</span></div>').join('')+'</div><p class="vip-month-note">VIP লেভেল প্রতি মাসের Deposit ও Game Turnover অনুযায়ী স্বয়ংক্রিয়ভাবে নির্ধারিত হয়।</p>';
}
async function securityCenterPage(){if(!me)return showAuth();shell('<div class="page member-subpage security-center-page"><div class="member-subpage-heading"><button onclick="page(\'member\')">‹</button><h2>Security Center</h2></div><div class="card"><h3>নিজের নাম সেট করুন</h3><p class="muted">নাম একবার সেভ করলে নিজে আর পরিবর্তন করতে পারবেন না।</p><input id="securityDisplayName" class="field" maxlength="60" placeholder="আপনার নাম"><button id="saveSecurityName" class="primary" onclick="saveSecurityProfile(\'name\')">নাম সেভ করুন</button><small id="securityNameMsg" class="muted"></small></div><div class="card"><h3>লগইন পাসওয়ার্ড পরিবর্তন</h3><input id="securityOldPassword" class="field" type="password" placeholder="পুরোনো পাসওয়ার্ড"><input id="securityNewPassword" class="field" type="password" minlength="6" maxlength="128" placeholder="নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)"><input id="securityConfirmPassword" class="field" type="password" minlength="6" maxlength="128" placeholder="নতুন পাসওয়ার্ড আবার লিখুন"><button class="primary" onclick="changeLoginPassword()">পাসওয়ার্ড পরিবর্তন</button><small id="securityPasswordMsg" class="muted"></small></div><div class="card"><h3>উইথড্র পাসওয়ার্ড পরিবর্তন</h3><p class="muted">বর্তমান উইথড্র পাসওয়ার্ড দিয়ে যাচাই করতে হবে।</p><input id="securityOldWithdrawPassword" class="field" type="password" inputmode="numeric" maxlength="50" placeholder="বর্তমান উইথড্র পাসওয়ার্ড"><input id="securityNewWithdrawPassword" class="field" type="password" inputmode="numeric" maxlength="50" placeholder="নিম্ন ৬ টি পাসওয়ার্ড দিন"><input id="securityConfirmWithdrawPassword" class="field" type="password" inputmode="numeric" maxlength="50" placeholder="পাসওয়ার্ড আবার লিখুন"><button class="primary" onclick="changeWithdrawPassword()">উইথড্র পাসওয়ার্ড পরিবর্তন</button><small id="securityWithdrawMsg" class="muted"></small></div><div class="card"><h3>যোগাযোগের তথ্য</h3><p class="muted">তিনটি তথ্য একবার সেভ করলে আর পরিবর্তন করা যাবে না।</p><label>WhatsApp নম্বর</label><input id="securityWhatsapp" class="field" type="tel" maxlength="20" placeholder="WhatsApp নম্বর"><label>Facebook লিংক</label><input id="securityFacebook" class="field" type="url" maxlength="250" placeholder="https://facebook.com/..."><label>Gmail</label><input id="securityGmail" class="field" type="email" maxlength="254" placeholder="আপনার Gmail"><button id="saveSecurityContacts" class="primary" onclick="saveSecurityProfile(\'contacts\')">তথ্য সেভ করুন</button><small id="securityContactMsg" class="muted"></small></div><button class="secondary" onclick="page(\'member\')"></div>', {fullScreen:true});try{const d=await api('/security/profile'),f=d.profile||{},n=document.getElementById('securityDisplayName');if(f.display_name){n.value=f.display_name;n.readOnly=true;document.getElementById('saveSecurityName').remove();document.getElementById('securityNameMsg').textContent='নাম সেভ হয়েছে।';}if(d.contactsSaved){document.getElementById('securityWhatsapp').value=f.whatsapp_number||'';document.getElementById('securityFacebook').value=f.facebook_url||'';document.getElementById('securityGmail').value=f.gmail_masked||'';for(const id of ['securityWhatsapp','securityFacebook','securityGmail'])document.getElementById(id).readOnly=true;document.getElementById('saveSecurityContacts').remove();document.getElementById('securityContactMsg').textContent='তথ্য সেভ হয়েছে। আর পরিবর্তন করা যাবে না।';}}catch(e){document.getElementById('securityContactMsg').textContent=e.message;}}
async function saveSecurityProfile(kind){const n=document.getElementById('securityDisplayName'),nm=document.getElementById('securityNameMsg'),cm=document.getElementById('securityContactMsg');let body={};if(kind==='name'){body.displayName=String(n.value||'').trim();if(body.displayName.length<2){nm.textContent='কমপক্ষে ২ অক্ষরের নাম লিখুন।';return;}}else{body.whatsapp=document.getElementById('securityWhatsapp').value.trim();body.facebook=document.getElementById('securityFacebook').value.trim();body.gmail=document.getElementById('securityGmail').value.trim();if(!body.whatsapp||!body.facebook||!body.gmail){cm.textContent='WhatsApp, Facebook লিংক ও Gmail—তিনটিই পূরণ করুন।';return;}}try{const d=await api('/security/profile',body);if(kind==='name'){n.value=d.profile.display_name;n.readOnly=true;document.getElementById('saveSecurityName').remove();nm.textContent='নাম সেভ হয়েছে।';}else{document.getElementById('securityWhatsapp').readOnly=true;document.getElementById('securityFacebook').readOnly=true;const g=document.getElementById('securityGmail');g.value=d.profile.gmail_masked||('***'+body.gmail.slice(-3));g.readOnly=true;document.getElementById('saveSecurityContacts').remove();cm.textContent='তথ্য সেভ হয়েছে। আর পরিবর্তন করা যাবে না।';}}catch(e){(kind==='name'?nm:cm).textContent=e.message;}}
async function changeLoginPassword(){const msg=document.getElementById('securityPasswordMsg'),oldPassword=document.getElementById('securityOldPassword').value,newPassword=document.getElementById('securityNewPassword').value,confirmPassword=document.getElementById('securityConfirmPassword').value;if(!oldPassword||newPassword.length<6||newPassword.length>128){msg.textContent='পুরোনো পাসওয়ার্ড দিন এবং নতুন পাসওয়ার্ড ৬–১২৮ অক্ষরের করুন।';return;}if(newPassword!==confirmPassword){msg.textContent='নতুন পাসওয়ার্ড দুটি মিলছে না।';return;}try{const d=await api('/security/password',{oldPassword,newPassword});msg.textContent=d.message;document.getElementById('securityOldPassword').value='';document.getElementById('securityNewPassword').value='';document.getElementById('securityConfirmPassword').value='';}catch(e){msg.textContent=e.message;}}
async function changeWithdrawPassword(){const msg=document.getElementById('securityWithdrawMsg'),oldPassword=document.getElementById('securityOldWithdrawPassword').value,newPassword=document.getElementById('securityNewWithdrawPassword').value,confirmPassword=document.getElementById('securityConfirmWithdrawPassword').value;if(!/^[0-9]{6,50}$/.test(oldPassword)||!/^[0-9]{6,50}$/.test(newPassword)){msg.textContent='নিম্ন ৬ টি পাসওয়ার্ড দিন।';return;}if(newPassword!==confirmPassword){msg.textContent='নতুন উইথড্র পাসওয়ার্ড দুটি মিলছে না।';return;}try{const d=await api('/security/withdraw-password',{oldPassword,newPassword});msg.textContent=d.message;document.getElementById('securityOldWithdrawPassword').value='';document.getElementById('securityNewWithdrawPassword').value='';document.getElementById('securityConfirmWithdrawPassword').value='';}catch(e){msg.textContent=e.message;}}

async function missionPage(){
  if(!me)return showAuth();
  shell('<div class="page member-subpage mission-page"><div class="member-subpage-heading"><button type="button" onclick="page(\'member\')" aria-label="Back">‹</button><h2>Mission Center</h2></div><section class="mission-hero"><div class="mission-hero-mark">✦</div><div><small>TK777 REWARD CENTER</small><h3>Complete Missions, Earn Rewards</h3><p>সহজ অ্যাকাউন্ট-সম্পর্কিত কাজ সম্পন্ন করে পুরস্কার Claim করুন।</p></div></section><div class="mission-summary"><div><small>Available Missions</small><b id="missionAvailableCount">—</b></div><div><small>Completed</small><b id="missionCompletedCount">—</b></div></div><div class="mission-section-title"><h3>Available Missions</h3><button type="button" onclick="loadMissionPage()" aria-label="Refresh">↻</button></div><div id="missionList" class="mission-list"><div class="card">Mission লোড হচ্ছে...</div></div><p class="mission-footnote">Mission-এর শর্ত ও পুরস্কার Admin Panel থেকে নিয়ন্ত্রিত হয়। প্রতিটি Mission নির্ধারিত নিয়মে একবারই Claim করা যাবে।</p></div>',{fullScreen:true});
  await loadMissionPage();
}
async function loadMissionPage(){
  const box=document.getElementById('missionList');if(!box)return;
  box.innerHTML='<div class="card">Mission লোড হচ্ছে...</div>';
  try{
    const d=await api('/missions'),missions=d.missions||[];
    const available=missions.filter(m=>m.active&&!m.claimed).length,completed=missions.filter(m=>m.claimed).length;
    const ac=document.getElementById('missionAvailableCount'),cc=document.getElementById('missionCompletedCount');
    if(ac)ac.textContent=String(available);if(cc)cc.textContent=String(completed);
    box.innerHTML=missions.filter(m=>m.active).map(m=>{
      const claimed=!!m.claimed,ready=!!m.ready;
      const icon=m.id==='daily_login'?'☀':'♙';
      const status=claimed?'<span class="mission-status is-done">COMPLETED</span>':ready?'<span class="mission-status is-ready">READY TO CLAIM</span>':'<span class="mission-status">IN PROGRESS</span>';
      const action=claimed?'<button class="mission-claim-btn is-claimed" disabled>Claimed ✓</button>':ready?'<button class="mission-claim-btn" onclick="claimMission(\''+m.id+'\')">Claim ৳'+Number(m.reward||0).toLocaleString('en-US')+'</button>':'<button class="mission-claim-btn is-locked" disabled>Complete Task</button>';
      return '<article class="mission-card"><div class="mission-card-top"><div class="mission-icon">'+icon+'</div><div class="mission-card-copy"><div class="mission-card-title">'+esc(m.title)+'</div><p>'+esc(m.description)+'</p></div>'+status+'</div><div class="mission-progress"><span style="width:'+Number(m.progress||0)+'%"></span></div><div class="mission-card-bottom"><small>'+(claimed?'Reward claimed':ready?'Task completed':'Complete the required profile details')+'</small>'+action+'</div></article>';
    }).join('')||'<div class="card mission-empty">এখন কোনো Mission চালু নেই। পরে আবার দেখুন।</div>';
  }catch(e){box.innerHTML='<div class="card mission-empty">'+esc(e.message||'Mission লোড করা যায়নি')+'</div>';}
}
async function claimMission(id){
  const buttons=[...document.querySelectorAll('.mission-claim-btn')],button=buttons.find(b=>b.getAttribute('onclick')?.includes("'"+id+"'"));
  if(button){button.disabled=true;button.textContent='Claiming…';}
  try{
    const d=await api('/missions/claim',{id});
    if(typeof refreshBalance==='function')await refreshBalance();
    toast('৳'+Number(d.amount||0).toLocaleString('en-US')+' Mission Reward যোগ হয়েছে');
    await loadMissionPage();
  }catch(e){toast(e.message||'Mission Claim করা যায়নি');await loadMissionPage();}
}

async function rebatePage(){
 if(!me)return showAuth();
 shell('<div class="page member-subpage rebate-page"><div class="member-subpage-heading"><button onclick="page(\'member\')" aria-label="Back">‹</button><h2>Rebate</h2></div><div class="rebate-hero"><div class="rebate-hero-label">আপনার জমা রিবেট</div><div class="rebate-amount" id="rebatePending">৳0.00</div><div class="rebate-hero-note">প্রতি ১,০০০ টাকা বেটে ১০ টাকা রিবেট</div><button class="rebate-claim-btn" id="rebateClaimBtn" onclick="claimRebate()">রিবেট ক্লেইম করুন</button></div><div class="rebate-stats"><div><small>মোট রিবেট অর্জন</small><b id="rebateEarned">৳0.00</b></div><div><small>আগে ক্লেইম করেছেন</small><b id="rebateClaimed">৳0.00</b></div></div></div>',{fullScreen:true,hideBottomNav:true});
 await loadRebate();
}
async function loadRebate(){
 const pending=document.getElementById('rebatePending');if(!pending)return;
 try{const d=await api('/rebate');pending.textContent='৳'+Number(d.pending||0).toFixed(2);document.getElementById('rebateEarned').textContent='৳'+Number(d.earned||0).toFixed(2);document.getElementById('rebateClaimed').textContent='৳'+Number(d.claimed||0).toFixed(2);const b=document.getElementById('rebateClaimBtn');b.disabled=Number(d.pending||0)<=0;b.textContent=Number(d.pending||0)>0?'রিবেট ক্লেইম করুন':'রিবেট জমা হলে ক্লেইম করুন';}catch(e){pending.textContent='লোড করা যায়নি';}
}
async function claimRebate(){
 const b=document.getElementById('rebateClaimBtn');if(!b||b.disabled)return;b.disabled=true;b.textContent='ক্লেইম হচ্ছে...';
 try{const d=await api('/rebate/claim',{ });if(d.error)throw new Error(d.error);await loadRebate();if(typeof refreshBalance==='function')await refreshBalance();alert('৳'+Number(d.amount||0).toFixed(2)+' রিবেট ব্যালেন্সে যোগ হয়েছে।');}
 catch(e){alert(e.message||'রিবেট ক্লেইম করা যায়নি');await loadRebate();}
}

async function loadUnreadMessages(){const badge=document.getElementById('internalMessageBadge');if(!badge||!me)return;try{const d=await api('/messages'),n=Number(d.unread||0);badge.textContent=n>99?'99+':String(n);badge.hidden=n===0;}catch(e){}}
async function internalMessagesPage(){
 if(!me)return showAuth();
 shell('<div class="page member-subpage internal-messages-page"><div class="member-subpage-heading"><button onclick="page(\'member\')" aria-label="Back">‹</button><h2>Internal Message</h2></div><div id="internalMessageList" class="internal-message-list"><div class="card">মেসেজ লোড হচ্ছে...</div></div></div>', {fullScreen:true});
 const box=document.getElementById('internalMessageList');
 try{const d=await api('/messages'),rows=d.messages||[];box.innerHTML=rows.map(m=>'<article class="internal-message-card '+(m.read_at?'is-read':'is-unread')+'"><div class="internal-message-heading"><b>'+esc(m.title)+'</b><small>'+esc(m.created_at||'')+'</small></div><p>'+esc(m.body)+'</p></article>').join('')||'<div class="card internal-message-empty">এখনো কোনো মেসেজ আসেনি।</div>';await api('/messages/read',{read:true});const badge=document.getElementById('internalMessageBadge');if(badge)badge.hidden=true;}
 catch(e){box.innerHTML='<div class="card">'+esc(e.message)+'</div>';}
}

let supportChatPollTimer=null,activeSupportChatId='';
function stopSupportChatPolling(){if(supportChatPollTimer){clearInterval(supportChatPollTimer);supportChatPollTimer=null;}}
const supportIssueOptions=()=>['লগইন সমস্যা','ডিপোজিট সমস্যা','উইথড্র সমস্যা','গেম সংক্রান্ত সমস্যা','ব্যালেন্স সমস্যা','অ্যাকাউন্ট সমস্যা','অন্যান্য'];
async function suggestionPage(){
  if(!me)return showAuth();
  stopSupportChatPolling();
  shell(`
    <div class="page member-subpage suggestion-page">
      <div class="member-subpage-heading"><button type="button" onclick="page('member')" aria-label="Back">‹</button><h2>Suggestion</h2></div>
      <div class="suggestion-hero"><div class="suggestion-hero-icon">✦</div><h3>We value your feedback</h3><p>আপনার পরামর্শ TK777 আরও ভালো করতে সাহায্য করবে।</p></div>
      <form class="suggestion-form" onsubmit="submitSuggestion(event)">
        <label for="suggestionType">পরামর্শের ধরন</label>
        <select class="field" id="suggestionType" required><option value="">একটি বিভাগ নির্বাচন করুন</option><option value="Suggestion">সাধারণ পরামর্শ</option><option value="Game Feedback">গেম সংক্রান্ত মতামত</option><option value="Website Feedback">ওয়েবসাইটের উন্নয়ন</option><option value="Complaint">অভিযোগ</option><option value="Other">অন্যান্য</option></select>
        <label for="suggestionMessage">আপনার মতামত লিখুন</label>
        <textarea class="field" id="suggestionMessage" rows="5" maxlength="2000" placeholder="আপনার পরামর্শ বা সমস্যাটি বিস্তারিত লিখুন..." required></textarea>
        <button class="suggestion-submit" type="submit">Submit Suggestion <span>➤</span></button>
      </form>
    </div>`,{hideBottomNav:true,hideSupportFloats:true});
}
async function submitSuggestion(e){
  e.preventDefault();
  const type=document.getElementById('suggestionType'),message=document.getElementById('suggestionMessage');
  const category=String(type?.value||'').trim(),body=String(message?.value||'').trim();
  if(!category||!body)return toast('বিভাগ নির্বাচন করে আপনার মতামত লিখুন');
  const button=document.querySelector('.suggestion-submit');
  if(button){button.disabled=true;button.textContent='Sending…';}
  try{
    const thread=await api('/support/threads',{username:String(me.username||''),category});
    const id=thread?.thread?.id;
    if(!id)throw new Error('Suggestion জমা দেওয়া যায়নি');
    await api('/support/threads/'+encodeURIComponent(id)+'/messages',{body});
    if(type)type.value='';
    if(message)message.value='';
    toast('আপনার মন্তব্য পাঠানো হয়েছে','success');
  }catch(err){toast(err.message||'Suggestion পাঠানো যায়নি');}
  finally{if(button){button.disabled=false;button.innerHTML='Submit Suggestion <span>➤</span>';}}
}
async function servicePage(){
  stopSupportChatPolling();
  const saved=localStorage.getItem('tk777_support_chat_id')||'';
  const guest=!me;
  shell('<div class="page member-subpage support-start-page"><div class="member-subpage-heading"><button type="button" onclick="serviceBack()">‹</button><h2>Customer Service</h2></div><div class="support-welcome-card"><div class="support-avatar">✦</div><h3>TK777 Customer Care</h3><p>আপনার সমস্যাটি জানান। আমাদের সাপোর্ট টিম আপনাকে সাহায্য করবে।</p></div><form class="card support-start-form" onsubmit="createSupportChat(event)"><label for="supportUsername">'+(guest?'আপনার নাম / মোবাইল নম্বর':'আপনার ইউজার নাম')+'</label><input class="field" id="supportUsername" value="'+esc(me?.username||'')+'" placeholder="'+(guest?'আপনার নাম বা মোবাইল নম্বর লিখুন':'আপনার ইউজার নাম লিখুন')+'" required maxlength="40"><label for="supportIssue">সমস্যার ধরন নির্বাচন করুন</label><select class="field" id="supportIssue" required><option value="">সমস্যা নির্বাচন করুন</option>'+supportIssueOptions().map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join('')+'</select><button class="primary support-confirm-button" type="submit">Confirm & Open Inbox</button></form>'+(saved?'<button type="button" class="secondary support-resume-button" id="supportResumeButton">পূর্বের মেসেজ দেখুন</button>':'')+'<p class="support-small-note">আপনার মেসেজ ও রিপ্লাই এই ইনবক্সে সংরক্ষিত থাকবে।</p></div>',{fullScreen:true,hideBottomNav:true,hideSupportFloats:true});
  const resume=document.getElementById('supportResumeButton');
  if(resume)resume.onclick=()=>openSupportChat(localStorage.getItem('tk777_support_chat_id')||'');
}
function serviceBack(){if(me)page('member');else showAuth();}
async function createSupportChat(e){
  e.preventDefault();
  const username=String(document.getElementById('supportUsername')?.value||'').trim();
  const category=String(document.getElementById('supportIssue')?.value||'');
  if(!username)return toast('আপনার নাম বা মোবাইল নম্বর লিখুন');
  if(me&&username!==String(me.username||''))return toast('আপনার অ্যাকাউন্টের সঠিক ইউজার নাম লিখুন');
  if(!supportIssueOptions().includes(category))return toast('সমস্যার ধরন নির্বাচন করুন');
  const b=document.querySelector('.support-confirm-button');
  if(b){b.disabled=true;b.textContent='Opening Inbox…';}
  try{
    const d=await api('/support/threads',{username,category});
    localStorage.setItem('tk777_support_chat_id',d.thread.id);
    await openSupportChat(d.thread.id);
  }catch(err){
    toast(err.message||'ইনবক্স খোলা যায়নি');
    if(b){b.disabled=false;b.textContent='Confirm & Open Inbox';}
  }
}
async function openSupportChat(id){
  stopSupportChatPolling();
  activeSupportChatId=String(id||'');
  localStorage.setItem('tk777_support_chat_id',activeSupportChatId);
  shell('<div class="page support-chat-page"><div class="support-chat-header"><button type="button" aria-label="Back" onclick="servicePage()">‹</button><span class="support-avatar support-chat-profile" role="img" aria-label="Customer Care profile">👩🏻‍💼</span><div><b>TK777 Customer Care</b><small>Chat ID: '+esc(activeSupportChatId)+'</small></div><span class="support-online-dot"></span></div><div class="support-chat-topic" id="supportChatTopic">লোড হচ্ছে…</div><div class="support-chat-messages" id="supportChatMessages">লোড হচ্ছে…</div><form class="support-chat-compose" onsubmit="sendSupportMessage(event)"><input id="supportMessageInput" autocomplete="off" maxlength="2000" placeholder="আপনার মেসেজ লিখুন…" required><button type="submit">➤</button></form></div>',{fullScreen:true,hideBottomNav:true,hideSupportFloats:true});
  await loadSupportChat();
  supportChatPollTimer=setInterval(()=>loadSupportChat(true),3000);
}
async function loadSupportChat(silent=false){const id=activeSupportChatId,box=document.getElementById('supportChatMessages');if(!id||!box)return;try{const d=await api('/support/threads/'+encodeURIComponent(id)),rows=d.messages||[],bottom=box.scrollHeight-box.scrollTop-box.clientHeight<100;const topic=document.getElementById('supportChatTopic');if(topic)topic.textContent=(d.thread?.category||'Customer Service')+' · '+(d.thread?.status==='closed'?'Closed':'Support is here to help');box.innerHTML=rows.map(m=>'<div class="support-message '+(m.sender_type==='user'?'support-message-mine':'support-message-admin')+'"><small>'+(m.sender_type==='user'?'You':'TK777 Support')+'</small><p>'+esc(m.body)+'</p><time>'+esc(m.created_at||'')+'</time></div>').join('')||'<div class="support-chat-empty">আপনার মেসেজ লিখে পাঠান।</div>';if(bottom||!silent)box.scrollTop=box.scrollHeight;}catch(e){if(!silent)box.textContent=e.message;else stopSupportChatPolling();}}
async function sendSupportMessage(e){e.preventDefault();const input=document.getElementById('supportMessageInput'),body=String(input?.value||'').trim();if(!body||!activeSupportChatId)return;const b=document.querySelector('.support-chat-compose button');if(b)b.disabled=true;try{await api('/support/threads/'+encodeURIComponent(activeSupportChatId)+'/messages',{body});input.value='';await loadSupportChat();}catch(err){toast(err.message||'মেসেজ পাঠানো যায়নি');}finally{if(b)b.disabled=false;}}
async function newPlayerRewardPage(){
  if(!me)return showAuth();
  isPlayingGame=false;
  const playerName=esc(me.name||me.username||'Player');
  const balance=Number(me.balance||0).toFixed(2);
  const profileAvatar=avatarImage(selectedAvatar(),'tk999-bonus-avatar-img');
  shell('<div class="tk999-bonus-page"><header class="tk999-bonus-head"><button type="button" onclick="page(\'member\')" aria-label="Back">‹</button><b>Bonus</b><span class="tk999-bonus-ticket">▣</span></header><section class="tk999-bonus-profile"><div class="tk999-bonus-avatar-wrap">'+profileAvatar+'</div><div class="tk999-bonus-player"><b>'+playerName+'</b><strong>৳ '+balance+'</strong></div></section><div id="tkNewPlayerRewardCards" class="tk999-bonus-offers"><div class="tk-reward-loading">লোড হচ্ছে...</div></div></div>',{fullScreen:true});
  await loadNewPlayerRewards();
}
let tkRewardExpiryTimer=null,tkRewardExpiresAt=0;
function tkRewardCountdownText(){
  const left=Math.max(0,Math.floor((tkRewardExpiresAt-Date.now())/1000));
  const days=Math.floor(left/86400),hours=Math.floor((left%86400)/3600),minutes=Math.floor((left%3600)/60),seconds=left%60;
  return left>0?(days+' Day '+String(hours).padStart(2,'0')+':'+String(minutes).padStart(2,'0')+':'+String(seconds).padStart(2,'0')):'Expired';
}
function tkUpdateRewardCountdown(){
  const text=tkRewardCountdownText(),expired=Date.now()>=tkRewardExpiresAt;
  document.querySelectorAll('.tk999-bonus-ready').forEach(el=>el.textContent=text);
  document.querySelectorAll('.tk999-bonus-action button').forEach(btn=>{btn.disabled=expired;if(expired)btn.textContent='Expired';});
  if(expired&&tkRewardExpiryTimer){clearInterval(tkRewardExpiryTimer);tkRewardExpiryTimer=null;}
}
function renderNewPlayerRewardCards(claimed=[],expiresAt=0,config=null){
  const host=document.getElementById('tkNewPlayerRewardCards');if(!host)return;
  if(tkRewardExpiryTimer){clearInterval(tkRewardExpiryTimer);tkRewardExpiryTimer=null;}
  tkRewardExpiresAt=Number(expiresAt||0)*1000;
  const defaults=[
    {key:'welcome-2',amount:2,name:'নতুন সদস্যদের জন্য স্বাগত বোনাস',voucher:'WELCOME BONUS',voucherName:'Welcome Gift',description:'নতুন প্লেয়ার বোনাস',tone:'sky',enabled:true},
    {key:'vip-5',amount:5,name:'VIP সদস্যদের বিশেষ পুরস্কার',voucher:'REWARD VOUCHER',voucherName:'VIP Bonus',description:'VIP Privilege Bonus',tone:'rose',enabled:true},
    {key:'special-7',amount:7,name:'TK777-এর বিশেষ উপহার',voucher:'REWARD VOUCHER',voucherName:'Special Gift',description:'Special Gift Bonus',tone:'lime',enabled:true}
  ];
  const cards=defaults.map(def=>({...def,...((config?.cards||[]).find(x=>x.key===def.key)||{})}));
  const claimedKeys=new Set((Array.isArray(claimed)?claimed:[]).map(item=>String(typeof item==='string'?item:(item?.card_key||item?.cardKey||item?.key||''))).filter(Boolean));
  const available=cards.filter(card=>card.enabled!==false&&!claimedKeys.has(String(card.key)));
  if(!available.length){host.innerHTML='<div class="tk999-bonus-complete"><b>অভিনন্দন!</b><span>আপনার জন্য বর্তমানে কোনো বোনাস বাকি নেই।</span></div>';return;}
  host.innerHTML=available.map(card=>'<article class="tk999-bonus-offer '+card.tone+'"><div class="tk999-bonus-voucher"><span>'+esc(card.voucher||'REWARD VOUCHER')+'</span><b>'+esc(card.voucherName||'Bonus Voucher')+'</b><small>৳ '+Number(card.amount||0).toFixed(2)+'</small></div><div class="tk999-bonus-detail"><b>'+esc(card.name||'Bonus')+'</b><span>Reward : ৳ '+Number(card.amount||0).toFixed(2)+'</span><small>'+esc(card.description||'Description')+' ⓘ</small></div><div class="tk999-bonus-action"><span>Due Date</span><b class="tk999-bonus-ready">-- Day --:--:--</b><button type="button" onclick="claimNewPlayerReward(\''+card.key+'\')">Claim</button></div></article>').join('');
  if(tkRewardExpiresAt){tkUpdateRewardCountdown();tkRewardExpiryTimer=setInterval(tkUpdateRewardCountdown,1000);}
  else{document.querySelectorAll('.tk999-bonus-ready').forEach(el=>el.textContent='সময় নেই');document.querySelectorAll('.tk999-bonus-action button').forEach(btn=>{btn.disabled=true;btn.textContent='Unavailable';});}
}
async function loadNewPlayerRewards(){
  const host=document.getElementById('tkNewPlayerRewardCards');if(!host)return;
  try{const data=await api('/new-player-reward');renderNewPlayerRewardCards(data.claimed||[],data.expiresAt||0,data.config||null);}
  catch(e){host.innerHTML='<div class="tk-reward-error">'+esc(e.message||'বোনাস লোড করা যায়নি')+'</div>';}
}
async function claimNewPlayerReward(cardKey){
  const host=document.getElementById('tkNewPlayerRewardCards');if(!host)return;
  const button=host.querySelector('button[onclick*="'+cardKey+'"]');if(button){button.disabled=true;button.textContent='...';}
  try{
    const data=await api('/new-player-reward/claim',{cardKey});
    if(me)me.balance=Number(data.balance||me.balance||0);
    const claimedNow=Array.from(host.querySelectorAll('.tk999-bonus-offer')).filter(card=>card.querySelector('button[onclick*="'+cardKey+'"]')).length>0;
    if(claimedNow){const card=host.querySelector('.tk999-bonus-offer button[onclick*="'+cardKey+'"]')?.closest('.tk999-bonus-offer');if(card)card.remove();}
    const current=await api('/new-player-reward');
    renderNewPlayerRewardCards(current.claimed||[],current.expiresAt||0,current.config||null);
    toast('TK777 বোনাস ৳'+Number(data.amount||0)+' আপনার ব্যালেন্সে যোগ হয়েছে');
  }catch(e){toast(e.message||'বোনাস ক্লেইম করা যায়নি');await loadNewPlayerRewards();}
}

async function promotionPage() {
  isPlayingGame = false;
  stopCrashMonitor();
  const banners = Array.isArray(promotionBanners) ? promotionBanners.filter(url => String(url || '').toLowerCase().startsWith('https://')) : [];
  shell(`
    <div class="page member-subpage promotion-page">
      <div class="member-subpage-heading"><button onclick="home()" aria-label="Back">‹</button><h2>Promotion</h2></div>
      ${banners.length ? '<div class="promotion-banner-list">' + banners.map((url,i) => '<div class="promotion-banner-card"><img src="'+esc(url)+'" alt="Promotion Banner '+(i+1)+'" loading="lazy" onerror="this.parentElement.hidden=true"></div>').join('') + '</div>' : '<div class="card promotion-empty">বর্তমানে কোনো নতুন প্রমোশন নেই।</div>'}
      <button class="secondary" onclick="home()">Home</button>
    </div>
  `);
}


async function bankAccountPage(){
  if(!me)return showAuth();
  shell('<div class="page member-subpage bank-account-page"><div class="member-subpage-heading"><button onclick="page(\'member\')">‹</button><h2>Bank Account</h2></div><div id="bankAccountContent" class="card"><p>লোড হচ্ছে…</p></div></div>');
  await loadBankAccounts();
}
async function loadBankAccounts(){
  const box=document.getElementById('bankAccountContent');if(!box)return;
  try{
    const d=await api('/bank-accounts'),items=Array.isArray(d.accounts)?d.accounts:[];
    const rows=items.map((x,i)=>'<div class="bank-account-saved"><span class="bank-account-index">'+(i+1)+'</span><div><b>'+esc(x.method)+'</b><strong>'+esc(x.number)+'</strong></div><span class="bank-account-lock">Saved</span></div>').join('');
    const form=items.length<5?'<div class="bank-account-form"><h3>নতুন নম্বর যোগ করুন</h3><label for="bankAccountMethod">Payment Method</label><select id="bankAccountMethod" class="field"><option value="bKash">বিকাশ</option><option value="Nagad">নগদ</option><option value="Rocket">রকেট</option></select><label for="bankAccountNumber">Number</label><input id="bankAccountNumber" class="field" type="tel" inputmode="numeric" maxlength="11" placeholder="১১ সংখ্যার নাম্বার বসান"><button class="primary" type="button" onclick="saveBankAccount()">Save Number</button></div>':'<div class="bank-account-limit-note">সর্বোচ্চ ৫টি নাম্বার যোগ করা যাবে। নতুন নাম্বার যোগ করতে হলে আগে একটি নাম্বার ডিলিট করুন।</div>';
    box.innerHTML='<div class="bank-account-count">সংরক্ষিত নম্বর: '+items.length+'/5</div>'+(rows||'<p class="muted">এখনো কোনো নম্বর যোগ করা হয়নি।</p>')+form;
  }catch(e){box.textContent=e.message||'তথ্য লোড করা যায়নি';}
}
async function saveBankAccount(){
  const method=document.getElementById('bankAccountMethod')?.value||'';
  const number=String(document.getElementById('bankAccountNumber')?.value||'').replace(/\D/g,'');
  if(!['bKash','Nagad','Rocket'].includes(method))return toast('পেমেন্ট পদ্ধতি নির্বাচন করুন');
  const count=Number(document.querySelector('.bank-account-count')?.textContent.match(/\d+/)?.[0]||0);
  if(count>=5)return toast('সর্বোচ্চ ৫টি নাম্বার যোগ করা যাবে।');
  if(!/^01[3-9]\d{8}$/.test(number))return toast('সঠিক ১১ সংখ্যার বাংলাদেশি নম্বর দিন');
  const button=document.querySelector('.bank-account-form .primary');if(button)button.disabled=true;
  try{await api('/bank-accounts',{method,number});toast('নম্বর সেভ হয়েছে');await loadBankAccounts();}
  catch(e){toast(e.message||'নম্বর সেভ করা যায়নি');if(button)button.disabled=false;}
}

function page(name) {
  isPlayingGame = false;
  stopCrashMonitor();
  if (name === 'member') return memberCenter();
  if (name === 'security') return securityCenterPage();
  if (name === 'mission') return missionPage();
  if (name === 'invite') return inviteFriendsPage();
  if (name === 'deposit') return depositPage();
  if (name === 'withdraw') return withdrawPage();
  if (name === 'bank') return bankAccountPage();
  if (name === 'withdrawRecord') return withdrawRecordPage();
  if (name === 'depositRecord') return depositRecordPage();
  if (name === 'history') return historyPage();
  if (name === 'account') return myAccountPage();
  if (name === 'vip') return vipLevelPage();
  if (name === 'profitloss') return profitLossPage();
  if (name === 'messages') return internalMessagesPage();
  if (name === 'suggestion') return suggestionPage();
  if (name === 'service') return servicePage();
  if (name === 'rebate') return rebatePage();
  if (name === 'reward') return newPlayerRewardPage();
  if (name === 'promotion') return promotionPage();

  if (name === 'download') {
    shell(`
      <div class="page member-subpage">
        <div class="member-subpage-heading"><button onclick="page('member')" aria-label="Back">‹</button><h2>Download App</h2></div>
        <section class="card" style="text-align:center;padding:26px 18px;border-radius:18px;">
          <img src="/tk777-icon.svg" alt="TK777 Original Logo" style="display:block;width:112px;height:112px;object-fit:contain;margin:0 auto 16px;">
          <h3 style="margin:0 0 8px;font-size:21px;color:#168044;">TK777 Android App</h3>
          <p style="margin:0 0 18px;line-height:1.6;">দ্রুত ও সহজে TK777 ব্যবহার করতে Android অ্যাপটি ডাউনলোড করুন।</p>
          <a href="/TK777-BD.apk" download="TK777-BD.apk" style="display:flex;align-items:center;justify-content:center;gap:9px;width:100%;box-sizing:border-box;padding:14px 18px;border-radius:12px;background:linear-gradient(135deg,#159447,#087336);color:#fff;text-decoration:none;font-weight:800;font-size:16px;box-shadow:0 5px 14px rgba(10,120,58,.22);">⬇ Download APK</a>
          <p style="margin:13px 0 0;font-size:12px;color:#777;">ফাইল: TK777-BD.apk · Android</p>
        </section>
      </div>
    `);
    return;
  }

  const pages = {
    deposit: ['Deposit Information','TK777 একটি ফ্রি-প্লে গেমিং ডেমো। এখানে শুধু নগদমূল্যহীন Virtual Coin ব্যবহার করা হয়। বাস্তব টাকা জমা করা যায় না।'],
    withdraw: ['Withdrawal Information','TK777-তে শুধু নগদমূল্যহীন Virtual Coin ব্যবহার করা হয়। বাস্তব টাকা উত্তোলন করা যায় না।'],
    bank: ['Bank Account','এই ডেমোতে কোনো ব্যাংক অ্যাকাউন্ট বা বাস্তব অর্থের লেনদেন সংরক্ষণ করা হয় না।'],
    depositRecord: ['Deposit Record','এই ফ্রি-প্লে ডেমোতে বাস্তব অর্থের ডিপোজিট নেই, তাই Deposit Record প্রযোজ্য নয়।'],
    withdrawRecord: ['Withdrawal Record','এই ফ্রি-প্লে ডেমোতে বাস্তব অর্থের উত্তোলন নেই, তাই Withdrawal Record প্রযোজ্য নয়।'],
    account: ['My Account','আপনার প্রোফাইল ছবি পরিবর্তন করতে উপরের প্রোফাইল আইকনে চাপ দিন।'],
    security: ['Security Center','আপনার অ্যাকাউন্ট নিরাপদ রাখতে লগইন তথ্য গোপন রাখুন এবং নিজের ডিভাইস থেকে লগআউট করতে ভুলবেন না।'],
    invite: ['Invite Friends','এই ডেমোতে রেফারেল বোনাস চালু নেই।'],
    mission: ['Mission','বর্তমানে কোনো মিশন চালু নেই।'],
    messages: ['Internal Message','আপনার জন্য নতুন কোনো বার্তা নেই।'],
    suggestion: ['Suggestion','পরামর্শ জমা দেওয়ার সুবিধা শিগগিরই যুক্ত করা হবে।'],
    download: ['Download App','TK777-এর অ্যাপ ডাউনলোড বর্তমানে উপলব্ধ নয়।'],
    service: ['Customer Service','কাস্টমার সার্ভিসের যোগাযোগের তথ্য বর্তমানে যুক্ত করা হয়নি।'],
    reward: ['Reward Center','বর্তমানে কোনো নতুন রিওয়ার্ড নেই।'],
    promotion: ['Promotion','বর্তমানে কোনো নতুন প্রমোশন নেই।']
  };
  const item = pages[name] || ['TK777','এই পেজটি বর্তমানে উপলব্ধ নয়।'];
  shell(`
    <div class="page member-subpage">
      <div class="member-subpage-heading"><button onclick="page('member')" aria-label="Back">‹</button><h2>${esc(item[0])}</h2></div>
      <div class="card"><p>${esc(item[1])}</p></div>
      <button class="secondary" onclick="page('member')">Member Center</button>
    </div>
  `);
}


function selectDemoMethod(method){
  const input=document.getElementById('demoPaymentMethod');
  if(!input)return;
  input.value=method;
  const demoNumbers={
    'Demo bKash':demoMethodNumbers.bkash,
    'Demo Nagad':demoMethodNumbers.nagad,
    'Demo Rocket':demoMethodNumbers.rocket
  };
  const number=document.getElementById('demoDisplayNumber');
  if(number && demoNumbers[method]) number.textContent=demoNumbers[method];
  document.querySelectorAll('.demo-payment-method').forEach(el=>{
    const selected=el.dataset.method===method;
    el.classList.toggle('selected',selected);
    el.setAttribute('aria-pressed',selected?'true':'false');
  });
}
function selectDemoAmount(amount){
  const input=document.getElementById('demoAmount');
  if(!input)return;
  input.value=String(amount);
  document.querySelectorAll('.demo-amount-button').forEach(el=>{
    const selected=Number(el.dataset.amount)===Number(amount);
    el.classList.toggle('selected',selected);
    el.setAttribute('aria-pressed',selected?'true':'false');
  });
}
function syncDemoAmountInput(){
  const input=document.getElementById('demoAmount');
  if(!input)return;
  document.querySelectorAll('.demo-amount-button').forEach(el=>{
    const selected=el.dataset.amount===input.value;
    el.classList.toggle('selected',selected);
    el.setAttribute('aria-pressed',selected?'true':'false');
  });
}
let tkHistoryData={deposit:[],withdraw:[]};
let tkHistoryState={deposit:{preset:'today',start:'',end:'',type:'All'},withdraw:{preset:'today',start:'',end:''}};
let tkHistoryCalendar={kind:'deposit',month:new Date(),first:'',second:''};
function tkHistoryDhakaParts(value){const raw=String(value||'').replace(' ','T');const d=value instanceof Date?value:new Date(/[zZ]|[+-]\\d{2}:?\\d{2}$/.test(raw)?raw:raw+'Z');if(Number.isNaN(d.getTime()))return null;const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Dhaka',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d);const out={};parts.forEach(p=>{out[p.type]=p.value;});return out;}
function tkHistoryDateKey(value){const p=tkHistoryDhakaParts(value);return p?p.year+'-'+p.month+'-'+p.day:'';}
function tkHistoryToday(){const p=tkHistoryDhakaParts(new Date());return p?p.year+'-'+p.month+'-'+p.day:'';}
function tkHistoryShift(day,n){const d=new Date(day+'T12:00:00');d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function tkHistoryRange(kind){const st=tkHistoryState[kind],today=tkHistoryToday();if(st.preset==='today')return [today,today];if(st.preset==='yesterday'){const y=tkHistoryShift(today,-1);return [y,y];}if(st.preset==='7days')return [tkHistoryShift(today,-6),today];return [st.start||today,st.end||st.start||today];}
function tkHistoryDateLabel(kind){const [a,b]=tkHistoryRange(kind);return a.slice(5).replace('-','/')+' - '+b.slice(5).replace('-','/');}
function tkHistoryFormatDate(v){const raw=String(v||'').replace(' ','T');const d=new Date(/[zZ]|[+-]\\d{2}:?\\d{2}$/.test(raw)?raw:raw+'Z');if(Number.isNaN(d.getTime()))return String(v||'');const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Dhaka',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(d),o={};parts.forEach(p=>{o[p.type]=p.value;});return o.year+'-'+o.month+'-'+o.day+' '+o.hour+':'+o.minute+':'+o.second;}
function tkHistoryFiltered(kind){const [from,to]=tkHistoryRange(kind);return (tkHistoryData[kind]||[]).filter(x=>{const day=tkHistoryDateKey(x.created_at);const st=tkHistoryState[kind];return day>=from&&day<=to&&(kind!=='deposit'||st.type==='All'||String(x.method)===st.type);});}
function tkHistorySetPreset(kind,preset){tkHistoryState[kind].preset=preset;tkHistoryState[kind].start='';tkHistoryState[kind].end='';tkHistoryRender(kind);}
function tkHistoryOpenTypes(){const st=tkHistoryState.deposit;const methods=['All',...new Set(tkHistoryData.deposit.map(x=>x.method).filter(Boolean))];const host=document.getElementById('tkHistoryTypeMenu');if(!host)return;host.innerHTML='<div class="tk-history-type-shade" onclick="tkHistoryCloseTypes()"></div><div class="tk-history-type-pop">'+methods.map(m=>'<button onclick="tkHistoryChooseType(\''+esc(m)+'\')">'+esc(m)+'</button>').join('')+'</div>';host.hidden=false;}
function tkHistoryChooseType(type){tkHistoryState.deposit.type=type;tkHistoryCloseTypes();tkHistoryRender('deposit');}
function tkHistoryCloseTypes(){const e=document.getElementById('tkHistoryTypeMenu');if(e){e.hidden=true;e.innerHTML='';}}
function tkHistoryOpenCalendar(kind){const [a,b]=tkHistoryRange(kind);tkHistoryCalendar={kind,month:new Date(a+'T12:00:00'),first:a,second:b};tkHistoryCalendarRender();}
function tkHistoryMonthMove(delta){tkHistoryCalendar.month.setMonth(tkHistoryCalendar.month.getMonth()+delta);tkHistoryCalendarRender();}
function tkHistoryPickDay(day){const c=tkHistoryCalendar;if(!c.first||c.second||day<c.first){c.first=day;c.second='';}else{c.second=day;}tkHistoryCalendarRender();}
function tkHistoryClearDates(){const st=tkHistoryState[tkHistoryCalendar.kind];st.preset='today';st.start='';st.end='';tkHistoryCalendar.first='';tkHistoryCalendar.second='';tkHistoryCalendarRender();}
function tkHistoryApplyDates(){const c=tkHistoryCalendar,st=tkHistoryState[c.kind];if(c.first){st.start=c.first;st.end=c.second||c.first;st.preset='custom';}tkHistoryCloseCalendar();tkHistoryRender(c.kind);}
function tkHistoryCloseCalendar(){const e=document.getElementById('tkHistoryCalendarHost');if(e){e.hidden=true;e.innerHTML='';}}
function tkHistoryCalendarRender(){const c=tkHistoryCalendar,m=c.month,year=m.getFullYear(),month=m.getMonth(),firstDay=new Date(year,month,1).getDay(),days=new Date(year,month+1,0).getDate(),prevDays=new Date(year,month,0).getDate();const cells=[];for(let i=0;i<42;i++){let day,dt;if(i<firstDay){dt=new Date(year,month-1,prevDays-firstDay+i+1);day=dt.getFullYear()+'-'+String(dt.getMonth()+1).padStart(2,'0')+'-'+String(dt.getDate()).padStart(2,'0');cells.push({day,num:dt.getDate(),off:true});}else if(i>=firstDay+days){dt=new Date(year,month+1,i-firstDay-days+1);day=dt.getFullYear()+'-'+String(dt.getMonth()+1).padStart(2,'0')+'-'+String(dt.getDate()).padStart(2,'0');cells.push({day,num:dt.getDate(),off:true});}else{day=year+'-'+String(month+1).padStart(2,'0')+'-'+String(i-firstDay+1).padStart(2,'0');cells.push({day,num:i-firstDay+1,off:false});}}const monthName=m.toLocaleString('en-US',{month:'short'}).toUpperCase();const host=document.getElementById('tkHistoryCalendarHost');if(!host)return;host.hidden=false;host.innerHTML='<div class="tk-history-calendar-shade" onclick="tkHistoryCloseCalendar()"></div><section class="tk-history-calendar"><div class="tk-history-calendar-range"><b>'+((c.first||'').slice(5).replace('-','/')||'MM/DD')+'</b><span> - </span><b>'+((c.second||c.first||'').slice(5).replace('-','/')||'MM/DD')+'</b><button onclick="tkHistoryClearDates()">Clear</button></div><div class="tk-history-calendar-title"><button onclick="tkHistoryMonthMove(-1)">‹</button><b>'+monthName+'　'+year+'</b><button onclick="tkHistoryMonthMove(1)">›</button></div><div class="tk-history-calendar-grid">'+['SUN','MON','TUE','WED','THU','FRI','SAT'].map(x=>'<b>'+x+'</b>').join('')+cells.map(x=>'<button class="'+(x.off?'off ':'')+((x.day===c.first||x.day===c.second)?'chosen':'')+((c.first&&c.second&&x.day>c.first&&x.day<c.second)?'between':'')+'" onclick="tkHistoryPickDay(\''+x.day+'\')">'+x.num+'</button>').join('')+'</div><button class="tk-history-calendar-ok" onclick="tkHistoryApplyDates()">OK</button></section>';}
function tkHistoryHeader(kind){const title=kind==='deposit'?'Deposit Record':'Withdrawal Record';return '<header class="tk-history-head"><button onclick="page(\''+(kind==='deposit'?'member':'withdraw')+'\')" aria-label="Back">‹</button><h2>'+title+'</h2><button type="button" class="tk-history-head-icon tk-history-switch" onclick="tkHistoryToggle()" aria-label="অন্য হিস্ট্রি দেখুন">▤</button></header>';}
function tkHistoryToggle(){const depositPage=document.querySelector('.deposit-record-page');const withdrawPage=document.querySelector('.withdraw-record-page');if(depositPage)return page('withdrawRecord');if(withdrawPage)return page('depositRecord');}
function tkHistoryFilters(kind){const tabs=['today','yesterday','7days'];const names=['Today','Yesterday','7-days'];const st=tkHistoryState[kind];return '<nav class="tk-history-tabs">'+tabs.map((p,i)=>'<button class="'+(st.preset===p?'active':'')+'" onclick="tkHistorySetPreset(\''+kind+'\',\''+p+'\')">'+names[i]+'</button>').join('')+'</nav><div class="tk-history-filterbar"><button onclick="'+(kind==='deposit'?'tkHistoryChooseType(\'All\')':'void(0)')+'" class="tk-history-filter '+(kind==='deposit'&&st.type==='All'?'active':'')+'">All</button>'+(kind==='deposit'?'<button onclick="tkHistoryOpenTypes()" class="tk-history-filter '+(st.type!=='All'?'active':'')+'">Types</button>':'')+'<button class="tk-history-filter tk-history-date '+(st.preset==='custom'?'active':'')+'" onclick="tkHistoryOpenCalendar(\''+kind+'\')">▦　'+tkHistoryDateLabel(kind)+'</button></div>';}
function tkHistoryStatus(kind,x){if(kind==='deposit')return x.status==='accepted'?'Successful':x.status==='cancelled'?'Cancelled':'New';return x.status==='approved'?'Withdrawal success':x.status==='rejected'?'Withdrawal failed':'Processing';}
function tkToggleHistoryRemark(el){const open=el.dataset.expanded!=='1';el.dataset.expanded=open?'1':'0';el.style.display=open?'block':'-webkit-box';el.style.webkitLineClamp=open?'unset':'2';el.style.maxHeight=open?'none':'2.6em';}
function tkCopyDepositSerial(btn,value){const serial=String(value||'').replace(/[^0-9]/g,'');if(!serial)return toast('কপি করার মতো Deposit ID নেই');const done=()=>{if(btn){btn.classList.add('copied');btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"></path></svg>';setTimeout(()=>{if(btn.isConnected){btn.classList.remove('copied');btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="13" height="13" rx="2"></rect><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"></path></svg>'; }},1200);}toast('Deposit ID কপি হয়েছে');};if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(serial).then(done).catch(()=>fallbackCopyDemoNumber(serial,done));}else fallbackCopyDemoNumber(serial,done);}
function tkHistoryRender(kind){const tabs=document.querySelectorAll('.tk-history-tabs button');const presets=['today','yesterday','7days'];tabs.forEach((b,i)=>b.classList.toggle('active',tkHistoryState[kind].preset===presets[i]));const dateLabel=document.querySelector(kind==='deposit'?'.deposit-record-page .tk-history-date':'.withdraw-record-page .tk-history-date');if(dateLabel)dateLabel.innerHTML='▦　'+tkHistoryDateLabel(kind);const box=document.getElementById(kind==='deposit'?'tkDepositHistoryList':'tkWithdrawHistoryList');if(!box)return;const rows=tkHistoryFiltered(kind);if(!rows.length){box.innerHTML='<div class="tk-history-empty"><div class="tk-history-empty-art">✈<span>✦</span><i>▱</i></div><div>No data</div></div>';const total=document.getElementById('tkWithdrawTotal');if(total)total.textContent='0.00';return;}if(kind==='deposit'){box.innerHTML=rows.map(x=>'<article class="tk-deposit-record"><div class="tk-record-method">'+esc(String(x.method||'').toUpperCase())+'</div><div class="tk-record-time">'+esc(tkHistoryFormatDate(x.created_at))+'</div><div class="tk-record-details"><div>Deposit ID :　'+esc(x.deposit_serial||'-')+' <button type=\"button\" class=\"tk-copy-ref\" aria-label=\"Copy deposit reference\" onclick=\"tkCopyDepositSerial(this,'+String(x.deposit_serial||'').replace(/[^0-9]/g,'')+')\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"8\" y=\"8\" width=\"13\" height=\"13\" rx=\"2\"></rect><path d=\"M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3\"></path></svg></button></div><div>Postscript:　'+esc(x.payment_channel||'-')+'</div><div>Received time:　'+esc(x.received_time?tkHistoryFormatDate(x.received_time):'-')+'</div><div>Handling fee:　'+(x.received_time&&x.handling_fee!=null?Number(x.handling_fee).toLocaleString('en-US',{minimumFractionDigits:2}):'-')+'</div><div>Promotions:　'+esc(x.promotions||'-')+'</div><div class="tk-history-remark-line" onclick="tkToggleHistoryRemark(this)" style="font-weight:800;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;max-height:2.6em;overflow:hidden;cursor:pointer">Remarks:　<span class="tk-history-remark">'+esc(x.remarks||'-')+'</span></div></div><div class="tk-deposit-summary"><div>Request<br><b>'+Number(x.amount||0).toLocaleString('en-US',{minimumFractionDigits:2})+'</b></div><div>Received<br>amount<br>'+(x.status==='accepted'&&x.received_amount!=null?Number(x.received_amount).toLocaleString('en-US',{minimumFractionDigits:2}):'-')+'</div><div>Bonus<br>Amount<br>'+(x.status==='accepted'&&x.bonus_amount!=null?Number(x.bonus_amount).toLocaleString('en-US',{minimumFractionDigits:2}):'-')+'</div><div>Status<br><strong style="'+(x.status==='accepted'?'color:#16a34a;font-weight:700;':'')+'">'+esc(tkHistoryStatus(kind,x))+'</strong></div></div></article>').join('');}else{box.innerHTML=rows.map(x=>'<article class="tk-withdraw-record"><div class="tk-withdraw-top"><b><i>↗</i>'+esc(x.method||'')+'</b><time>'+esc(tkHistoryFormatDate(x.created_at))+'</time></div><div class="tk-withdraw-details"><div>Withdrawal Type:　E-wallet</div><div>Withdrawal number:　'+esc(x.withdrawal_number||'-')+'</div><div class="tk-history-remark-line" onclick="tkToggleHistoryRemark(this)" style="font-weight:800;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;max-height:2.6em;overflow:hidden;cursor:pointer">Remarks:　<span class="tk-history-remark">'+esc(x.reject_reason||'-')+'</span></div></div><div class="tk-withdraw-summary"><div><span>Amount</span><b>'+Number(x.amount||0).toLocaleString('en-US',{minimumFractionDigits:2})+'</b></div><div><span>Status</span><strong class="'+(x.status==='approved'?'success':x.status==='rejected'?'failed':'pending')+'">'+esc(tkHistoryStatus(kind,x))+'</strong></div></div></article>').join('');}const total=document.getElementById('tkWithdrawTotal');if(total)total.textContent=rows.reduce((n,x)=>n+Number(x.amount||0),0).toLocaleString('en-US',{minimumFractionDigits:2});}
async function depositRecordPage(){if(!me)return showAuth();shell('<div class="tk-history-page deposit-record-page">'+tkHistoryHeader('deposit')+tkHistoryFilters('deposit')+'<div id="tkDepositHistoryList" class="tk-history-list"><div class="tk-history-loading">Loading...</div></div><div id="tkHistoryTypeMenu" hidden></div><div id="tkHistoryCalendarHost" hidden></div></div>',{fullScreen:true});try{const d=await api('/demo-deposits');tkHistoryData.deposit=d.requests||[];tkHistoryRender('deposit');}catch(e){const b=document.getElementById('tkDepositHistoryList');if(b)b.textContent=e.message;}}
async function withdrawRecordPage(){if(!me)return showAuth();shell('<div class="tk-history-page withdraw-record-page">'+tkHistoryHeader('withdraw')+tkHistoryFilters('withdraw')+'<div id="tkWithdrawHistoryList" class="tk-history-list"><div class="tk-history-loading">Loading...</div></div><div id="tkWithdrawTotalBar">Total: <b id="tkWithdrawTotal">0.00</b></div><div id="tkHistoryCalendarHost" hidden></div></div>',{fullScreen:true});try{const d=await api('/withdraw-requests');tkHistoryData.withdraw=d.requests||[];tkHistoryRender('withdraw');}catch(e){const b=document.getElementById('tkWithdrawHistoryList');if(b)b.textContent=e.message;}}


let selectedDepositMethod=localStorage.getItem('tk777_deposit_method')||'';
let selectedDepositChannel='';
let selectedDepositAmount=0;
let selectedDepositBonusId='';
let selectedDepositLanguage='bn';
function depositMethods(){const configured=Array.isArray(depositPageSettings.methods)?depositPageSettings.methods:[];const source=configured.some(m=>m&&m.enabled!==false&&m.id&&m.kind)?configured:DEFAULT_DEPOSIT_PAGE_SETTINGS.methods;return source.filter(m=>m&&m.enabled!==false&&m.id&&m.kind).map(m=>({...m,short:m.short||String(m.kind).toUpperCase(),title:m.title||m.id}));}
function depositPage(){
 if(!me)return showAuth();
 if(!depositMethods().some(x=>x.id===selectedDepositMethod))selectedDepositMethod='';
 selectedDepositChannel='';selectedDepositAmount=0;selectedDepositBonusId='';selectedDepositLanguage='bn';
 renderDepositMethodStep();
}
function depositMethodLogo(m){
 const url=m.kind==='usdt'?'':String(m.logoUrl||(supportSettings.payment_images||{})[m.kind]||'');
 return url?'<img src="'+esc(url)+'" alt="'+esc(m.short)+'">':'<span class="tk-deposit-logo '+m.kind+'">'+(m.kind==='bkash'?'bK':m.kind==='nagad'?'নগদ':m.kind==='rocket'?'R':'₮')+'</span>';
}
function depositChannelsFor(m){return Array.isArray(m.channels)?m.channels.map(x=>typeof x==='string'?x:String(x.label||'')).filter(Boolean):[];}
function depositGuideMarkup(m){
 const guides=supportSettings.payment_guides||{};
 const src=String(m.guideUrl||guides[m.id]||guides[m.kind]||'');
 if(src)return '<div class="tk-deposit-guide"><img src="'+esc(src)+'" alt="'+esc(m.title)+' payment process"></div>';
 const steps=m.kind==='usdt'?['Wallet খুলুন','TRC20 নির্বাচন করুন','ঠিকানা যাচাই করুন','পরিমাণ পাঠান','Transaction ID নিন','নিচে জমা দিন']:m.id.includes('VIP')?['অ্যাপে লগইন করুন','Cash Out নির্বাচন করুন','প্রদত্ত নম্বর দিন','পরিমাণ লিখুন','PIN দিয়ে নিশ্চিত করুন','TrxID সংগ্রহ করুন']:['অ্যাপে লগইন করুন','Send Money নির্বাচন করুন','প্রদত্ত নম্বর দিন','পরিমাণ লিখুন','PIN দিয়ে নিশ্চিত করুন','TrxID সংগ্রহ করুন'];
 return '<div class="tk-deposit-guide tk-deposit-guide-fallback"><strong>'+esc(m.title)+' প্রক্রিয়া</strong><div>'+steps.map((x,i)=>'<span><b>'+(i+1)+'</b>'+esc(x)+'</span>').join('')+'</div></div>';
}
function depositBonusEligible(offer,amount){
 const cfg=depositBonusSettings||{};
 if(cfg.enabled!==true||!offer||offer.enabled===false)return false;
 const value=Number(amount)||0;
 if(value<=0)return false;
 const min=Math.max(0,Number(offer.minDeposit)||0);
 const max=Number(offer.maxDeposit)>0?Number(offer.maxDeposit):1000000000;
 if(value<min||value>max)return false;
 return Number(depositBonusUsage[String(offer.id)]||0)<1;
}
function depositBonusAmount(offer,amount){
 let value=Number(offer.fixedAmount)>0?Number(offer.fixedAmount):amount*Math.max(0,Number(offer.percent)||0)/100;
 const minBonus=Math.max(0,Number(offer.minBonus)||0),maxBonus=Math.max(0,Number(offer.maxBonus)||0);
 if(minBonus>0)value=Math.max(value,minBonus);
 if(maxBonus>0)value=Math.min(value,maxBonus);
 return Math.round(value*100)/100;
}
function depositBonusMarkup(){
 const cfg=depositBonusSettings||{},amount=Number(selectedDepositAmount)||0;
 const offers=(cfg.enabled===true&&amount>0&&Array.isArray(cfg.offers)?cfg.offers:[]).filter(o=>{if(!o||o.enabled===false||amount<Math.max(0,Number(o.minDeposit)||0)||amount>Math.max(Number(o.minDeposit)||0,Number(o.maxDeposit)||1000000000))return false;return Number(depositBonusUsage[String(o.id)]||0)<1;});
 if(selectedDepositBonusId&&!offers.some(o=>String(o.id)===String(selectedDepositBonusId)))selectedDepositBonusId='';
 const cards=offers.map(o=>{
  const selected=String(selectedDepositBonusId)===String(o.id);
  const minDeposit=Math.max(0,Number(o.minDeposit)||0);
  const rate=Number(o.percent)>0?Number(o.percent).toLocaleString('en-US')+'%':(Number(o.fixedAmount)>0?'Fixed bonus':'Bonus');
  return '<button type="button" class="tk-deposit-bonus-card '+(selected?'selected':'')+'" onclick="selectDepositBonus('+JSON.stringify(String(o.id)).replace(/"/g,'&quot;')+')"><span class="tk-deposit-bonus-radio">'+(selected?'●':'○')+'</span><span class="tk-deposit-bonus-copy"><b>'+esc(o.title||'Deposit Bonus')+'</b><small>'+esc(o.description||'')+'</small>'+(selected?'<em>বোনাস নির্বাচিত হয়েছে</em>':'')+'</span>'+(selected?'<strong class="tk-deposit-bonus-value">≥ ৳ '+minDeposit.toLocaleString('en-US')+'</strong>':'')+'</button>';
 }).join('');
 return '<section class="tk-deposit-bonus-section"><h3 class="tk-deposit-section-title"><i></i>কার্যক্রম</h3>'+(cards||'<div class="tk-deposit-bonus-empty">এই পরিমাণের জন্য কোনো বোনাস অফার নেই</div>')+'<button type="button" class="tk-deposit-bonus-none '+(!selectedDepositBonusId?'selected':'')+'" onclick="selectDepositBonus(\'\')"><span>'+(selectedDepositBonusId?'○':'●')+'</span> কোনো প্রমোশনে অংশ নেওয়া যাবে না</button></section>';
}
function selectDepositBonus(id){selectedDepositBonusId=String(id||'');renderDepositMethodStep();}
function renderDepositMethodStep(){
 const methods=depositMethods();
 const cards=methods.map(m=>'<button type="button" class="tk-deposit-method '+(selectedDepositMethod===m.id?'selected':'')+'" onclick="chooseDepositMethod('+JSON.stringify(m.id).replace(/"/g,'&quot;')+')"><i>👍</i>'+depositMethodLogo(m)+'<strong>'+esc(m.title)+'</strong>'+(m.kind==='usdt'?'<small>+1.5%</small>':'')+(selectedDepositMethod===m.id?'<em>✓</em>':'')+'</button>').join('');
 const m=methods.find(x=>x.id===selectedDepositMethod);
 const availableChannels=m?depositChannelsFor(m):[];
 if(m&&(!availableChannels.includes(selectedDepositChannel)))selectedDepositChannel=availableChannels[0]||'';
 const bannerUrl=String(depositPageSettings.bannerImageUrl||'').trim();
 const guide=bannerUrl?'<div class="tk-deposit-guide tk-deposit-admin-banner"><img src="'+esc(bannerUrl)+'" alt="Deposit payment process banner"></div>':(m?depositGuideMarkup(m):'<div class="tk-deposit-guide-placeholder">পেমেন্ট পদ্ধতি নির্বাচন করুন</div>');
 const channels=m?depositChannelsFor(m):[];
 const ch=channels.map((n,i)=>'<button type="button" class="tk-deposit-channel '+(selectedDepositChannel===n?'selected':'')+'" onclick="selectDepositChannel('+JSON.stringify(n).replace(/"/g,'&quot;')+')"><i>👍</i><b>'+esc(n)+'</b>'+(selectedDepositChannel===n?'<em>✓</em>':'')+'</button>').join('');
 const amounts=Array.isArray(depositPageSettings.amounts)?depositPageSettings.amounts.map(Number).filter(n=>Number.isSafeInteger(n)&&n>0):DEFAULT_DEPOSIT_PAGE_SETTINGS.amounts;
 const activeBonus=depositBonusSettings.offers.find(o=>String(o.id)===String(selectedDepositBonusId)&&o.enabled!==false&&depositBonusEligible(o,selectedDepositAmount||amounts[0]||0));
 const amountBonus=n=>activeBonus?depositBonusAmount(activeBonus,n):0;
 const am=amounts.map(n=>'<button type="button" class="tk-deposit-amount '+(selectedDepositAmount===n?'selected':'')+'" onclick="selectDepositAmount('+n+')">'+(activeBonus?'<small class="tk-deposit-amount-bonus">+ ৳ '+amountBonus(n).toLocaleString('en-US',{maximumFractionDigits:2})+'</small>':'')+'<b>'+n.toLocaleString('en-US')+'</b></button>').join('');
 const customBonus=activeBonus&&selectedDepositAmount>0?'<div class="tk-deposit-custom-bonus">+ ৳ '+amountBonus(selectedDepositAmount).toLocaleString('en-US',{maximumFractionDigits:2})+'</div>':'';
 const channelSection=m?'<h3 class="tk-deposit-section-title"><i></i>'+esc(depositPageSettings.channelTitle||'Payment Channel')+'</h3><div class="tk-deposit-channel-list">'+ch+'</div><h3 class="tk-deposit-section-title"><i></i>'+esc(depositPageSettings.amountTitle||'Deposit Amounts')+'</h3><div class="tk-deposit-amount-grid">'+am+'</div><div class="tk-deposit-custom-wrap">'+customBonus+'<input id="tkDepositAmount" class="tk-deposit-custom-input" type="number" inputmode="numeric" min="1" max="1000000" placeholder="'+esc(depositPageSettings.amountPlaceholder||'100 - 50,000')+'" value="'+(selectedDepositAmount||'')+'" oninput="syncDepositAmount(this.value)"></div>'+depositBonusMarkup()+'<small class="tk-deposit-limit">'+esc(depositPageSettings.depositInfo||'Deposit Info: 24/24')+'</small>':'';
 shell('<div class="tk-deposit-page"><div class="tk-deposit-heading"><button onclick="page(\'member\')">‹</button><h2>'+esc(depositPageSettings.pageTitle||'Deposit')+'</h2><button class="tk-deposit-record" onclick="page(\'depositRecord\')">▤</button></div><h3 class="tk-deposit-section-title"><i></i>'+esc(depositPageSettings.methodTitle||'Deposit Method')+'</h3><div class="tk-deposit-method-grid">'+cards+'</div>'+guide+channelSection+'<button class="tk-deposit-next '+(m&&selectedDepositChannel&&selectedDepositAmount>0?'ready':'')+'" onclick="openDepositPaymentPage()">'+esc(depositPageSettings.nextLabel||'Next')+'</button></div>', {fullScreen:true});
}
function chooseDepositMethod(m){
 const target=depositMethods().find(x=>x.id===m);
 if(!target)return;
 if(target.kind==='usdt'||String(target.id).toUpperCase().includes('TRC')){toast('এটি পেমেন্ট বন্ধ আছে');return;}
 selectedDepositMethod=m;localStorage.setItem('tk777_deposit_method',m);selectedDepositChannel=depositChannelsFor(depositMethods().find(x=>x.id===m))[0]||'';selectedDepositAmount=0;selectedDepositBonusId='';renderDepositMethodStep();
}
function selectDepositChannel(n){selectedDepositChannel=n;renderDepositMethodStep();}
function selectDepositAmount(n){selectedDepositAmount=n;renderDepositMethodStep();}
function syncDepositAmount(v){
 selectedDepositAmount=Number(v)||0;
 document.querySelectorAll('.tk-deposit-amount').forEach(x=>x.classList.toggle('selected',Number((x.querySelector('b')?.textContent||x.textContent).replace(/,/g,''))===selectedDepositAmount));
 const next=document.querySelector('.tk-deposit-next');
 if(next)next.classList.toggle('ready',!!selectedDepositChannel&&Number.isSafeInteger(selectedDepositAmount)&&selectedDepositAmount>0);
 const bonusSection=document.querySelector('.tk-deposit-bonus-section');
 if(bonusSection)bonusSection.outerHTML=depositBonusMarkup();
 const selectedOffer=depositBonusSettings.offers.find(o=>String(o.id)===String(selectedDepositBonusId)&&o.enabled!==false&&depositBonusEligible(o,selectedDepositAmount));
 document.querySelectorAll('.tk-deposit-amount').forEach(btn=>{const n=Number((btn.querySelector('b')?.textContent||'').replace(/,/g,''));let badge=btn.querySelector('.tk-deposit-amount-bonus');if(selectedOffer){const value=depositBonusAmount(selectedOffer,n);if(!badge){badge=document.createElement('small');badge.className='tk-deposit-amount-bonus';btn.prepend(badge);}badge.textContent='+ ৳ '+value.toLocaleString('en-US',{maximumFractionDigits:2});}else if(badge)badge.remove();});
 const customWrap=document.querySelector('.tk-deposit-custom-wrap');if(customWrap){let badge=customWrap.querySelector('.tk-deposit-custom-bonus');if(selectedOffer&&selectedDepositAmount>0){if(!badge){badge=document.createElement('div');badge.className='tk-deposit-custom-bonus';customWrap.prepend(badge);}badge.textContent='+ ৳ '+depositBonusAmount(selectedOffer,selectedDepositAmount).toLocaleString('en-US',{maximumFractionDigits:2});}else if(badge)badge.remove();}
}
function openDepositPaymentPage(){
 const amount=Number(document.getElementById('tkDepositAmount')?.value||selectedDepositAmount);
 if(!selectedDepositMethod)return toast('Deposit Method নির্বাচন করুন');
 if(!selectedDepositChannel)return toast('Payment Channel নির্বাচন করুন');
 const min=Math.max(1,Number(depositPageSettings.minAmount)||1),max=Math.max(min,Number(depositPageSettings.maxAmount)||1000000);if(!Number.isSafeInteger(amount)||amount<min||amount>max)return toast('সঠিক Deposit Amount লিখুন');
 selectedDepositAmount=amount;
 const m=depositMethods().find(x=>x.id===selectedDepositMethod),kind=m.kind;
 const transferType=m.id.toLowerCase().includes('cash out')?'cashOut':'sendMoney';const methodNumbers=depositPageSettings.numbers?.[kind]||{};const numbers=Array.isArray(methodNumbers[transferType])?methodNumbers[transferType].filter(Boolean):(Array.isArray(methodNumbers)?methodNumbers:[]);const wallet=kind==='usdt'?String(supportSettings.usdt_trc20_address||''):(numbers.length?numbers[Math.floor(Math.random()*numbers.length)]:String((supportSettings.numbers||{})[kind]||''));
 const img=String(m.paymentPageLogoUrl||'')||(kind==='usdt'?'':String((supportSettings.payment_images||{})[kind]||''));
 window.tkSelectedDepositWallet=wallet;window.tkSelectedDepositTransferType=transferType||'sendMoney';
 const p=document.createElement('div');p.className='tk-deposit-success-overlay';
 p.innerHTML='<div class="tk-deposit-success tk-complete-deposit"><h3>Complete Deposit</h3><p>Go to the deposit page and complete the payment to finish the deposit.</p><button type="button">Go to Deposit Page</button></div>';
 p.querySelector('button').onclick=()=>{p.remove();const loading=document.createElement('div');loading.className='tk-deposit-page-loading';loading.innerHTML='<div style="background:#fff;border-radius:12px;padding:22px 28px;min-width:130px;text-align:center;box-shadow:0 4px 20px #0002"><div style="width:30px;height:30px;border:3px solid #ddd;border-top-color:#08745a;border-radius:50%;margin:0 auto 10px;animation:tkDepositSpin .7s linear infinite"></div><b style="font-size:14px;color:#333">Loading...</b></div>';loading.style.cssText='position:fixed;inset:0;z-index:99999;background:#ffffffeb;display:flex;align-items:center;justify-content:center';if(!document.getElementById('tk-deposit-spin-style')){const style=document.createElement('style');style.id='tk-deposit-spin-style';style.textContent='@keyframes tkDepositSpin{to{transform:rotate(360deg)}}';document.head.appendChild(style);}document.body.appendChild(loading);setTimeout(()=>{loading.remove();renderDepositExternalPage(amount,m,kind,wallet,img);},1000);};
 document.body.appendChild(p);
}
function renderDepositExternalPage(amount,m,kind,wallet,img){
 const brand=kind==='bkash'?'BKASH Deposit':kind==='nagad'?'NAGAD Deposit':'USDT Deposit';
 const warning=selectedDepositLanguage==='bn'?'আপনি যদি টাকার পরিমাণ পরিবর্তন করেন (BDT '+amount.toLocaleString('en-US')+'), আপনি ক্রেডিট পেতে সক্ষম হবেন না।':'If you change the amount (BDT '+amount.toLocaleString('en-US')+'), you will not be able to receive credit.';
 const notes=selectedDepositLanguage==='bn'?'লেনদেন আইডি সঠিকভাবে পূরণ করতে হবে, অন্যথায় স্কোর ব্যর্থ হবে!!':'Transaction ID must be entered correctly, otherwise the order will fail.';
 shell('<div class="tk-payment-page"><div class="tk-payment-top"><div><b>BDT '+amount.toLocaleString('en-US')+'</b><small>কম বা বেশি ক্যাশআউট করবেন না</small></div><div><div class="tk-pay-service"><span class="tk-pay-pill">PAY</span><span class="tk-pay-service-text">SERVICE</span></div><button class="tk-payment-lang" onclick="toggleDepositLanguage()" aria-label="Change language"><span class="'+(selectedDepositLanguage==='en'?'is-active':'')+'">EN</span><span class="'+(selectedDepositLanguage==='bn'?'is-active':'')+'">বাংলা</span></button></div></div><p class="tk-payment-warning">'+warning+'</p><div class="tk-payment-brand tk-payment-brand-'+esc(kind)+'">'+(img?'<img src="'+esc(img)+'" alt="'+esc(m.short)+'">':'<b>'+esc(brand)+'</b>')+'<strong>'+esc(brand)+'</strong></div><label>Wallet No<span>*</span></label><p>এই '+esc(m.short)+' নাম্বারে '+(kind==='usdt'?'USDT পাঠান':(String(m.id).toLowerCase().includes('cash out')?'শুধুমাত্র <strong style="color:#e53935;font-size:1.08em;font-weight:700">ক্যাশ আউট</strong> গ্রহণ করা হয়':'শুধুমাত্র <strong style="color:#e53935;font-size:1.08em;font-weight:700">সেন্ড মানি</strong> গ্রহণ করা হয়'))+'</p><div class="tk-payment-wallet"><strong>'+esc(wallet||'Payment address সেট করা হয়নি')+'</strong><button class="tk-wallet-copy" type="button" onclick="copyDepositWallet(this)" aria-label="Copy wallet number"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"></rect><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"></path></svg><span>Copy</span></button></div><label>ক্যাশআউটের TrxID নাম্বারটি লিখুন <em>(প্রয়োজন)</em></label><input id="tkDepositTrx" class="tk-payment-trx" type="text" maxlength="80" placeholder="TrxID অবশ্যই পূরণ করতে হবে!"><button class="tk-payment-confirm" onclick="confirmDepositRequest()">নিশ্চিত</button><div class="tk-payment-notes"><b>সতর্কতা:</b><strong>'+notes+'</strong><p>অনুগ্রহ করে নিশ্চিত হয়ে নিন যে আপনি '+esc(m.short)+' deposit ওয়ালেটে সঠিকভাবে লেনদেন সম্পন্ন করেছেন। ভুল Transaction ID দিলে Deposit Request বাতিল হতে পারে।</p></div></div>', {fullScreen:true});
 if(String(m.id).toLowerCase().includes('cash out') && supportSettings.cashout_notice?.enabled!==false){
  const notice=supportSettings.cashout_notice||{},duration=Math.max(1,Math.min(60,Number(notice.duration)||4.5));
  const overlay=document.createElement('div');overlay.id='tk-cashout-closed-popup';
  overlay.style.cssText='position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.28);display:flex;align-items:center;justify-content:center;padding:22px;';
  const safe=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const message=safe(notice.message||'সেন্ড মানি করুন').replace(/সেন্ড মানি/g,'<strong style="color:#e53935;font-size:1.18em;font-weight:800;">সেন্ড মানি</strong>');
  overlay.innerHTML='<div style="width:min(310px,90vw);box-sizing:border-box;background:#fff;border:2px solid #e53935;border-radius:13px;padding:22px 18px;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.16);transform:scale(.55);opacity:0;transition:transform .32s ease,opacity .32s ease;"><div style="font-size:18px;font-weight:800;color:#222;margin-bottom:9px;">'+safe(notice.title||'ক্যাশ আউট বন্ধ আছে')+'</div><div style="font-size:15px;color:#333;">'+message+'</div></div>';
  document.body.appendChild(overlay);requestAnimationFrame(()=>{const card=overlay.firstElementChild;if(card){card.style.transform='scale(1)';card.style.opacity='1';}});
  overlay.addEventListener('click',e=>{if(e.target===overlay)overlay.remove();});setTimeout(()=>{if(overlay.isConnected)overlay.remove();},duration*1000);
 }
}
function toggleDepositLanguage(){selectedDepositLanguage=selectedDepositLanguage==='bn'?'en':'bn';const m=depositMethods().find(x=>x.id===selectedDepositMethod);const kind=m.kind;const wallet=kind==='usdt'?String(supportSettings.usdt_trc20_address||''):String(window.tkSelectedDepositWallet||(supportSettings.numbers||{})[kind]||'');const img=String(m.paymentPageLogoUrl||'')||(kind==='usdt'?'':String((supportSettings.payment_images||{})[kind]||''));renderDepositExternalPage(selectedDepositAmount,m,kind,wallet,img);}
function copyDepositWallet(btn){
 const v=document.querySelector('.tk-payment-wallet strong')?.textContent||'';
 if(!v||/সেট করা হয়নি/.test(v))return toast('Wallet number সেট করা হয়নি');
 const original='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"></rect><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"></path></svg><span>Copy</span>';const done=()=>{btn.classList.add('copied');btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"></path></svg><span>Copied</span>';toast('কপি হয়েছে');setTimeout(()=>{if(btn.isConnected){btn.classList.remove('copied');btn.innerHTML=original;}},1500);};
 if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(v).then(done).catch(()=>fallbackCopyDemoNumber(v,done));else fallbackCopyDemoNumber(v,done);
}
async function confirmDepositRequest(){
 const input=document.getElementById('tkDepositTrx'),ref=String(input?.value||'').trim();
 if(!ref)return toast('TrxID লিখুন');
 const depositKind=depositMethods().find(x=>x.id===selectedDepositMethod)?.kind;
 const trxPattern=depositKind==='bkash'?/^[A-Z0-9_-]{10}$/:depositKind==='nagad'?/^[A-Z0-9_-]{8}$/:/^[A-Z0-9_-]{3,80}$/;
 if(!trxPattern.test(ref))return toast('সঠিক TrxID লিখুন');
 if(!window.confirm('This order can only be submitted once, please confirm your Transaction ID: '+ref+' is correct!'))return;
 const submit=document.querySelector('.tk-payment-confirm');if(submit)submit.disabled=true;
 try{
  await api('/demo-deposits',{method:selectedDepositMethod,channel:selectedDepositChannel,amount:selectedDepositAmount,demo_reference:ref,wallet_number:String(window.tkSelectedDepositWallet||''),bonus_offer_id:selectedDepositBonusId});
  const wrap=document.createElement('div');wrap.className='tk-deposit-submitted';
  wrap.innerHTML='<input type="text" readonly value="'+esc(ref)+'"><button type="button">✎ পরিবর্তন করুন</button>';
  input.replaceWith(wrap);
  wrap.querySelector('button').onclick=()=>{const edit=document.createElement('input');edit.id='tkDepositTrx';edit.className='tk-payment-trx';edit.maxLength=80;edit.value=ref;wrap.replaceWith(edit);const note=document.querySelector('.tk-deposit-submitted-note');if(note)note.remove();if(submit)submit.disabled=false;};
  const note=document.createElement('p');note.className='tk-deposit-submitted-note';note.textContent='আপনার TrxID সফলভাবে জমা হয়েছে।';wrap.after(note);
 }catch(e){if(submit)submit.disabled=false;toast(e.message||'Request জমা দেওয়া যায়নি');}
}
function copyDemoNumber(button){
  const number=document.getElementById('demoDisplayNumber')?.textContent.trim()||'01790365006';
  const done=()=>{if(button){button.textContent=depositText('copiedButton');setTimeout(()=>{if(button.isConnected)button.textContent='Copy';},1800);}toast(depositText('copySuccess'));};  if(navigator.clipboard && window.isSecureContext){
    navigator.clipboard.writeText(number).then(done).catch(()=>fallbackCopyDemoNumber(number,done));
  }else fallbackCopyDemoNumber(number,done);
}
function fallbackCopyDemoNumber(number,done){
  const field=document.createElement('textarea');
  field.value=number;field.setAttribute('readonly','');field.style.position='fixed';field.style.opacity='0';
  document.body.appendChild(field);field.select();
  try{if(document.execCommand('copy'))done();else toast('কপি করা যায়নি');}
  catch(e){toast('কপি করা যায়নি');}
  field.remove();
}

async function loadDemoDeposits(){
 const box=document.getElementById('demoDepositHistory');if(!box)return;
 try{const d=await api('/demo-deposits');box.innerHTML=(d.requests||[]).map(x=>'<div class="history-row"><span>'+esc(x.method)+' · '+esc(depositText('currencyPrefix'))+Number(x.amount)+' '+esc(depositText('historyDemoSuffix'))+'<small>'+esc(x.demo_reference)+' · '+esc(x.created_at)+'</small></span><b>'+esc(x.status==='pending'?depositText('statusPending'):x.status==='accepted'?depositText('statusAccepted'):depositText('statusCancelled'))+'</b></div>').join('')||esc(depositText('emptyHistory'));}
 catch(e){box.textContent=e.message;}
}
async function submitDemoDeposit(){
 const method=document.getElementById('demoPaymentMethod')?.value;
 const amount=Number(document.getElementById('demoAmount')?.value);
 const demo_reference=document.getElementById('demoReference')?.value.trim();
 const msg=document.getElementById('demoDepositMsg');if(!msg)return;
 if(!method){msg.textContent=depositText('chooseMethodError');return;}
 if(!Number.isFinite(amount)||amount<=0||!Number.isInteger(amount)){msg.textContent=depositText('amountError');return;}
 if(!demo_reference){msg.textContent=depositText('referenceError');return;}
 try{const requestMethod=String(method).replace(/^Demo\s+/,'');await api('/demo-deposits',{method:requestMethod,amount,demo_reference});msg.textContent=depositText('successMessage');await loadDemoDeposits();}
 catch(e){msg.textContent=e.message;}
}

async function historyPage() {
  if (!me) return showAuth();

  try {
    const d = await api('/history');

    shell(`
      <div class="page transaction-history-page">
        <div class="member-subpage-heading"><button type="button" onclick="page('member')" aria-label="Back">‹</button><h2>Transaction History</h2></div>
        <div class="card">
          ${d.transactions.map(t => `
            <div class="history-row">
              <span>
                ${esc(t.note)}
                <small>${esc(t.created_at)}</small>
              </span>
              <b>
                <strong class="history-amount ${Number(t.amount) < 0 ? 'loss' : 'profit'}">${t.amount > 0 ? '+' : ''}${t.amount}</strong>
                <small>ক্রেডিট</small>
                <small>Balance ${money(t.balance_after)}</small>
              </b>
            </div>
          `).join('') || 'কোনো লেনদেন নেই'}
        </div>

        <h3>Game History</h3>
        <div class="card">
          ${d.rounds.map(r => `
            <div class="history-row">
              <span>
                ${esc(r.game_id)}
                <small>Bet ${r.bet_amount} · ${r.multiplier}x</small>
              </span>
              <b><strong class="history-amount ${Number(r.payout) - Number(r.bet_amount) < 0 ? 'loss' : 'profit'}">${r.payout}</strong> <small>পেআউট</small></b>
            </div>
          `).join('') || 'কোনো গেম খেলা হয়নি'}
        </div>
      </div>
    `, {fullScreen:true});
  } catch (e) {
    toast(e.message);
  }
}

function logout() {
  api('/logout',{}).catch(() => {});
  token = '';
  me = null;
  localStorage.removeItem('tk777_token');
  home();
}

/* GAME ROUTING */

let gameDepositPopupTimer = null;

// New users see the deposit prompt until their first deposit is successfully credited.
if (!window.tk777GameTilePopupBound) {
  window.tk777GameTilePopupBound = true;
  document.addEventListener('click', async function(event) {
    const tile = event.target.closest('.games .game');
    if (!tile) return;
    const label = String(tile.getAttribute('aria-label') || tile.textContent || '').trim();
    if (/aviator/i.test(label) || /super\s*ace/i.test(label)) return;
    event.preventDefault();
    event.stopPropagation();
    if (typeof event.stopImmediatePropagation === 'function') event.stopImmediatePropagation();
    try {
      const data = await api('/me');
      if (data?.user) {
        me = data.user;
        if (me.has_successful_deposit) {
          if (typeof tile.onclick === 'function') tile.onclick.call(tile);
          return;
        }
      }
    } catch (_) {}
    showGameDepositPopup();
  }, true);
}

async function showGameDepositPopup() {
  if (token) {
    try {
      const data = await api('/me');
      if (data?.user) {
        me = data.user;
        if (me.has_successful_deposit) return;
      }
    } catch (_) {}
  }
  const existing = document.getElementById('gameDepositPopup');
  if (existing) existing.remove();
  if (gameDepositPopupTimer) clearTimeout(gameDepositPopupTimer);

  const popup = document.createElement('div');
  popup.id = 'gameDepositPopup';
  popup.className = 'game-deposit-overlay';
  popup.innerHTML = `
    <div class="game-deposit-modal" role="dialog" aria-modal="true" aria-labelledby="gameDepositTitle">
      <button class="game-deposit-close" type="button" aria-label="বন্ধ করুন" onclick="closeGameDepositPopup()">×</button>
      <div class="game-deposit-icon">＋</div>
      <h3 id="gameDepositTitle">স্লট গেম খেলতে প্রথমে একবার ডিপোজিট সম্পূর্ণ করুন। ধন্যবাদ।</h3>
      <p>ডিপোজিট পেজে গিয়ে টাকা জমা ও ব্যালেন্স যোগ করার তথ্য দেখুন।</p>
      <button class="game-deposit-button" type="button" onclick="closeGameDepositPopup();page('deposit')">ডিপোজিট</button>
    </div>`;
  document.body.appendChild(popup);
  gameDepositPopupTimer = setTimeout(closeGameDepositPopup, 4000);
}

function closeGameDepositPopup() {
  if (gameDepositPopupTimer) {
    clearTimeout(gameDepositPopupTimer);
    gameDepositPopupTimer = null;
  }
  document.getElementById('gameDepositPopup')?.remove();
}

function showAviatorLoading() {
  const app = document.getElementById('app');
  if (!app) return;
  app.innerHTML = '<div class="aviator-loading-screen"><div class="aviator-loading-brand">SPRIBE AVIATOR<span class="aviator-loading-line"></span></div></div>';
}

function openGame(id) {
  const g = games.find(x => x.id === id);
  if (!g) return;

  const gameName = String(g.name || '');
  const gameType = String(g.game_type || '').toLowerCase();
  const isAviator = gameType === 'aviator' || /aviator/i.test(gameName);
  const isSuperAce = gameType === 'superace' || /super\s*ace/i.test(gameName);
  const isMiniGame = gameType === 'minigame';
  if (!isAviator && !isSuperAce && !isMiniGame) {
    isPlayingGame = false;
    showGameDepositPopup();
    return;
  }

  isPlayingGame = true;

  if (!me) {
    showAuth();
    toast('গেম খেলতে Login করুন');
    return;
  }

  if (g.game_type === 'html') {
    if (!g.html_content) {
      toast('এই গেমে HTML ফাইল যোগ করা হয়নি');
      return;
    }

    stopCrashMonitor();

    shell(`
      <div class="page">
        <h3>${esc(g.name)}</h3>
        <div class="card game-frame">
          <iframe id="customGame" title="Custom game" sandbox="allow-scripts" referrerpolicy="no-referrer"></iframe>
        </div>
        <button class="secondary" onclick="home()">ফিরে যান</button>
      </div>
    `);

    $('#customGame').srcdoc = g.html_content;
    return;
  }

  if (g.game_type === 'aviator') {
    showAviatorLoading();
    window.setTimeout(() => aviator(g), 1000);
  }
  else if (g.game_type === 'superace') superAce(g);
  else if (g.game_type === 'minigame') miniGame(g);
  else if (g.game_type === 'evolution-demo') evolutionDemo(g);
}


/* ==========================================
   FREE VIRTUAL-COIN MINI GAMES
========================================== */
const MINI_GAME_INFO = {
  'gold-mines':{icon:'💎',subtitle:'Find a safe gem tile',choices:[['1','1'],['2','2'],['3','3'],['4','4'],['5','5']],hint:'একটি ঘর বাছুন। মাইন এড়াতে পারলে 1.8x।'},
  'plinko':{icon:'🔴',subtitle:'Drop the ball',choices:[],hint:'বলটি নিজে থেকেই একটি মাল্টিপ্লায়ার ঘরে পড়বে।'},
  'classic-dice':{icon:'🎲',subtitle:'Predict the dice',choices:[['high','HIGH · 4–6'],['low','LOW · 1–3']],hint:'High বা Low বেছে নিন। সঠিক হলে 1.9x।'},
  'royal-coinflip':{icon:'🪙',subtitle:'Heads or Tails',choices:[['heads','HEADS'],['tails','TAILS']],hint:'এক পাশ বেছে নিন। সঠিক হলে 1.9x।'},
  'european-roulette':{icon:'🎡',subtitle:'Choose a colour',choices:[['red','RED'],['black','BLACK'],['green','GREEN · 0']],hint:'লাল/কালোতে 1.9x, সবুজ 0-তে 14x।'},
  'blackjack-21':{icon:'🂡',subtitle:'Reach 18–21',choices:[],hint:'কার্ড তুলুন। সার্ভার ফলাফল তৈরি করবে; ১৮ বা বেশি হলে 1.8x।'},
  'baccarat':{icon:'♠️',subtitle:'Player · Banker · Tie',choices:[['player','PLAYER'],['banker','BANKER'],['tie','TIE']],hint:'Player/Banker 1.95x, Tie 8x।'},
  'diamond-slots':{icon:'💎',subtitle:'Match the reels',choices:[],hint:'তিনটি রিল ঘুরবে। তিনটি এক হলে 5x, দুটি মিললে 1.5x।'},
  'fortune-wheel':{icon:'🎯',subtitle:'Spin for a multiplier',choices:[],hint:'চাকা ঘুরিয়ে 0x থেকে 10x পর্যন্ত ফল পান।'},
  'royal-keno':{icon:'👑',subtitle:'Pick a lucky number',choices:Array.from({length:10},(_,i)=>[String(i+1),String(i+1)]),hint:'১–১০ থেকে নম্বর বাছুন। মিললে 8x।'},
  'live-roulette':{icon:'🎡',subtitle:'Live Roulette Table',choices:[['red','RED'],['black','BLACK'],['green','GREEN · 0']],hint:'ডিলার-স্টাইল সিমুলেটেড রুলেট টেবিল। লাল/কালো 1.9x, সবুজ 14x।'},
  'live-blackjack':{icon:'🂡',subtitle:'Live Blackjack Table',choices:[],hint:'অ্যানিমেটেড ডিলার কার্ড খুলবে। এটি সিমুলেটেড টেবিল, আসল লাইভ ডিলার নয়।'},
  'live-baccarat':{icon:'♠️',subtitle:'Live Baccarat Table',choices:[['player','PLAYER'],['banker','BANKER'],['tie','TIE']],hint:'ডিলার-স্টাইল সিমুলেটেড Baccarat। Player/Banker 1.95x, Tie 8x।'}
};
/* Evolution-style preview screens. Visual-only demo, not provider streams. */
function evolutionDemo(g) {
  stopCrashMonitor();
  const demos = {
    'evo-crazy-time': ['🎡', 'BONUS WHEEL', 'crazy', '/live-casino/game-shows/crazy-time/'],
    'evo-funky-time': ['🪩', 'FUNKY BONUS', 'funky', '/live-casino/game-shows/funky-time/'],
    'evo-disco-balls': ['🪩', 'DISCO BALLS', 'disco', '/live-casino/game-shows/disco-balls/'],
    'evo-mega-ball': ['🔮', 'MEGA BALL', 'mega', '/live-casino/game-shows/mega-ball/'],
    'evo-dream-catcher': ['🌙', 'DREAM CATCHER', 'dream', '/live-casino/game-shows/dream-catcher/'],
    'evo-lightning-roulette': ['⚡', 'LIGHTNING ROULETTE', 'lightning', '/live-casino/live-roulette/lightning-roulette/'],
    'evo-monopoly-live': ['🏙️', 'MONOPOLY LIVE', 'monopoly', '/live-casino/game-shows/monopoly-live/'],
    'evo-deal-or-no-deal': ['💼', 'DEAL OR NO DEAL', 'deal', '/live-casino/game-shows/deal-or-no-deal-live/'],
    'evo-crazy-coin-flip': ['🪙', 'CRAZY COIN FLIP', 'coin', '/live-casino/crazy-coin-flip/'],
    'evo-xxx-lightning': ['⚡', 'XXXTREME LIGHTNING', 'lightning', '/live-casino/live-roulette/xxxtreme-lightning-roulette/']
  };
  const [symbol, label, theme, path] = demos[g.id] || ['🎲', 'LIVE GAME', 'crazy', '/'];
  const officialUrl = 'https://games.evolution.com' + path;
  shell(`
    <div class="page evo-demo-page">
      <div class="evo-demo-top">
        <button class="secondary" onclick="home()">‹ BACK</button>
        <span class="evo-demo-live"><i></i> OFFICIAL VIDEO</span>
      </div>
      <h2 class="evo-video-title">${esc(g.name)}</h2>
      <section class="evo-video-frame-wrap">
        <iframe class="evo-video-frame" title="${esc(g.name)} official Evolution video page"
          src="${officialUrl}" loading="lazy" allow="autoplay; fullscreen; picture-in-picture"
          referrerpolicy="strict-origin-when-cross-origin"></iframe>
      </section>
      <section class="card evo-demo-notice">
        <b>OFFICIAL EVOLUTION FREEPLAY</b>
        <p>এটি Evolution-এর অফিসিয়াল ফ্রি-প্লে ভিডিও পেজ। TK777 থেকে কোনো বেট বা টাকা জমা হবে না। ভিডিওটি এখানে না চললে নিচের অফিসিয়াল লিংক ব্যবহার করুন।</p>
        <a class="button secondary evo-official-link" href="${officialUrl}" target="_blank" rel="noopener noreferrer">Evolution-এ ভিডিও খুলুন ↗</a>
      </section>
      <button class="secondary evo-demo-back" onclick="home()">গেম তালিকায় ফিরে যান</button>
    </div>
  `);
}

function miniGameStage(gameId) {
  const stages = {
    'gold-mines':'<div class="mg-mines-grid">'+Array.from({length:5},(_,i)=>'<span class="mg-mine-tile" style="--i:'+i+'">?</span>').join('')+'</div>',
    'plinko':'<div class="mg-plinko"><div class="mg-plinko-pegs">'+Array.from({length:6},(_,r)=>'<div>'+Array.from({length:r+3},()=>'<i></i>').join('')+'</div>').join('')+'</div><span class="mg-plinko-ball">●</span><div class="mg-plinko-bins"><i>0.5x</i><i>1x</i><i>2x</i><i>5x</i><i>1x</i></div></div>',
    'classic-dice':'<div class="mg-dice">⚄</div>',
    'royal-coinflip':'<div class="mg-coin"><span>TK</span></div>',
    'european-roulette':'<div class="mg-roulette-wrap"><div class="mg-roulette"><span>0</span>'+Array.from({length:11},(_,i)=>'<b>'+(i+1)+'</b>').join('')+'</div><i class="mg-roulette-pointer"></i></div>',
    'blackjack-21':'<div class="mg-cards"><span>?</span><span>?</span><span>?</span></div>',
    'baccarat':'<div class="mg-baccarat"><div><small>PLAYER</small><span>?</span><span>?</span></div><div><small>BANKER</small><span>?</span><span>?</span></div></div>',
    'diamond-slots':'<div class="mg-reels"><span>💎</span><span>👑</span><span>7️⃣</span></div>',
    'fortune-wheel':'<div class="mg-wheel-wrap"><i class="mg-wheel-pointer"></i><div class="mg-wheel"><b>2x</b><b>5x</b><b>0x</b><b>3x</b><b>10x</b><b>1x</b><b>4x</b><b>0x</b></div></div>',
    'royal-keno':'<div class="mg-keno-balls">'+Array.from({length:10},(_,i)=>'<span style="--i:'+i+'">'+(i+1)+'</span>').join('')+'</div>',
    'live-roulette':'<div class="live-table-scene"><div class="live-dealer"><span>👩🏻‍💼</span><b>DEALER MAYA</b></div><div class="mg-roulette-wrap"><div class="mg-roulette"><span>0</span>'+Array.from({length:11},(_,i)=>'<b>'+(i+1)+'</b>').join('')+'</div><i class="mg-roulette-pointer"></i></div><small>SIMULATED LIVE ROULETTE</small></div>',
    'live-blackjack':'<div class="live-table-scene"><div class="live-dealer"><span>👨🏻‍💼</span><b>DEALER ALEX</b></div><div class="mg-cards"><span>?</span><span>?</span><span>?</span></div><small>SIMULATED LIVE BLACKJACK</small></div>',
    'live-baccarat':'<div class="live-table-scene"><div class="live-dealer"><span>👩🏻‍💼</span><b>DEALER LUNA</b></div><div class="mg-baccarat"><div><small>PLAYER</small><span>?</span><span>?</span></div><div><small>BANKER</small><span>?</span><span>?</span></div></div><small>SIMULATED LIVE BACCARAT</small></div>'
  };
  return '<div class="mini-stage mini-stage-'+gameId+'" id="miniStage">'+(stages[gameId]||'<div class="mg-fallback">✨</div>')+'</div>';}
function miniGame(g) {
  stopCrashMonitor();
  const info = MINI_GAME_INFO[g.id];
  if (!info) return toast('গেমটি প্রস্তুত নয়');  const buttons = info.choices.length
    ? info.choices.map(([value,label])=>'<button type="button" class="mini-choice" data-choice="'+esc(value)+'" onclick="selectMiniChoice(this)">'+esc(label)+'</button>').join('')
    : '';
  shell(`
    <div class="page mini-game-page">
      <div class="mini-game-top"><button class="secondary" onclick="home()">‹ BACK</button><b>${esc(g.name)}</b><span id="miniBalance">${Number(me.balance).toLocaleString("en-US")} Coin</span></div>
      <section class="card mini-game-board">
        <div class="mini-game-kicker">${g.id.startsWith("live-") ? "TK777 • SIMULATED LIVE TABLE" : "TK777 • FREE ARCADE"}</div>
        <h2>${esc(g.name)}</h2><p class="muted">${esc(info.subtitle)}</p>
        ${miniGameStage(g.id)}
        <div class="mini-result" id="miniResult">READY TO PLAY</div>
        <div class="mini-detail" id="miniDetail">${esc(info.hint)}</div>
        ${buttons ? '<div class="mini-choices" id="miniChoices">'+buttons+'</div>' : ''}
        <label for="miniBet">BET · VIRTUAL COIN</label>
        <input class="field" id="miniBet" type="number" min="1" max="1000000" step="1" value="10">
        <button class="primary mini-play-button" id="miniPlay" onclick="playMiniGame('${esc(g.id)}')">▶ PLAY NOW</button>
        <small class="muted">শুধু নগদমূল্যহীন Virtual Coin · কোনো বাস্তব অর্থ নয়</small>
      </section>
      <button class="secondary" onclick="home()">ফিরে যান</button>
    </div>  `);
}
function selectMiniChoice(button) {
  document.querySelectorAll('.mini-choice').forEach(x=>x.classList.remove('selected'));
  button.classList.add('selected');
}
async function playMiniGame(gameId) {
  const button = document.getElementById('miniPlay');
  const bet = Number(document.getElementById('miniBet')?.value);
  const selected = document.querySelector('.mini-choice.selected');
  const choice = selected?.dataset.choice || '';
  if (!Number.isSafeInteger(bet) || bet < 1 || bet > 1000000) return toast('১ থেকে ১০,০০,০০০-এর মধ্যে বেট দিন');
  const info = MINI_GAME_INFO[gameId];
  if (info?.choices.length && !choice) return toast('আগে একটি অপশন বেছে নিন');
  button.disabled = true;
  button.textContent = 'ANIMATING...';
  const stage = document.getElementById('miniStage');
  if (stage) { stage.classList.remove('is-result'); stage.classList.add('is-spinning'); }
  const startedAt = Date.now();
  try {
    const r = await api('/mini-play',{gameId,betAmount:bet,choice});
    const remaining = Math.max(0,1700-(Date.now()-startedAt));
    if (remaining) await new Promise(resolve=>setTimeout(resolve,remaining));
    me.balance = r.balance;
    const bal = document.getElementById('miniBalance');
    if (bal) bal.textContent = Number(r.balance).toLocaleString('en-US')+' Coin';
    const result = document.getElementById('miniResult');
    if (result) result.textContent = r.result;
    const detail = document.getElementById('miniDetail');
    if (detail) detail.textContent = r.detail+' · '+r.multiplier+'x · পেআউট '+r.payout+' কয়েন';
    if (stage) { stage.classList.remove('is-spinning'); stage.classList.add('is-result'); }
    toast(r.payout > bet ? 'আপনি জিতেছেন!' : r.payout === bet ? 'বেট ফেরত এসেছে' : 'এই রাউন্ডে জয় হয়নি');
  } catch(e) {
    if (stage) stage.classList.remove('is-spinning');
    toast(e.message);
  } finally { button.disabled = false; button.textContent = '↻ PLAY AGAIN'; }
}
/* ==========================================
   TK777 FLIGHT GAME SCREEN
========================================== */

function aviator(g) {
  const aviatorTitle = g.name || 'Aviator';
  stopCrashMonitor();

  crashSlots = [
    {roundId:null,busy:false,status:'ready',auto:false,autoBet:false,autoTarget:2,lastAutoSessionId:null,pendingBet:null},
    {roundId:null,busy:false,status:'ready',auto:false,autoBet:false,autoTarget:2,lastAutoSessionId:null,pendingBet:null}
  ];
  crashGameId = g.id;
  crashPhase = 'countdown';
  aviatorFeedMode = 'all'; aviatorFeedPeriod = 'day'; aviatorFeedSort = 'win'; aviatorFeedSessionId = null;

  $('#app').innerHTML = `
    <main class="aviator-app">
      <header class="aviator-header">
        <button class="aviator-back" onclick="home()" aria-label="Back">‹</button>
        <div class="aviator-wordmark">${esc(aviatorTitle)}<span>TK777</span></div>
        <button class="aviator-menu" type="button" onclick="toast(&quot;Game menu&quot;)" aria-label="Game menu">☰</button>
        <div class="aviator-wallet"><small>VIRTUAL BALANCE</small><b id="gameBalance">${money(me.balance)}</b></div>
      </header>

      <div class="aviator-ticker">
        <span class="ticker-label">LAST</span>
        <div id="crashHistoryTicker" class="ticker-values"><i>Loading results…</i></div>
        <button class="history-more-button" type="button" onclick="toggleCrashHistory()" aria-label="Show 15 more multipliers">⋯</button>
        <div id="crashHistoryMore" class="history-more-popover" hidden></div>
      </div>

      <section class="aviator-game-body">
        <div class="aviator-stage countdown" id="aviatorStage">
          <div class="aviator-rays"></div>
          <div class="aviator-sky"></div>
          <div class="aviator-stars"></div>
          <div class="aviator-clouds cloud-back"></div>
          <div class="aviator-clouds cloud-middle"></div>
          <div class="aviator-clouds cloud-front"></div>
          <div class="stage-flash" id="stageFlash"></div>

          <div class="aviator-promo" id="aviatorPromo">
            <div class="promo-partners"><b>UFC</b><i></i><strong>${esc(aviatorTitle)}</strong></div>
            <div class="promo-official">OFFICIAL PARTNERS</div>
            <div class="promo-progress"><span></span></div>
            <div class="promo-spribe">
              <b>✺ SPRIBE</b>
              <span>Official Game <em>✓</em></span>
              <small>Since 2019</small>
            </div>
            <div class="promo-plane">✈</div>
          </div>

          <div class="crash-flew-away" aria-hidden="true">FLEW AWAY!</div>
          <div class="multiplier" id="multi">1.00x</div>
          <div class="crash-status" id="crashStatus">WAITING FOR NEXT ROUND</div>
          <div class="aviator-crowd" id="aviatorCrowd" aria-label="Animated player count">
            <span class="crowd-avatar crowd-avatar-one"><i></i></span>
            <span class="crowd-avatar crowd-avatar-two"><i></i></span>
            <span class="crowd-avatar crowd-avatar-three"><i></i></span>
            <b id="aviatorCrowdCount">1</b>
          </div>

          <svg class="flight-chart" id="flightChart" viewBox="0 0 1000 440" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="flightLine" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0%" stop-color="#ff304c"/>
                <stop offset="100%" stop-color="#ff304c"/>
              </linearGradient>
              <linearGradient id="flightFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#b30b32" stop-opacity=".78"/>
                <stop offset="100%" stop-color="#ed1741" stop-opacity=".58"/>
              </linearGradient>
              <filter id="flightGlow">
                <feGaussianBlur stdDeviation="4" result="blur"/>
                <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
              </filter>
            </defs>
            <path id="flightArea" class="flight-area" d="M35 405 L35 440 L35 440 Z"/>
            <path id="flightPath" class="flight-path" d="M35 405"/>
            <circle id="flightDot" class="flight-dot" cx="35" cy="405" r="6"/>
          </svg>

          <div class="plane-trail" id="planeTrail"></div>
          <div class="plane-wrap" id="planeWrap">
            <svg class="plane user-plane" id="plane" viewBox="110 95 340 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="User-designed red aircraft"><path d="M357,187 L349,179 L312,193 L311,195 L350,203 L357,190Z M371,168 L369,169 L366,178 L364,178 L361,174 L358,174 L358,177 L364,184 L358,200 L362,198 L367,191 L372,194 L374,193 L369,185Z M403,168 L410,184 L414,182 L423,170 L422,168 L412,166 L404,166Z M405,170 L407,168 L417,168 L420,170 L408,175Z M409,194 L398,166 L389,158 L369,160 L337,169 L328,169 L318,164 L310,163 L298,167 L278,178 L271,184 L270,192 L296,195 L301,191 L344,171 L375,162 L384,162 L388,167 L401,199 L397,200 L392,198 L359,215 L344,219 L336,216 L333,213 L335,209 L329,206 L218,188 L206,188 L196,192 L192,197 L205,210 L214,206 L216,210 L213,213 L190,224 L187,228 L186,235 L212,223 L215,223 L218,228 L210,233 L211,235 L238,223 L241,224 L239,227 L183,253 L173,250 L147,230 L138,228 L122,236 L123,239 L133,234 L136,235 L126,242 L118,245 L116,251 L119,252 L130,248 L155,273 L158,273 L159,271 L139,249 L140,246 L144,245 L163,257 L174,259 L174,262 L166,265 L165,268 L169,269 L231,244 L235,244 L240,249 L246,250 L296,233 L318,223 L334,224 L329,228 L227,262 L181,274 L156,276 L149,280 L153,284 L159,284 L160,287 L164,289 L183,282 L322,243 L357,231 L381,221 L403,209 L409,201Z M216,192 L220,191 L275,201 L308,205 L329,209 L330,211 L325,216 L321,217 L226,196Z M310,173 L308,176 L291,184 L282,184 L280,182 L287,176 L298,171 L306,171Z M308,167 L314,166 L328,173 L314,181 L311,181 L310,179 L317,175 L317,172 L309,169Z" fill="#f02036" fill-rule="evenodd" stroke="#f02036" stroke-linejoin="round" stroke-width="1"/><g class="user-plane-propeller" transform="translate(427 190)"><g class="user-plane-propeller-spin"><path d="M-3,-5 C-10,-22 -8,-43 0,-57 C8,-43 10,-22 3,-5Z" fill="#f02036" stroke="#f02036" stroke-linejoin="round"/><path d="M-3,-5 C-10,-22 -8,-43 0,-57 C8,-43 10,-22 3,-5Z" transform="rotate(180)" fill="#f02036" stroke="#f02036" stroke-linejoin="round"/></g><circle cx="0" cy="0" r="4" fill="#f02036"/></g></svg>
            <div class="plane-fire"></div>
          </div>
          
        </div>

        <div class="aviator-bet-panels">
          ${[0,1].map(i => `
            <section class="aviator-bet-card">
              <div class="bet-mode-tabs">
                <button id="betMode${i}" class="mode-tab active" onclick="setAviatorMode(${i},'bet')">Bet</button>
                <button id="autoMode${i}" class="mode-tab" onclick="setAviatorMode(${i},'auto')">Auto</button>
              </div>
              <div class="bet-card-main">
                <div class="bet-amount-side">
                  <div class="bet-amount-wrap">
                    <button type="button" onclick="adjustQuickBet(${i},-1)" aria-label="Decrease bet">−</button>
                    <input id="crashBet${i}" type="number" min="1" max="1000000" step="1" value="10" aria-label="Bet amount" oninput="syncBetButton(${i})" onchange="syncBetButton(${i})">
                    <button type="button" onclick="adjustQuickBet(${i},1)" aria-label="Increase bet">+</button>
                  </div>
                  <div class="quick-bets">
                    ${[1,10,50,100].map(v => `<button type="button" onclick="setQuickBet(${i},${v})">${v}</button>`).join('')}
                  </div>
                </div>
                <div class="bet-action-side">
                  <button class="aviator-bet-button" id="startCrash${i}" onclick="startCrash(${i})">Bet<br><b>BDT 10.00</b></button>
                  <button class="aviator-cashout-button" id="cashoutBtn${i}" disabled onclick="cashout(${i})">Cash Out<br><b>BDT 0.00</b></button>
                  <button class="aviator-cancel-button" id="cancelAuto${i}" onclick="cancelAuto(${i})" disabled>Cancel</button>
                </div>
              </div>
              <div class="aviator-auto-row" id="autoOptions${i}">
                <label><input type="checkbox" id="autoBetToggle${i}" onchange="toggleAutoBet(${i},this.checked)"> Auto Bet</label>
                <label><input type="checkbox" id="autoToggle${i}" onchange="toggleAuto(${i},this.checked)"> Auto Cash Out</label>
                <label class="auto-cash-label">Cash Out at
                  <input type="number" id="autoTarget${i}" min="1.01" step="any" value="${Number(crashSlots[i]?.autoTarget || 2).toFixed(2)}" oninput="setAutoTarget(${i},this.value)" ${crashSlots[i]?.auto ? '' : 'disabled'}><span>x</span>
                </label>
              </div>
              
            </section>
          `).join('')}
        </div>
        <section class="aviator-live-panel" id="aviatorLivePanel">
          <div class="aviator-feed-tabs" role="tablist" aria-label="Live bets">
            <button id="feedAll" class="active" type="button" onclick="setAviatorFeed('all')">ALL BETS</button>
            <button id="feedMy" type="button" onclick="setAviatorFeed('my')">MY BETS</button>
            <button id="feedTop" type="button" onclick="setAviatorFeed('top')">TOP</button>
          </div>
          <div class="aviator-feed-heading"><b id="feedSummaryTitle">ALL BETS</b></div>
          <div id="aviatorFeedFilters" class="aviator-feed-filters" hidden></div>
          <div id="crashHistory" class="aviator-feed-table"><div class="aviator-feed-loading">Loading bets…</div></div>
        </section>
        <div class="aviator-footer-note">TK777 • BDT OFFICIALS GAME</div>

      </section>
    </main>
  `;

  startCrashMonitor(g.id);
}

function syncBetButton(index) {
  const input = $('#crashBet'+index);
  const btn = $('#startCrash'+index);
  if (!input || !btn) return;
  const slot = crashSlots[index];
  if (slot?.roundId && crashPhase === 'countdown') return;
  const amount = Number(input.value);
  const shown = Number.isFinite(amount) && amount >= 0 ? amount : 0;
  btn.innerHTML = 'Bet<br><b>BDT '+shown.toFixed(2)+'</b>';
  btn.classList.remove('is-bet-cancel');
}

function setQuickBet(index, amount) {
  const input = $('#crashBet'+index);
  const slot = crashSlots[index];
  if (!input || !slot || slot.roundId || slot.pendingBet || (slot.busy && crashPhase === 'countdown')) return;
  input.value = String(amount);
  syncBetButton(index);
}

function adjustQuickBet(index, direction) {
  const input = $('#crashBet'+index);
  const slot = crashSlots[index];
  if (!input || !slot || slot.roundId || slot.pendingBet || (slot.busy && crashPhase === 'countdown')) return;
  const current = Math.max(1,Number(input.value)||1);
  const next = Math.max(1,Math.min(1000000,current + direction*10));
  input.value = String(next);
  syncBetButton(index);
}

function setAviatorMode(index, mode) {
  const bet = $('#betMode'+index);
  const auto = $('#autoMode'+index);
  const options = $('#autoOptions'+index);
  if (bet) bet.classList.toggle('active',mode==='bet');
  if (auto) auto.classList.toggle('active',mode==='auto');
  if (options) options.classList.toggle('auto-mode-active',mode==='auto');
}

/* ==========================================
   CRASH ROUND MONITOR
========================================== */

function startCrashMonitor(gameId) {
  stopCrashMonitor();
  crashGameId = gameId;
  pollCrashState();
  aviatorFeedTimer = setInterval(loadAviatorFeed,5000);
  crashTimer = setInterval(() => { pollCrashState(); },300);
}

function multiplierHistoryClass(value) {
  const n = Number(value);
  if (n >= 10) return 'history-pink';
  if (n >= 2) return 'history-purple';
  return 'history-blue';
}

function updateCrashHistory(previous) {
  crashHistoryData = Array.isArray(previous) ? previous.slice(0,25) : [];
  const ticker = $('#crashHistoryTicker');
  const more = $('#crashHistoryMore');
  const renderChip = x => {
    const n = Number(x.crash_multiplier);
    return `<span class="${multiplierHistoryClass(n)}">${n.toFixed(2)}x</span>`;
  };
  if (ticker) {
    ticker.innerHTML = crashHistoryData.length
      ? crashHistoryData.slice(0,10).map(renderChip).join('')
      : '<i>No previous rounds yet</i>';
  }
  if (more) {
    const extra = crashHistoryData.slice(10,25);
    more.innerHTML = extra.length
      ? '<div class="history-more-title">PREVIOUS 15 RESULTS</div><div class="history-more-grid">'+extra.map(renderChip).join('')+'</div>'
      : '<div class="history-more-title">আরও পুরোনো রাউন্ড নেই</div>';
  }
}

function toggleCrashHistory() {
  const panel = $('#crashHistoryMore');
  const button = $('.history-more-button');
  if (!panel) return;
  const opening = panel.hidden;
  panel.hidden = !opening;
  if (button) button.classList.toggle('active',opening);
}
function aviatorMoney(value) {
  return 'BDT ' + Number(value || 0).toLocaleString('en-US',{maximumFractionDigits:2});
}
function aviatorMaskedName(value) {
  const name=String(value||'Player');
  if(name.length<=3)return name.charAt(0)+'***';
  return name.slice(0,2)+'***'+name.slice(-2);
}
function aviatorFeedStatus(status) {
  if(status==='pending')return '<i class="feed-status-muted">—</i>';
  if(status==='active')return '<i class="feed-status-live">LIVE</i>';
  if(status==='cashed_out')return '<i class="feed-status-win">CASHED OUT</i>';
  if(status==='crashed')return '<i class="feed-status-loss">LOST</i>';
  if(status==='cancelled')return '<i class="feed-status-muted">CANCELLED</i>';
  return '<i class="feed-status-muted">'+esc(status||'—')+'</i>';
}
function createAviatorSimulatedBets() {
  // Simulated activity is illustrative only and is shown only after a simulated
  // cash-out during the current live round. It is never stored as a real wager.
  if (crashPhase !== 'active') return [];
  const roundId = String(aviatorSimRoundId || aviatorFeedSessionId || crashVisualStartMs || 'current-round');
  // A round transition may pre-set aviatorSimRoundId before this function runs.
  // Also initialize the demo sample when the current round has no generated rows.
  if (aviatorSimRoundId !== roundId || !Array.isArray(aviatorSimRoundBets) || aviatorSimRoundBets.length === 0) {
    aviatorSimRoundId = roundId;
    const first=['Rafi','Sakib','Nayeem','Tamim','Fahim','Rakib','Imran','Hasan','Arif','Siam','Nabil','Shuvo','Tanvir','Riad','Mahin','Asif','Jubayer','Farhan','Mehedi','Sajid'];
    const last=['77','BD','09','X','24','Pro','88','Khan','H','21','Star','Max','71','King','05','R','33','Live','Ace','90'];
    const names=[];
    for(let i=0;i<first.length;i++)for(let j=0;j<last.length;j++)names.push(first[i]+last[(j+i*7)%last.length]);
    for(let i=names.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[names[i],names[j]]=[names[j],names[i]];}
    // Keep a transparent sample of 15–25 demo cash-outs within the early
    // flight range so they can appear during ordinary rounds. Remaining demo
    // entries have higher targets and appear only if the live multiplier reaches them.
    const demoCashoutCount=15+Math.floor(Math.random()*11);
    aviatorSimRoundBets = names.slice(0,50).map((username,index)=>{
      const target=index<demoCashoutCount
        ? Math.round((1.01+Math.random()*.99)*100)/100
        : Math.round((2.01+Math.random()*7.99)*100)/100;
      const high=Math.random()<.14;
      const bet_amount=high?Math.floor(5000+Math.random()*45000):Math.floor(50+Math.random()*4950);
      return {id:'sim-'+roundId+'-'+index,username,bet_amount,target,simulated:true};
    });
  }
  const reached=Math.max(1,Number(crashVisualValue)||1);
  return aviatorSimRoundBets
    .filter(row=>reached>=row.target)
    .map(row=>({...row,status:'cashed_out',cashout_multiplier:row.target,payout:Math.floor(row.bet_amount*row.target)}));
}
function clearAviatorSimulatedFeed() {
  if (crashPhase === 'countdown' || crashPhase === 'crashed') {
    aviatorSimRoundId = null;
    aviatorSimRoundBets = [];
  }
  const target=$('#crashHistory');
  if (!target || aviatorFeedMode !== 'all') return;
  target.querySelectorAll('.feed-simulated-row').forEach(row=>row.remove());
}
function renderAviatorBetRows(rows, mode) {
  if(!Array.isArray(rows)||!rows.length)return '<div class="aviator-feed-empty">BET RUNNING<span class="aviator-running-dots"><i>.</i><i>.</i><i>.</i></span></div>';
  // Hide losing rows from the public bet feed; real wager records remain unchanged.
  rows=rows.filter(row=>!['crashed','lost'].includes(String(row.status||'').toLowerCase()));
  if(!rows.length)return '<div class="aviator-feed-empty">BET RUNNING<span class="aviator-running-dots"><i>.</i><i>.</i><i>.</i></span></div>';
  // In ALL BETS, show the highest successful cash-out multiplier first.
  // Rows without a completed cash-out stay below completed cash-outs.
  if(mode==='all') rows=[...rows].sort((a,b)=>{
    const aCash=Number(a.cashout_multiplier)||0, bCash=Number(b.cashout_multiplier)||0;
    return bCash-aCash;
  });
  const my=mode==='my';
  return '<div class="aviator-feed-head"><span>USER</span><span>BET BDT</span><span>X</span><span>CASH OUT BDT</span></div>'+
    rows.map(row=>{
      const paid=Number(row.payout||0), cash=Number(row.cashout_multiplier||0);
      const player=my?'You':aviatorMaskedName(row.username);
      const result=cash>0?cash.toFixed(2)+'x':'—';
      return '<div class="aviator-feed-row '+(cash>0?'feed-cashed-out':'')+(row.simulated?' feed-simulated-row':'')+'"><span class="feed-player">'+esc(player)+'</span><b>'+aviatorMoney(row.bet_amount)+'</b><span>'+(cash>0?'<em class="feed-multiplier">'+result+'</em>':aviatorFeedStatus(row.status))+'</span><strong class="'+(paid>0?'feed-win-amount':'')+'">'+(paid>0?aviatorMoney(paid):'—')+'</strong></div>';
    }).join('');
}
function renderAviatorFeedSection(label,rows,mode,simulated=false) {
  const heading=mode==='all'?'':'<div class="aviator-feed-section-title'+(simulated?' is-simulated':'')+'">'+esc(label)+'</div>';
  return '<div class="aviator-feed-section">'+heading+renderAviatorBetRows(rows,mode)+'</div>';
}
function refreshAviatorDemoFeed() {
  if (aviatorFeedMode !== 'all' || crashPhase !== 'active') return;
  // If the feed request was skipped or failed while a previous request was busy,
  // retry it during the active round; the animation loop will call this again.
  if (!aviatorFeedHasLoaded) {
    if (!aviatorFeedBusy) loadAviatorFeed();
    return;
  }
  const target=$('#crashHistory');
  if (!target) return;
  const simulatedBets=createAviatorSimulatedBets();
  if (simulatedBets.length === aviatorSimLastRenderedCount) return;
  aviatorSimLastRenderedCount=simulatedBets.length;
  target.innerHTML=renderAviatorFeedSection('ALL BETS',[...aviatorFeedLastRealBets,...simulatedBets],'all');
}
function setAviatorFeed(mode) {
  aviatorFeedMode=mode;
  ['all','my','top'].forEach(key=>{
    const button=$('#feed'+(key==='all'?'All':key==='my'?'My':'Top'));
    if(button)button.classList.toggle('active',key===mode);
  });
  loadAviatorFeed();
}
function setAviatorTopFilter(kind,value) {
  if(kind==='period')aviatorFeedPeriod=value;
  if(kind==='sort')aviatorFeedSort=value;
  loadAviatorFeed();
}
async function loadAviatorFeed() {
  const panel=$('#aviatorLivePanel'), target=$('#crashHistory');
  if(!panel||!target||aviatorFeedBusy)return;
  aviatorFeedBusy=true;
  const mode=aviatorFeedMode;
  try {
    const data=await api('/crash/feed',{gameId:crashGameId,sessionId:aviatorFeedSessionId,mode,period:aviatorFeedPeriod,sort:aviatorFeedSort});
    if(!$('#aviatorLivePanel')||mode!==aviatorFeedMode)return;
    const title=$('#feedSummaryTitle'),summary=$('#feedSummaryText'),filters=$('#aviatorFeedFilters');
    const simulatedBets=createAviatorSimulatedBets();
    if(mode==='all'){
      aviatorFeedLastRealBets=Array.isArray(data.bets)?data.bets:[];
      aviatorFeedLastTotal=Number(data.total||0);
      aviatorFeedHasLoaded=true;
      aviatorSimLastRenderedCount=simulatedBets.length;
      if(title)title.textContent='ALL BETS';
      if(filters)filters.hidden=true;
      target.innerHTML=renderAviatorFeedSection('ALL BETS',[...aviatorFeedLastRealBets,...simulatedBets],'all');
    } else if(mode==='my'){
      if(title)title.textContent='MY BETS';
      if(summary)summary.textContent='';
      if(filters)filters.hidden=true;
      target.innerHTML=renderAviatorBetRows(data.bets,'my');
    } else {
      if(title)title.textContent='TOP';
      if(summary)summary.textContent='';
      if(filters){
        filters.hidden=false;
        filters.innerHTML='<div class="feed-filter-group top-kind-filters"><button class="'+(aviatorFeedSort==='huge'?'active':'')+'" onclick="setAviatorTopFilter(\'sort\',\'huge\')">HUGE WINS</button><button class="'+(aviatorFeedSort==='biggest'?'active':'')+'" onclick="setAviatorTopFilter(\'sort\',\'biggest\')">BIGGEST WINS</button><button class="'+(aviatorFeedSort==='multiplier'?'active':'')+'" onclick="setAviatorTopFilter(\'sort\',\'multiplier\')">MULTIPLIERS</button></div><div class="feed-filter-group top-period-filters"><button class="'+(aviatorFeedPeriod==='day'?'active':'')+'" onclick="setAviatorTopFilter(\'period\',\'day\')">DAY</button><button class="'+(aviatorFeedPeriod==='month'?'active':'')+'" onclick="setAviatorTopFilter(\'period\',\'month\')">MONTH</button><button class="'+(aviatorFeedPeriod==='year'?'active':'')+'" onclick="setAviatorTopFilter(\'period\',\'year\')">YEAR</button></div>';
      }
      const rows=aviatorFeedSort==='multiplier'?data.topMultipliers:aviatorFeedSort==='biggest'?data.topBiggestWins:data.topHugeWins;
      const simulatedTop=simulatedBets.filter(row=>row.status==='cashed_out');
      simulatedTop.sort((a,b)=>aviatorFeedSort==='multiplier'?b.cashout_multiplier-a.cashout_multiplier:aviatorFeedSort==='biggest'?b.bet_amount-a.bet_amount:b.payout-a.payout);
      const combinedTop=[...(Array.isArray(rows)?rows:[]),...simulatedTop.slice(0,20)];
      combinedTop.sort((a,b)=>aviatorFeedSort==='multiplier'?Number(b.cashout_multiplier||0)-Number(a.cashout_multiplier||0):aviatorFeedSort==='biggest'?Number(b.bet_amount||0)-Number(a.bet_amount||0):Number(b.payout||0)-Number(a.payout||0));
      target.innerHTML=renderAviatorFeedSection('TOP BETS',combinedTop.slice(0,40),'all');
    }
  } catch(error) {
    if(target&&$('#aviatorLivePanel'))target.innerHTML='<div class="aviator-feed-empty">Bets could not be loaded. Please retry.</div>';
  } finally { aviatorFeedBusy=false; }
}

function updateSlotStatus(i,text) {
  const el = $('#slotStatus'+i);
  if (el) el.textContent = text;
}

function updateSlotButtons(i) {
  const slot = crashSlots[i];
  const start = $('#startCrash'+i);
  const cash = $('#cashoutBtn'+i);
  const cancel = $('#cancelAuto'+i);
  const autoToggle = $('#autoToggle'+i);
  const autoBetToggle = $('#autoBetToggle'+i);
  const targetInput = $('#autoTarget'+i);
  const betInput = $('#crashBet'+i);
  const betCard = start.closest('.aviator-bet-card');
  const betAmountLocked = !!slot.roundId || !!slot.pendingBet || (slot.busy && crashPhase === 'countdown');

  if (!start || !cash) return;

  if (betInput) betInput.disabled = betAmountLocked;
  if (betCard) betCard.querySelectorAll('.bet-amount-wrap button, .quick-bets button').forEach(button => { button.disabled = betAmountLocked; });

  if (autoToggle) autoToggle.checked = !!slot.auto;
  if (autoBetToggle) autoBetToggle.checked = !!slot.autoBet;

  if (targetInput) {
    targetInput.disabled = !slot.auto;
    targetInput.classList.toggle('auto-target-enabled',!!slot.auto);
    if (document.activeElement !== targetInput) {
      targetInput.value = Number(slot.autoTarget || 2).toFixed(2);
    }
  }

  if (cancel) {
    cancel.disabled = !slot.auto || slot.busy;
  }

  const canCancelBet = !!slot.roundId && crashPhase === 'countdown';
  const canQueueNextBet = !slot.roundId && crashPhase === 'active';
  start.disabled = slot.busy || (!canCancelBet && crashPhase !== 'countdown' && !canQueueNextBet && !slot.pendingBet);
  if (crashPhase === 'countdown' && (canCancelBet || slot.busy)) {
    start.innerHTML = 'Cancel';
    start.classList.add('is-bet-cancel');
  } else if (slot.pendingBet) {
    start.innerHTML = 'Cancel<br><b>waiting for next round</b>';
    start.classList.add('is-bet-cancel');
  } else {
    const amount = Math.max(0,Number($('#crashBet'+i)?.value || 0));
    start.innerHTML = 'Bet<br><b>BDT '+amount.toFixed(2)+'</b>';
    start.classList.remove('is-bet-cancel');
  }

  cash.disabled =
    !slot.roundId ||
    slot.busy ||
    slot.status !== 'active' ||
    crashPhase !== 'active';
}

function updateAllSlotButtons() {
  for (let i=0;i<crashSlots.length;i++) {
    updateSlotButtons(i);
  }
}

function updateAviatorCrowd(state) {
  const countEl = $('#aviatorCrowdCount');
  if (!countEl || !state) return;
  const sessionKey = String(state.sessionId || state.startMs || 'aviator-session');
  if (sessionKey !== aviatorCrowdSession) {
    aviatorCrowdSession = sessionKey;
    aviatorCrowdPeak = 1832 + Math.floor(Math.random() * 269);
  }
  let count = 1;
  if (state.status === 'countdown') {
    const remaining = Math.max(0, Math.min(5000, Number(state.countdownMs || 0)));
    const progress = 1 - remaining / 5000;
    count = Math.round(1 + (aviatorCrowdPeak - 1) * Math.pow(progress, 1.65));
  } else if (state.status === 'active') {
    const elapsed = Math.max(0, Date.now() - Number(state.startMs || Date.now()));
    const progress = Math.min(1, elapsed / 20000);
    count = Math.round(aviatorCrowdPeak - (aviatorCrowdPeak - 607) * progress);
  } else {
    count = Number(countEl.textContent) || 607;
  }
  countEl.textContent = count.toLocaleString('en-US');
}

async function pollCrashState() {
  if (crashPollBusy || !crashGameId) return;
  if (!$('#aviatorStage')) return;

  crashPollBusy = true;

  try {
    const requestStartedAt = Date.now();
    const state = await api('/crash/state',{
      gameId:crashGameId
    });
    const responseReceivedAt = Date.now();
    if (Number.isFinite(Number(state.serverNow))) {
      crashServerClockOffset = Number(state.serverNow) - (requestStartedAt + responseReceivedAt) / 2;
    }

    if (!$('#aviatorStage')) return;
    const multiplier = Number(state.multiplier || 1);
    const multi = $('#multi');
    const status = $('#crashStatus');
    const stage = $('#aviatorStage');
    const previousCrashPhase = crashPhase;
    if (state.status === 'crashed') {
      if (previousCrashPhase === 'active') {
        const crashAt = Number(state.startMs) + Math.log(Math.max(1, Number(state.multiplier) || 1)) * 12000;
      }
    }
    crashPhase = state.status;
    if (state.status === 'countdown' || state.status === 'crashed') clearAviatorSimulatedFeed();
    updateAviatorCrowd(state);

    if (state.status === 'countdown') {
      const seconds = Math.max(0,Number(state.countdownMs || 0)/1000);

      stage.classList.remove('running','crashed');
      stage.classList.add('countdown');

      stopCrashVisualAnimation();
      crashVisualValue = 1;
      crashVisualSegment = null;
      crashVisualUpdatedAt = 0;
      crashVisualStartMs = null;
      crashVisualCrashMultiplier = null;
      const resetPlane = $('#planeWrap');
      const resetGraph = $('#flightChart');
      if (resetPlane) {
        resetPlane.classList.remove('plane-hover','plane-approach','plane-crashed');
        resetPlane.style.left = '10%';        resetPlane.style.top = '70%';
      }
      if (resetGraph) resetGraph.classList.remove('graph-crashed');
      if (multi) multi.textContent = '1.00x';
      updateFlightGlow(1);

      updateFlightCurve(1);

      if (status) {
        status.textContent = `STARTING IN ${Math.ceil(seconds)}s`;
      }

      crashSlots.forEach((slot,i) => {
        if (slot.pendingBet && !slot.roundId && !slot.busy) {
          const queuedBet = slot.pendingBet;
          slot.pendingBet = null;
          startCrash(i,queuedBet);
        } else if (slot.autoBet && !slot.roundId && !slot.busy && slot.lastAutoSessionId !== state.sessionId) {
          slot.lastAutoSessionId = state.sessionId;
          startCrash(i);
        }
        if (!slot.roundId && !slot.busy && !slot.pendingBet && slot.status !== 'ready') {
          slot.status = 'ready';
          updateSlotStatus(i,'READY');

          const result = $('#result'+i);
          if (result) result.textContent = 'নতুন রাউন্ডে বেট করতে পারবেন';
        }
      });

    } else if (state.status === 'active') {
      stage.classList.remove('countdown','crashed');
      stage.classList.add('running');

      // Cap local animation at the latest authoritative server multiplier snapshot.
      // The next poll advances this cap; it never exposes the future crash point.
      crashVisualCrashMultiplier = multiplier;
      setCrashVisualTarget(multiplier,state.startMs,state.serverNow);
      const flyingPlane = $('#planeWrap');
      if (flyingPlane) flyingPlane.classList.remove('plane-crashed');

      if (status) status.textContent = 'FLYING';
      if (previousCrashPhase !== 'active') { aviatorSimRoundId = String(state.sessionId || state.startMs || 'current-round'); aviatorSimRoundBets = []; aviatorSimLastRenderedCount = -1; aviatorFeedHasLoaded = false; if (aviatorFeedMode === 'all' || aviatorFeedMode === 'top') loadAviatorFeed(); }

      for (let i=0;i<crashSlots.length;i++) {
        const slot = crashSlots[i];

        if (
          slot.roundId &&
          slot.status === 'active' &&
          slot.auto &&
          !slot.busy &&
          multiplier >= Number(slot.autoTarget || 2)
        ) {
          cashout(i);
        }
      }

    } else {
      stage.classList.remove('running','countdown');
      stage.classList.add('crashed');

      stopCrashVisualAnimation();
      crashVisualStartMs = null;
      crashVisualValue = multiplier;
      if (multi) multi.textContent = multiplier.toFixed(2)+'x';
      updateFlightGlow(multiplier);
      updateFlightCurve(multiplier);
      updateCashoutAmounts(multiplier);

      if (status) status.textContent = 'CRASHED AT '+multiplier.toFixed(2)+'x';

      const wrap = $('#planeWrap');
      if (wrap) {
        wrap.classList.remove('plane-hover','plane-approach');
        wrap.classList.add('plane-crashed');
      }
      const disappearingGraph = $('#flightChart');
      if (disappearingGraph) disappearingGraph.classList.add('graph-crashed');

      const flash = $('#stageFlash');
      if (flash) flash.classList.add('show');

      // The global state already confirms the crash; avoid one extra API call per bet slot.
      for (let i=0;i<crashSlots.length;i++) {
        const slot = crashSlots[i];
        if (!slot.roundId || slot.busy || slot.status !== 'active') continue;

        slot.status = 'crashed';
        slot.roundId = null;
        // Keep Auto Cash Out enabled for the next round until the user turns it off.
        updateSlotStatus(i,'CRASHED');
        const result = $('#result'+i);
        if (result) result.textContent = 'ক্র্যাশ হয়েছে · পেআউট ০';
        updateSlotButtons(i);
      }
    }

    updateCrashHistory(state.previous || []);
    if (state.sessionId && state.sessionId !== aviatorFeedSessionId) { aviatorFeedSessionId = state.sessionId; loadAviatorFeed(); }
    updateAllSlotButtons();

  } catch (e) {
    console.error('Crash state error',e);
    const status = $('#crashStatus');
    if (status) status.textContent = 'RECONNECTING...';
  } finally {
    crashPollBusy = false;
  }
}

/* Smoothly interpolate between authoritative server multiplier snapshots. */
function stopCrashVisualAnimation() {
  if (crashVisualFrame !== null) cancelAnimationFrame(crashVisualFrame);
  crashVisualFrame = null;
  crashVisualSegment = null;
}

function setCrashVisualTarget(target,startMs,serverNow) {
  if (Number.isFinite(Number(startMs))) crashVisualStartMs = Number(startMs);
  if (crashVisualStartMs === null) {
    crashVisualStartMs = Date.now()-Math.log(Math.max(1,Number(target)||1))*12000;
  }

  // Smoothly animate between authoritative server snapshots instead of
  // holding at one rounded value and jumping when the next poll arrives.
  const nextValue = Math.max(1,Number(target)||1);
  const now = Date.now();
  const serverStamp = Number(serverNow);
  const elapsed = crashVisualUpdatedAt && Number.isFinite(serverStamp)
    ? Math.max(250,Math.min(1200,serverStamp-crashVisualUpdatedAt))
    : 300;
  const fromValue = Math.max(1,Number(crashVisualValue)||1);
  crashVisualSegment = {
    from: Math.min(fromValue,nextValue),
    to: nextValue,
    start: now,
    duration: elapsed
  };
  if (Number.isFinite(serverStamp)) crashVisualUpdatedAt = serverStamp;

  if (crashVisualFrame === null) {
    crashVisualFrame = requestAnimationFrame(renderCrashVisual);
  }
}

function updateFlightGlow(multiplier) {
  const stage = $('#aviatorStage');
  if (!stage) return;
  const value = Number(multiplier) || 1;
  let tier = 'base';
  let color = 'rgba(0,0,0,0)';
  let spread = 0.72;
  if (value >= 100) { tier = 'gold'; color = 'rgba(255,190,70,.30)'; spread = 1.65; }
  else if (value >= 50) { tier = 'pink'; color = 'rgba(225,90,190,.27)'; spread = 1.55; }
  else if (value >= 20) { tier = 'mint'; color = 'rgba(65,210,175,.26)'; spread = 1.48; }
  else if (value >= 10) { tier = 'orange'; color = 'rgba(255,155,65,.25)'; spread = 1.38; }
  else if (value >= 5) { tier = 'blue'; color = 'rgba(85,145,255,.24)'; spread = 1.28; }
  else if (value >= 3) { tier = 'red'; color = 'rgba(255,75,95,.23)'; spread = 1.12; }
  else if (value >= 2) { tier = 'violet'; color = 'rgba(170,105,255,.22)'; spread = .94; }

  // Update only when the multiplier enters a new color band; otherwise
  // repeated animation frames would keep restarting the CSS transition.
  if (stage.dataset.flightGlowTier === tier) return;
  stage.dataset.flightGlowTier = tier;
  stage.style.setProperty('--flight-glow-color', color);
  stage.style.setProperty('--flight-glow-spread', String(spread));
}

function renderCrashVisual(now) {
  if (!$('#aviatorStage') || crashVisualStartMs === null) {
    crashVisualFrame = null;
    return;
  }

  // Interpolate each server-confirmed interval in small visible steps.
  // The value never runs ahead of the latest authoritative server snapshot.
  const segment = crashVisualSegment;
  let value = Number(crashVisualValue)||1;
  if (segment) {
    const progress = Math.max(0,Math.min(1,(Date.now()-segment.start)/segment.duration));
    value = segment.from+(segment.to-segment.from)*progress;
    if (progress >= 1) crashVisualSegment = null;
  }
  if (crashVisualCrashMultiplier) value = Math.min(value,crashVisualCrashMultiplier);
  crashVisualValue = value;
  refreshAviatorDemoFeed();
  updateFlightGlow(value);

  const multi = $('#multi');
  if (multi) multi.textContent = value.toFixed(2)+'x';
  updateFlightCurve(value);
  updateCashoutAmounts(value);

  crashVisualFrame = requestAnimationFrame(renderCrashVisual);
}

function updateCashoutAmounts(multiplier) {
  for (let i=0;i<crashSlots.length;i++) {
    const slot = crashSlots[i];
    const button = $('#cashoutBtn'+i);
    const input = $('#crashBet'+i);
    if (!button || !slot.roundId || slot.status !== 'active') continue;
    const bet = Math.max(0,Number(input?.value || slot.betAmount || 0));
    const payout = Math.round(bet*Math.round(multiplier*100)/100*100)/100;
    button.innerHTML = 'Cash Out<br><b>BDT '+payout.toFixed(2)+'</b>';
  }
}

/* ==========================================
   FLIGHT GRAPH AND PLANE MOVEMENT
========================================== */

function updateFlightCurve(multiplier) {
  const path = $('#flightPath');
  const area = $('#flightArea');
  const dot = $('#flightDot');
  const wrap = $('#planeWrap');
  const trail = $('#planeTrail');

  if (!path || !dot || !wrap) return;

  // The plane and the graph endpoint share the exact same coordinates.
  // The plane reaches its reference stopping point gradually, then both hold.
  const elapsed = crashPhase === 'active' && crashVisualStartMs !== null
    ? Math.max(0,Date.now()+crashServerClockOffset-crashVisualStartMs)
    : 0;
  const progress = crashPhase === 'active'
    ? Math.max(0,Math.min(1,elapsed/4500))
    : 0;
  const x = 35 + 530*progress;
  // Gentle vertical bob; graph endpoint receives the identical offset.
  const bob = crashPhase === 'active' ? Math.sin(elapsed/520)*7 : 0;
  const y = 405 - 260*progress + bob;
  const c1x = 35 + (x-35)*0.34;
  const c2x = 35 + (x-35)*0.72;
  const c2y = y + (405-y)*0.16;
  const curve = `M35 405 C${c1x} 405 ${c2x} ${c2y} ${x} ${y}`;

  path.setAttribute('d',curve);
  area.setAttribute('d',curve+` L${x} 440 L35 440 Z`);
  dot.setAttribute('cx',x);
  dot.setAttribute('cy',y);

  // Anchor the graph tip to the aircraft's actual nose/propeller point,
  // not to the center of the plane wrapper. This keeps the red line attached
  // even while the aircraft bobs up and down.
  const stage = wrap.closest('.aviator-stage');
  const planeSvg = wrap.querySelector('svg');
  if (stage && planeSvg) {
    const stageWidth = stage.clientWidth;
    const stageHeight = stage.clientHeight;
    const planeRect = planeSvg.getBoundingClientRect();
    const tipX = (x/1000)*stageWidth;
    const tipY = (y/440)*stageHeight;
    // Account for SVG's default xMidYMid meet letterboxing. The aircraft
    // artwork is narrower than its CSS viewport on mobile; using the raw
    // viewport width creates a visible gap at the tail.
    const svgScale = Math.min(planeRect.width/340,planeRect.height/200);
    const artworkWidth = 340*svgScale;
    const artworkHeight = 200*svgScale;
    const artworkLeft = (planeRect.width-artworkWidth)/2;
    const artworkTop = (planeRect.height-artworkHeight)/2;
    // Rearmost tail point in the supplied aircraft artwork: (116,251).
    const rearOffsetX = artworkLeft+(116-110)*svgScale-planeRect.width/2;
    const rearOffsetY = artworkTop+(251-95)*svgScale-planeRect.height/2;
    const wrapperCenterX = tipX - rearOffsetX;
    const wrapperCenterY = tipY - rearOffsetY;
    wrap.style.left = (wrapperCenterX/stageWidth*100)+'%';
    wrap.style.top = (wrapperCenterY/stageHeight*100)+'%';
  }
  wrap.classList.remove('plane-hover','plane-approach');

  path.style.strokeDasharray = 'none';
  path.style.strokeDashoffset = '0';
  if (area) area.style.opacity = progress > 0 ? '.82' : '0';

  if (trail) {
    trail.style.left = (x/10)+'%';
    trail.style.top = (y/4.4)+'%';
    trail.style.opacity = progress > 0 ? '1' : '0';
  }

  const flash = $('#stageFlash');
  if (flash) flash.classList.remove('show');
}

/* ==========================================
   AUTO CASH OUT
========================================== */

function toggleAutoBet(index,enabled) {
  const slot = crashSlots[index];
  if (!slot) return;
  slot.autoBet = !!enabled;
  if (enabled) { slot.lastAutoSessionId = null; toast('Auto Bet চালু হয়েছে'); }
  else toast('Auto Bet বন্ধ করা হয়েছে');
  updateSlotButtons(index);
}

function setAutoTarget(index,value) {
  const slot = crashSlots[index];
  if (!slot) return;
  const target = Number(value);
  if (value !== '' && Number.isFinite(target) && target >= 1.01) slot.autoTarget = target;
}

function toggleAuto(index,enabled) {
  const slot = crashSlots[index];
  const input = $('#autoTarget'+index);

  if (!slot) return;

  if (enabled) {
    const target = Number(input?.value);
    if (!Number.isFinite(target) || target < 1.01) {
      toast('AUTO multiplier কমপক্ষে 1.01x হতে হবে');
      const toggle = $('#autoToggle'+index);
      if (toggle) toggle.checked = false;
      slot.auto = false;
      updateSlotButtons(index);
      return;
    }
    slot.autoTarget = target;
  }

  slot.auto = !!enabled;
  updateSlotButtons(index);
}

async function cancelAuto(index) {
  const slot = crashSlots[index];
  if (!slot || slot.busy) return;

  if (slot.roundId && crashPhase === 'countdown') {
    slot.busy = true;
    updateSlotButtons(index);
    try {
      const r = await api('/crash/cancel',{ roundId:slot.roundId });
      slot.roundId = null;
      slot.status = 'cancelled';
      slot.auto = false;
      const betButton = $('#startCrash'+index);
      if (betButton) {
        betButton.classList.remove('is-bet-cancel');
        const amount = Math.max(0,Number($('#crashBet'+index)?.value || 0));
        betButton.innerHTML = 'Bet<br><b>BDT '+amount.toFixed(2)+'</b>';
      }
      if (r.balance !== undefined) {
        me.balance = r.balance;
        const bal = $('#gameBalance');
        if (bal) bal.textContent = money(me.balance);
      }
      updateSlotStatus(index,'BET CANCELLED');
      const result = $('#result'+index);
      if (result) result.textContent = 'বেট বাতিল হয়েছে';
      toast('বেট বাতিল হয়েছে');
    } catch (e) {
      toast(e.message || 'বেট বাতিল করা যায়নি');
    } finally {
      slot.busy = false;
      updateSlotButtons(index);
    }
    return;
  }

  slot.auto = false;
  const toggle = $('#autoToggle'+index);
  if (toggle) toggle.checked = false;
  updateSlotButtons(index);
  toast('Auto Cash Out বাতিল করা হয়েছে');
}

/* ==========================================
   PLACE BET
========================================== */

async function startCrash(index, queuedBet = null) {
  const slot = crashSlots[index];

  if (!slot || slot.busy) return;

  if (!queuedBet && slot.pendingBet && crashPhase === 'active') {
    slot.pendingBet = null;
    const previousStatus = slot.pendingBetPreviousStatus || 'ready';
    slot.pendingBetPreviousStatus = null;
    slot.status = previousStatus;
    updateSlotButtons(index);
    updateSlotStatus(index,previousStatus === 'cashed_out' ? 'CASHED OUT' : previousStatus.toUpperCase());
    toast('পরের রাউন্ডের বেট বাতিল হয়েছে');
    return;
  }

  if (slot.roundId && crashPhase === 'countdown') {
    await cancelAuto(index);
    return;
  }
  if (slot.roundId) return;

  const betInput = $('#crashBet'+index);
  if (crashPhase === 'active' && !queuedBet) {
    const nextBet = Number(betInput?.value || 0);
    const nextTarget = Number($('#autoTarget'+index)?.value || 2);
    if (!Number.isSafeInteger(nextBet) || nextBet < 1 || nextBet > 1000000) {
      toast('১ থেকে ১০,০০,০০০ এর মধ্যে পূর্ণসংখ্যার বেট দিন');
      return;
    }
    if (!Number.isFinite(nextTarget) || nextTarget < 1.01 || nextTarget > 1000) {
      toast('AUTO multiplier 1.01x থেকে 1000x এর মধ্যে দিন');
      return;
    }
    slot.pendingBetPreviousStatus = slot.status;
    slot.pendingBet = {bet:nextBet,target:nextTarget};
    updateSlotButtons(index);
    updateSlotStatus(index,'NEXT ROUND BET QUEUED');
    const result = $('#result'+index);
    if (result) result.textContent = 'পরের রাউন্ডের জন্য বেট রাখা হয়েছে';
    toast('পরের রাউন্ডের জন্য বেট রাখা হয়েছে');
    return;
  }

  if (crashPhase !== 'countdown') {
    toast('ক্যাশ আউটের পর পরের রাউন্ডের জন্য বেট রাখতে পারবেন');
    updateSlotButtons(index);
    return;
  }

  
  const button = $('#startCrash'+index);
  const result = $('#result'+index);

  try {
    const bet = queuedBet ? Number(queuedBet.bet) : Number(betInput.value);

    if (!Number.isSafeInteger(bet) || bet < 1 || bet > 1000000) {
      throw Error('১ থেকে ১০,০০,০০০ এর মধ্যে পূর্ণসংখ্যার বেট দিন');
    }

    const targetInput = $('#autoTarget'+index);
    const target = queuedBet ? Number(queuedBet.target) : Number(targetInput?.value || 2);

    if (!Number.isFinite(target) || target < 1.01 || target > 1000) {
      throw Error('AUTO multiplier 1.01x থেকে 1000x এর মধ্যে দিন');
    }
    slot.autoTarget = target;
    slot.busy = true;
    updateSlotButtons(index);    const r = await api('/crash/start',{
      gameId:crashGameId,
      betAmount:bet
    });

    slot.roundId = r.roundId;
    slot.betAmount = bet;
    slot.status = 'active';
    me.balance = r.balance;

    const bal = $('#gameBalance');
    if (bal) bal.textContent = money(me.balance);

    updateSlotStatus(index,'BET ACTIVE');

    if (result) {
      result.textContent = 'বেট সফল! প্লেন উড়লে Cash Out করতে পারবেন।';
    }  } catch (e) {
    const errorText = String(e?.message || '');
    const displayMessage = /পর্যাপ্ত ফ্রি কয়েন নেই|insufficient.*(coin|balance)|not enough.*(coin|balance)/i.test(errorText)
      ? 'পর্যাপ্ত ব্যালেন্স নেই'
      : errorText;
    toast(displayMessage);
    if (result) result.textContent = displayMessage;
  } finally {
    slot.busy = false;
    updateSlotButtons(index);
  }
}

/* ==========================================
   CASH OUT
========================================== */

function showAviatorCashoutPopup(multiplier,payoutAmount) {
  const previous = document.getElementById('aviatorCashoutPopup');
  if (previous) previous.remove();
  const popup = document.createElement('div');
  popup.id = 'aviatorCashoutPopup';
  popup.className = 'aviator-cashout-popup';
  popup.innerHTML = '<div class="aviator-cashout-message"><span>You have cashed out</span><strong>'+Number(multiplier||0).toFixed(2)+'x</strong></div><div class="aviator-cashout-win"><span>You got</span><strong>'+Number(payoutAmount||0).toFixed(2)+' BDT</strong></div>';
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'aviator-cashout-close';
  close.setAttribute('aria-label','Close');
  close.textContent = '×';
  close.onclick = () => {
    window.clearTimeout(window.aviatorCashoutPopupTimer);
    popup.classList.add('is-hiding');
    window.setTimeout(() => popup.remove(), 160);
  };
  popup.appendChild(close);
  const historyBar = document.querySelector('.aviator-ticker');
  (historyBar || document.body).appendChild(popup);
  window.clearTimeout(window.aviatorCashoutPopupTimer);
  window.aviatorCashoutPopupTimer = window.setTimeout(() => {
    popup.classList.add('is-hiding');
    window.setTimeout(() => popup.remove(), 160);
  }, 3000);
}

async function cashout(index) {
  const slot = crashSlots[index];

  if (!slot || !slot.roundId || slot.busy) return;

  if (crashPhase !== 'active') {
    toast('প্লেন ওড়া শুরু হলে Cash Out করতে পারবেন');
    return;
  }

  const roundId = slot.roundId;

  slot.busy = true;
  updateSlotButtons(index);

  try {
    const r = await api('/crash/cashout',{
      roundId
    });

    if (r.balance !== undefined) {
      me.balance = r.balance;

      const bal = $('#gameBalance');
      if (bal) bal.textContent = money(me.balance);
    }

    const betAmount = Number(slot.betAmount || $('#crashBet'+index)?.value || 0);
    const payoutAmount = Number(r.payout || 0);
    const profitAmount = payoutAmount - betAmount;
    slot.roundId = null;
    slot.status = r.status;
    // Auto Cash Out is a persistent preference; do not disable it after a cashout.

    updateSlotStatus(
      index,
      r.status === 'cashed_out' ? 'CASHED OUT' : 'CRASHED'
    );

    const result = $('#result'+index);

    if (result) {
      result.textContent = r.status === 'cashed_out' ? 'Cash Out সফল হয়েছে' : 'Cash Out-এর আগেই ক্র্যাশ হয়েছে।';
    }
    if (r.status === 'cashed_out') {
      showAviatorCashoutPopup(Number(r.multiplier),payoutAmount);
    }

  } catch (e) {
    toast(e.message);
  } finally {
    slot.busy = false;
    updateSlotButtons(index);
  }
}

/* ==========================================
   SUPER ACE
========================================== */

function renderSuperAceCards(randomize = false) {
  const faces = [
    {rank:'A',symbol:'♠',kind:'ace'},
    {rank:'K',symbol:'♛',kind:'king'},
    {rank:'Q',symbol:'♛',kind:'queen'},
    {rank:'J',symbol:'♞',kind:'jack'},
    {rank:'',symbol:'♠',kind:'spade'}
  ];
  return Array.from({length:20},(_,i) => {
    const item = randomize
      ? {rank:['A','K','Q','J','10'][Math.floor(Math.random()*5)],symbol:['♠','♥','♦','♣'][Math.floor(Math.random()*4)],kind:'random'}
      : faces[i%5];
    return `<div class="sa-card sa-${item.kind}">
      ${item.rank ? `<span class="sa-rank">${item.rank}</span>` : ''}
      <span class="sa-art">${item.symbol}</span>
    </div>`;
  }).join('');
}

function superAce(g) {
  stopCrashMonitor();
  shell(`
    <div class="superace-host">
      <iframe id="superAceFrame" class="superace-frame" title="Super Ace" src="/superace.html?gameId=${encodeURIComponent(g.id)}"></iframe>
    </div>
  `);
}
/* MOBILE BROWSER BACK NAVIGATION */
(function setupTk777BackNavigation() {
  const originalHome = home;
  const originalPage = page;
  const originalOpenGame = openGame;
  const originalShowAuth = showAuth;
  let routes = [{type:'home'}];
  let restoring = false;
  let firstHomeRender = true;
  let nestedNavigation = 0;

  try {
    history.replaceState({tk777App:true,tk777Index:0}, '', location.href);
  } catch (_) {}

  function pushRoute(route) {
    if (restoring || nestedNavigation) return;
    routes.push(route);
    try {
      history.pushState({tk777App:true,tk777Index:routes.length-1}, '', location.href);
    } catch (_) {}
  }

  home = function() {
    window.__tk777ResetScrollOnNextShell = true;
    if (firstHomeRender) firstHomeRender = false;
    else pushRoute({type:'home'});
    nestedNavigation++;
    try { return originalHome.apply(this, arguments); }
    finally { nestedNavigation--; }
  };

  page = function(name) {
    window.__tk777ResetScrollOnNextShell = true;
    pushRoute({type:'page',name});
    nestedNavigation++;
    try { return originalPage.apply(this, arguments); }
    finally { nestedNavigation--; }
  };

  openGame = function(id) {
    window.__tk777ResetScrollOnNextShell = true;
    const game = games.find(x => x.id === id);
    if (!game) return;
    pushRoute(me ? {type:'game',id} : {type:'auth'});
    nestedNavigation++;
    try { return originalOpenGame.apply(this, arguments); }
    finally { nestedNavigation--; }
  };

  showAuth = function() {
    window.__tk777ResetScrollOnNextShell = true;
    pushRoute({type:'auth'});
    nestedNavigation++;
    try { return originalShowAuth.apply(this, arguments); }
    finally { nestedNavigation--; }
  };

  window.addEventListener('popstate', async function(event) {
    if (!routes.length) routes = [{type:'home'}];
    const leavingRoute = routes.length > 1 ? routes.pop() : null;
    const route = routes[routes.length-1] || {type:'home'};
    restoring = true;
    window.__tk777ResetScrollOnNextShell = true;
    try {
      if (route.type === 'page') originalPage(route.name);
      else if (route.type === 'game') originalOpenGame(route.id);
      else if (route.type === 'auth') originalShowAuth();
      else originalHome();
    } finally {
      restoring = false;
    }
    if (!event.state || !event.state.tk777App) {
      try { history.pushState({tk777App:true,tk777Index:routes.length-1}, '', location.href); } catch (_) {}
    }
  });
})();
 
/* START APPLICATION */
init();