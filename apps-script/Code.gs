/**
 * সৃজনশীল তরুণ সংঘ — ওয়েবসাইটের ব্যাকএন্ড (Google Apps Script)
 *
 * কাজ:
 *  1) action=submit   : আবেদনের তথ্য শিটে (ট্যাব "আবেদন") যোগ করে; ফরম নম্বর, সময় ও টোকেন ফেরত দেয়
 *  2) action=pdf      : ওয়েবসাইটে তৈরি পিডিএফ সদস্য ধরণ অনুযায়ী নির্দিষ্ট ড্রাইভ ফোল্ডারে রাখে
 *  2খ) action=photo   : আবেদনকারীর ছবি একই ড্রাইভ ফোল্ডারে রাখে এবং শিটে ছবি (থাম্বনেইল) ও লিংক বসায়

 *  0) অনুমতি-ব্যবস্থা: আবেদনের আগে নাম+ফোন দিয়ে অনুমতির অনুরোধ → অনুমোদনকারীদের ইমেইলে এক-ট্যাপ "অনুমোদন দিন/বাতিল করুন" লিংক
 *     (action=captcha, access_request, access_status; লিংক খুললে doGet?a=decide ...)। অনুমোদিত না হলে submit গ্রহণ হয় না।
 *  3) action=feedback : মতামত শিটে (ট্যাব "মতামত") যোগ করে
 *
 * ডিপ্লয়: Execute as = Me (srijonshil2011@gmail.com), Who has access = Anyone
 * প্রথমবার/ফোল্ডারে সমস্যা হলে: এডিটরে setup ফাংশন একবার Run করে অনুমতি (Drive ও Sheets) দিন; Execution log-এ ফোল্ডারগুলোর অবস্থা দেখা যাবে।
 * কোড বদলালে অবশ্যই Deploy > Manage deployments > Edit > New version করতে হবে (লিংক একই থাকবে)।
 */

var CONFIG = {
  SHEET_ID: '1uEdRCRK61ZWU7If9S-YSXMErZdBXpxQfnocQQtNR9PU',
  APPLY_TAB: 'সদস্য আবেদন',      // আগে ট্যাবের নাম "আবেদন" ছিল; পুরোনো নাম থাকলে নিজে বদলে যায়
  FEEDBACK_TAB: 'মতামত',
  TZ: 'Asia/Dhaka',
  FOLDERS: {
    general: '1RcVjODbiFiGRNYTU1T8Q8rFUnyOIGAGl',   // সাধারণ সদস্য আবেদন
    expat:   '1I7Tj1BccscidBRAsv69MkWaICQAchIhy',   // প্রবাসী সদস্য আবেদন
    junior:  '1O20AEYseF31P-_p95xutPYJlWo5HKb7I'    // জুনিয়র সদস্য আবেদন
  },
  TYPE_LABEL: { general: 'সাধারণ সদস্য', expat: 'প্রবাসী সদস্য', junior: 'জুনিয়র সদস্য' },
  FEES: { general: 50, expat: 100, junior: 50 },
  REF_DISCOUNT: 0,                                     // সূত্র/সুপারিশে কোনো ছাড় নেই
  REF_LABEL: { none: 'কোন সূত্র/সুপারিশ নেই', junior: 'জুনিয়র সদস্য ছিলাম', general: 'সাধারণ সদস্য ছিলাম', expat: 'প্রবাসী সদস্য ছিলাম', donor: 'দাতা সদস্য ছিলাম', former: 'পূর্বের সদস্য' },
  MAX_PHOTO_BYTES: 8 * 1024 * 1024,
  MAX_PDF_BYTES: 4 * 1024 * 1024,

  // নামের ডাটাবেইজ (সাজেশনের জন্য): ট্যাবের নাম দিন; ফাঁকা রাখলে আবেদন/অনুমতি/মতামত বাদে প্রথম যে ট্যাবে 'নাম' ও 'পিতা' কলাম আছে সেটি নেবে
  DB_TAB: 'জনতালিকা',        // নামের ডাটাবেইজের ট্যাব (নামের ফাঁকা/অদৃশ্য অক্ষরের পার্থক্য উপেক্ষা করে খোঁজে; না পেলে আগের মতো নিজে বেছে নেয়)
  SUGGEST_MAX: 12,
  SUGGEST_MAX_PER_MIN: 90,        // সব ব্যবহারকারী মিলে প্রতি মিনিটে সর্বোচ্চ সাজেশন-অনুরোধ (তালিকা টেনে নেওয়া ঠেকাতে)

  // অনুমতি-ব্যবস্থা
  PERMIT_TAB: 'অনুমতি',
  APPROVERS: ['srijonshil2011@gmail.com', 'chairmanofsts@gmail.com'],
  SITE_URL: 'https://noagaon.github.io/newsrijon',      // ইমেইলের অনুমোদন-লিংক ওয়েবসাইটের পেইজে যায় (গুগল-অ্যাকাউন্ট ঝামেলা এড়াতে)
  WEBAPP_URL: 'https://script.google.com/macros/s/AKfycbzTWo1I6LaAeZos36cV8hz2d1YrePtvtdgpfjtkYEhZgkrgEB33i07LHnPonAgwSLM9ew/exec',
  PERMIT_VALID_HOURS: 24,          // অনুরোধের পর এত ঘণ্টার মধ্যে অনুমোদন ও জমা দিতে হবে
  PERMIT_MAX_PER_PHONE: 15,        // এক ফোনে ২৪ ঘণ্টায় সর্বোচ্চ অনুরোধ (একই ফোন থেকে একাধিক আবেদন চলে)
  PERMIT_MAX_PER_DAY: 40           // দিনে মোট অনুরোধ (ইমেইল কোটা বাঁচাতে)
};

var PERMIT_HEADERS = ['অনুরোধ আইডি', 'অনুরোধের সময়', 'নাম', 'ফোন', 'অবস্থা', 'অনুমোদনকারী', 'সিদ্ধান্তের সময়', 'ফরম নম্বর', 'ইমেইল অবস্থা', 'ডাটাবেইজ সারি', 'পিতার নাম', 'অনুমোদনের আইপি', 'অনুমোদনের ডিভাইস'];
var ST = { PENDING: 'অপেক্ষমাণ', APPROVED: 'অনুমোদিত', REJECTED: 'বাতিল', USED: 'ব্যবহৃত', EXPIRED: 'মেয়াদোত্তীর্ণ' };

// ঠিকানার শাখাগুলো (স্থায়ী ও বর্তমান — দুটোর জন্য একই): সিটি কর্পোরেশনের ওয়ার্ড উপজেলা/সিটির পাশে, ইউনিয়ন/পৌরসভার ওয়ার্ড ইউনিয়নের পাশে
var ADDR_PARTS = ['বিভাগ', 'জেলা', 'উপজেলা/সিটি', 'ওয়ার্ড নম্বর (সিটি কর্পোরেশন)', 'থানা', 'ইউনিয়ন/পৌরসভা', 'ওয়ার্ড নম্বর (ইউনিয়ন/পৌরসভা)', 'পোস্ট অফিস', 'গ্রাম', 'পাড়া'];
function addrHeaders_(pre) { return ADDR_PARTS.map(function (x) { return pre + ': ' + x; }); }
// ঠিকানা-অবজেক্ট (ফরমের addr()) থেকে "স্থায়ী: …"/"বর্তমান: …" কলামের মান বসায়; সিটি কর্পোরেশনে ইউনিয়ন থাকে না, তাই ওয়ার্ড সিটির কলামে যায়
function addrCells_(pre, a, rec) {
  a = a || {};
  var v = { 'বিভাগ': [a.div, 40], 'জেলা': [a.dist, 40], 'উপজেলা/সিটি': [a.upa, 60], 'ওয়ার্ড নম্বর (সিটি কর্পোরেশন)': [a.union ? '' : a.ward, 40], 'থানা': [a.thana, 60],
    'ইউনিয়ন/পৌরসভা': [a.union, 80], 'ওয়ার্ড নম্বর (ইউনিয়ন/পৌরসভা)': [a.union ? a.ward : '', 40], 'পোস্ট অফিস': [a.po, 80], 'গ্রাম': [a.village, 80], 'পাড়া': [a.para, 80] };
  ADDR_PARTS.forEach(function (k) { rec[pre + ': ' + k] = safe_(v[k][0], v[k][1]); });
}

// "সদস্য আবেদন" ট্যাব: শুধু সাধারণ / প্রবাসী / জুনিয়র সদস্যের আবেদন ও সংশ্লিষ্ট তথ্য
var APPLY_HEADERS = [
  'ফরম নম্বর', 'জমার সময়', 'সদস্য ধরণ', 'নিবন্ধন ফি (টাকা)', 'সদস্য নম্বর', 'সদস্যপদ লাভের তারিখ', 'সদস্যের অবস্থা',
  'নাম (বাংলা)', 'নাম (ইংরেজি)', 'পিতার নাম', 'মাতার নাম', 'জন্ম তারিখ', 'লিঙ্গ', 'রক্ত গ্রুপ',
  'শিক্ষাগত যোগ্যতা', 'পেশা', 'ধর্ম', 'এনআইডি', 'জন্মনিবন্ধন সনদ নম্বর', 'ফোন', 'ওয়াটসঅ্যাপ', 'ইমেইল'
].concat(addrHeaders_('স্থায়ী'), ['বর্তমান ঠিকানা'], addrHeaders_('বর্তমান'), [
  'বর্তমান: বিদেশের ঠিকানা', 'বর্তমান বসবাসরত দেশের নাম', 'পিডিএফ লিংক', 'আপলোড ফরম', 'অবস্থা', 'সূত্র/সুপারিশ', 'সূত্র/সুপারিশ প্রমাণক', 'ছবি', 'ছবির লিংক',
  'যাচাই কোড', 'অনুমোদনকারী', 'অনুমোদনের আইপি', 'অনুমোদনের ডিভাইস'
]);
var FEEDBACK_HEADERS = ['সময়', 'নাম', 'যোগাযোগ', 'মতামত'];

// ---------------------------------------------------------------- প্রবেশদ্বার
function doGet(e) {
  renameTabsOnce_();
  var q = (e && e.parameter) || {};
  if (q.a === 'decide') return decidePage_(q);
  return json_({ ok: true, service: 'srijonshil-website', time: new Date().toISOString() });
}

function doPost(e) {
  renameTabsOnce_();
  try {
    var req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    switch (req.action) {
      case 'captcha':        return json_(captcha_());
      case 'suggest':        return json_(suggest_(req));
      case 'pick':           return json_(pick_(req));
      case 'access_request': return json_(requestAccess_(req));
      case 'access_status':  return json_(accessStatus_(req));
      case 'decide':         return json_(decideCore_(req));
      case 'submit':   return json_(submit_(req.data || {}));
      case 'pdf':      return json_(savePdf_(req));
      case 'photo':    return json_(savePhoto_(req));
      case 'feedback': return json_(saveFeedback_(req));
      default:         return json_({ ok: false, error: 'unknown action' });
    }
  } catch (err) {
    console.error(err && err.stack || err);
    return json_({ ok: false, error: 'server error: ' + String(err && err.message || err).substring(0, 200) });
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ---------------------------------------------------------------- হেল্পার
// শিট ও কলাম-কাঠামো ঠিক রাখে: ট্যাব না থাকলে বানায়; হেডার না থাকলে নির্ধারিত ক্রমের জায়গায় (আগের কলামের পাশে) নতুন কলাম বসায়।
// আগের কলাম ও তাদের তথ্য নড়ে না বা মুছে যায় না; আর হেডারের নাম ধরেই সব কাজ হয়, তাই আপনি কলাম সরালেও সমস্যা নেই।
var HEAD_BG = '#0b3d24', TEXT_COLS = ['সদস্য নম্বর'];
function styleHead_(rng) { return rng.setFontWeight('bold').setBackground(HEAD_BG).setFontColor('#ffffff'); }
function sheet_(name, headers) {
  var ss = SpreadsheetApp.openById(CONFIG.SHEET_ID);
  var sh = ss.getSheetByName(name);
  if (!sh && name === CONFIG.APPLY_TAB && ss.getSheetByName('আবেদন')) { sh = ss.getSheetByName('আবেদন'); sh.setName(name); }
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    styleHead_(sh.getRange(1, 1, 1, headers.length).setValues([headers]));
    sh.setFrozenRows(1);
    TEXT_COLS.forEach(function (h) { var i = headers.indexOf(h); if (i >= 0) sh.getRange(2, i + 1, Math.max(1, sh.getMaxRows() - 1), 1).setNumberFormat('@'); });
  } else {
    var have = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
    // নাম বদলানো কলাম: পুরোনো হেডার থাকলে জায়গায়ই নতুন নাম বসে (ডেটা নড়ে না)
    var RENAMES = { 'রেফারেন্স': 'সূত্র/সুপারিশ', 'রেফারেন্স প্রমাণক': 'সূত্র/সুপারিশ প্রমাণক', 'দেশ': 'বর্তমান বসবাসরত দেশের নাম',
      'সদস্যপদের তারিখ': 'সদস্যপদ লাভের তারিখ', 'সদস্যপদের অবস্থা': 'সদস্যের অবস্থা', 'স্থায়ী: ওয়ার্ড': 'স্থায়ী: ওয়ার্ড (পুরোনো)' };
    have.forEach(function (h, i) {
      if (RENAMES[h] && (headers.indexOf(RENAMES[h]) >= 0 || /পুরোনো\)$/.test(RENAMES[h])) && have.indexOf(RENAMES[h]) < 0) {
        sh.getRange(1, i + 1).setValue(RENAMES[h]);
        have[i] = RENAMES[h];
      }
    });
    headers.forEach(function (h, i) {
      if (have.indexOf(h) >= 0) return;
      var prev = -1;
      for (var k = i - 1; k >= 0; k--) { var pi = have.indexOf(headers[k]); if (pi >= 0) { prev = pi; break; } }
      var at = prev >= 0 ? prev + 1 : have.length;
      if (at < have.length) { sh.insertColumnBefore(at + 1); have.splice(at, 0, h); }
      else have.push(h);
      styleHead_(sh.getRange(1, at + 1)).setValue(h);
      if (TEXT_COLS.indexOf(h) >= 0) sh.getRange(2, at + 1, Math.max(1, sh.getMaxRows() - 1), 1).setNumberFormat('@');
    });
    // আগের "সদস্যপদের তারিখ" কলামটি নতুন নামে থেকে গেলে সেটি "সদস্য নম্বর"-এর ঠিক পাশে সরিয়ে আনে
    [['সদস্যপদ লাভের তারিখ', 'সদস্য নম্বর'], ['সদস্যের অবস্থা', 'সদস্যপদ লাভের তারিখ']].forEach(function (pr) {
      var di = have.indexOf(pr[0]), ni = have.indexOf(pr[1]);
      if (di >= 0 && ni >= 0 && di !== ni + 1 && headers.indexOf(pr[0]) >= 0) {
        try { sh.moveColumns(sh.getRange(1, di + 1, 1, 1), ni + 2); have.splice(di, 1); have.splice(di > ni ? ni + 1 : ni, 0, pr[0]); } catch (e) { console.error('move column failed: ' + (e && e.message)); }
      }
    });
  }
  return sh;
}

// হেডারের নাম ধরে সারি যোগ করে (কলামের ক্রম বদলালেও ঠিক থাকে)
function appendByHeader_(sh, obj) {
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  var row = head.map(function (h) { return obj.hasOwnProperty(h) ? obj[h] : ''; });
  sh.appendRow(row);
  return sh.getLastRow();
}

function colOf_(sh, name) {
  return sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String).indexOf(name) + 1;
}

// ফর্মুলা ইনজেকশন ঠেকাতে: = + - @ দিয়ে শুরু হলে আগে ' বসে
function safe_(v, max) {
  v = (v === null || v === undefined) ? '' : String(v);
  v = v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  if (max && v.length > max) v = v.substring(0, max);
  if (/^[=+\-@]/.test(v)) v = "'" + v;
  return v;
}

function bnDigits_(s) {
  var d = '০১২৩৪৫৬৭৮৯';
  return String(s).replace(/\d/g, function (c) { return d.charAt(Number(c)); });
}

function nowInfo_() {
  var now = new Date();
  return {
    sheet: Utilities.formatDate(now, CONFIG.TZ, 'yyyy-MM-dd HH:mm:ss'),
    bn: bnDigits_(Utilities.formatDate(now, CONFIG.TZ, 'dd/MM/yyyy, hh:mm:ss a')).replace('AM', 'পূর্বাহ্ণ').replace('PM', 'অপরাহ্ণ'),
    year: Utilities.formatDate(now, CONFIG.TZ, 'yyyy')
  };
}

// ---------------------------------------------------------------- ০) অনুমতি-ব্যবস্থা
function enDigits_(s) {
  var d = '০১২৩৪৫৬৭৮৯';
  return String(s).replace(/[০-৯]/g, function (c) { return d.indexOf(c); });
}

function esc_(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function parseTs_(str) {                       // "yyyy-MM-dd HH:mm:ss" (ঢাকা) → মিলিসেকেন্ড; শিট তারিখে বদলে ফেললেও চলে
  if (str instanceof Date) return str.getTime();
  var t = new Date(String(str).replace(' ', 'T') + '+06:00').getTime();
  return isNaN(t) ? 0 : t;
}

function secret_() {
  var props = PropertiesService.getScriptProperties();
  var sec = props.getProperty('hmac_secret');
  if (!sec) { sec = Utilities.getUuid() + Utilities.getUuid(); props.setProperty('hmac_secret', sec); }
  return sec;
}

function sign_(rid, verdict, idx) {
  var raw = Utilities.computeHmacSha256Signature(rid + '|' + verdict + '|' + idx, secret_());
  return Utilities.base64EncodeWebSafe(raw).replace(/=+$/, '');
}

// সংখ্যাভিত্তিক ক্যাপচা: প্রশ্ন সার্ভারে তৈরি, উত্তর সার্ভারেই যাচাই, একবার ব্যবহার্য, ১০ মিনিট মেয়াদ
function captcha_() {
  var a = 1 + Math.floor(Math.random() * 9), b = 1 + Math.floor(Math.random() * 9);
  var plus = Math.random() < 0.5;
  if (!plus && b > a) { var t = a; a = b; b = t; }
  var cid = Utilities.getUuid();
  CacheService.getScriptCache().put('cap_' + cid, String(plus ? a + b : a - b), 600);
  return { ok: true, cid: cid, q: bnDigits_(a) + (plus ? ' + ' : ' − ') + bnDigits_(b) };
}

function checkCaptcha_(cid, ans) {
  var cache = CacheService.getScriptCache();
  var want = cache.get('cap_' + String(cid || ''));
  if (!want) return false;
  cache.remove('cap_' + cid);
  return enDigits_(String(ans || '')).replace(/\s/g, '') === want;
}

function findReq_(sh, rid) {
  var data = sh.getDataRange().getValues();
  var head = data[0].map(String);
  var ci = {};
  head.forEach(function (h, i) { ci[h] = i; });
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][ci['অনুরোধ আইডি']]) === rid) {
      var rec = {};
      head.forEach(function (h, j) { rec[h] = data[i][j]; });
      return { row: i + 1, rec: rec };
    }
  }
  return null;
}

// মেয়াদ পেরোলে অপেক্ষমাণ/অনুমোদিত অবস্থাকে মেয়াদোত্তীর্ণ ধরা হয়
function effectiveStatus_(rec) {
  var st = String(rec['অবস্থা']);
  if ((st === ST.PENDING || st === ST.APPROVED) &&
      Date.now() - parseTs_(rec['অনুরোধের সময়']) > CONFIG.PERMIT_VALID_HOURS * 3600 * 1000) return ST.EXPIRED;
  return st;
}

// ---------------------------------------------------------------- নামের ডাটাবেইজ (শুধু নাম বাইরে যায়; পিতা/মাতা/জন্ম তারিখ সার্ভারেই থাকে)
var HONOR_RE = /^(মোঃ|মো\.|মোহাম্মদ|মুহাম্মদ|মোহাঃ|মোছাঃ|মোছাম্মৎ|মোসাঃ|মোসাম্মৎ)\s+/;
var BN_NAME_RE = /^[\u0980-\u09FF\u200c\u200d\s.\-]+$/;
var EN_NAME_RE = /^[A-Za-z\s.\-']+$/;
// ব্লক করা নাম: এই নামে আবেদন/অনুমতি চলবে না (ফাঁকা/বিশেষ অক্ষর বাদ দিয়ে মেলানো হয়)
var BLOCKED_NAMES = ['মোজাহিদ আহমদ', 'মোজাহিদ আহমেদ', 'মুজাহিদ আহমদ', 'মুজাহিদ আহমেদ', 'মোজাহেদ আহমদ', 'মোজাহিদ আহম্মদ', 'মুজাহিদ আহম্মদ'];
function blockKey_(s) {      // ইউনিকোডের রূপভেদ (ো/য়), ফাঁকা ও অদৃশ্য অক্ষর বাদ দিয়ে তুলনার চাবি
  return String(s || '').normalize('NFC').replace('\u09cb', '\u09c7\u09be').replace('\u09df', '\u09af\u09bc').replace(/[\s\u200b-\u200d\u00a0\u2060\ufeff]+/g, '');
}
// ব্লক শুধু ততক্ষণ চলে যতক্ষণ না ৩ নম্বর ফরম (STS-…-০০০৩) অন্য কারো আবেদনে তৈরি হয়; তারপর ব্লক নিজে থেকে খুলে যায়
var BLOCK_UNTIL_FORM = 3;
function blockActive_() {
  var props = PropertiesService.getScriptProperties();
  resetSeqOnce_(props);
  return Number(props.getProperty('seq_all') || 0) < BLOCK_UNTIL_FORM;
}
var BLOCKED_PHONES = ['01753044830'];      // ব্লক করা ফোন নম্বর (+৮৮০ থাকুক বা না থাকুক)
function isBlockedPhone_(p) {
  if (!blockActive_()) return false;
  var n = enDigits_(String(p || '')).replace(/\D/g, '').replace(/^8800?/, '0');
  if (n && n.charAt(0) !== '0') n = '0' + n;
  return !!n && BLOCKED_PHONES.indexOf(n) >= 0;
}
function isBlocked_(name) {
  if (!blockActive_()) return false;
  var n = blockKey_(name);
  return BLOCKED_NAMES.some(function (b) { return blockKey_(b) === n; });
}

function normName_(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }

function dbSheet_() {
  var ss = SpreadsheetApp.openById(CONFIG.SHEET_ID);
  var skip = [CONFIG.APPLY_TAB, 'আবেদন', 'প্রাথমিক দাতা আবেদন ফরম', 'দাতা সদস্য তালিকা', 'দাতা আবেদন', CONFIG.PERMIT_TAB, CONFIG.FEEDBACK_TAB];
  var list = [];
  if (CONFIG.DB_TAB) list = ss.getSheets().filter(function (s) { return blockKey_(s.getName()) === blockKey_(CONFIG.DB_TAB); });
  if (!list.length) list = ss.getSheets().filter(function (s) { return skip.indexOf(s.getName()) < 0; });
  for (var i = 0; i < list.length; i++) {
    var sh = list[i]; if (!sh) continue;
    var cols = dbCols_(sh);
    if (cols) return { sh: sh, cols: cols };
  }
  return null;
}
// প্রথম ৫ সারির মধ্যে শিরোনাম সারি খোঁজে
function dbCols_(sh) {
  var lr = Math.min(5, sh.getLastRow()), lc = sh.getLastColumn();
  if (lr < 1 || lc < 1) return null;
  var top = sh.getRange(1, 1, lr, lc).getValues();
  for (var r = 0; r < top.length; r++) {
    var h = top[r].map(function (x) { return String(x).trim(); });
    var name = -1, father = -1, mother = -1, dob = -1, gender = -1, religion = -1;
    h.forEach(function (t, i) {
      if (t.indexOf('পিতা') >= 0 || t.indexOf('বাবা') >= 0) { if (father < 0) father = i; }
      else if (t.indexOf('মাতা') >= 0 || t.indexOf('মা') === 0 && t.length <= 6) { if (mother < 0) mother = i; }
      else if (t.indexOf('জন্ম') >= 0) { if (dob < 0) dob = i; }
      else if (t.indexOf('লিঙ্গ') >= 0) { if (gender < 0) gender = i; }
      else if (t.indexOf('ধর্ম') >= 0) { if (religion < 0) religion = i; }
      else if (t.indexOf('নাম') >= 0 && name < 0) name = i;
    });
    if (name >= 0 && father >= 0) return { head: r + 1, name: name, father: father, mother: mother, dob: dob, gender: gender, religion: religion };
  }
  return null;
}
// [{r: সারি নম্বর, n: নাম, m: বিট (১=পিতা ২=মাতা ৪=জন্ম তারিখ ৮=লিঙ্গ ১৬=ধর্ম আছে)}]
function dbLoad_() {
  var cache = CacheService.getScriptCache(), hit = cache.get('dbnames_v2');
  if (hit) { try { return JSON.parse(hit); } catch (e) {} }
  var db = dbSheet_(); if (!db) return [];
  var sh = db.sh, c = db.cols, first = c.head + 1, n = sh.getLastRow() - c.head;
  if (n < 1) return [];
  var vals = sh.getRange(first, 1, n, sh.getLastColumn()).getValues(), out = [];
  vals.forEach(function (row, i) {
    var nm = normName_(row[c.name]); if (!nm) return;
    var m = (String(row[c.father]).trim() ? 1 : 0) | (c.mother >= 0 && String(row[c.mother]).trim() ? 2 : 0) | (c.dob >= 0 && String(row[c.dob]).trim() ? 4 : 0) |
         (c.gender >= 0 && String(row[c.gender]).trim() ? 8 : 0) | (c.religion >= 0 && String(row[c.religion]).trim() ? 16 : 0);
    out.push({ r: first + i, n: nm, m: m });
  });
  try { cache.put('dbnames_v2', JSON.stringify(out), 600); } catch (e) {}   // খুব বড় হলে ক্যাশ ছাড়াই চলবে
  return out;
}
function dobIso_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, 'Asia/Dhaka', 'yyyy-MM-dd');
  var s = enDigits_(String(v || '')).trim(), m;
  if ((m = /^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/.exec(s))) return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
  if ((m = /^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})/.exec(s))) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  return '';
}
// গোপন তথ্য (শুধু সার্ভারে ব্যবহার হয়)
function dbRecord_(row) {
  var db = dbSheet_(); if (!db || row <= db.cols.head) return null;
  var c = db.cols, v = db.sh.getRange(row, 1, 1, db.sh.getLastColumn()).getValues()[0];
  return {
    name: normName_(v[c.name]),
    father: normName_(v[c.father]),
    mother: c.mother >= 0 ? normName_(v[c.mother]) : '',
    dob: c.dob >= 0 ? dobIso_(v[c.dob]) : '',
    gender: c.gender >= 0 ? genderNorm_(v[c.gender]) : '',
    religion: c.religion >= 0 ? normName_(v[c.religion]) : ''
  };
}
function genderNorm_(v) {
  var s = normName_(v).toLowerCase();
  if (!s) return '';
  if (/^(পুরুষ|ছেলে|male|m)$/.test(s)) return 'পুরুষ';
  if (/^(মহিলা|নারী|মেয়ে|female|f)$/.test(s)) return 'মহিলা';
  return normName_(v);
}
// ব্যবহারকারী নাম বাছাই করলে শুধু পিতার নামটি ফেরত যায় (অনুমতির ঘরে দেখানোর জন্য); হার সীমাবদ্ধ
function pick_(r) {
  var cache = CacheService.getScriptCache(), key = 'sug_' + Math.floor(Date.now() / 60000);
  var cnt = Number(cache.get(key) || 0) + 1;
  cache.put(key, String(cnt), 120);
  if (cnt > CONFIG.SUGGEST_MAX_PER_MIN) return { ok: false, error: 'busy' };
  var k = Number(r.k) || 0, all = dbLoad_(), ok = false;
  for (var i = 0; i < all.length; i++) if (all[i].r === k) { ok = true; break; }
  if (!ok) return { ok: false, error: 'not found' };
  var rec = dbRecord_(k);
  return rec ? { ok: true, father: rec.father, gender: rec.gender, religion: rec.religion } : { ok: false, error: 'not found' };
}
function suggest_(r) {
  var q = normName_(r.q).substring(0, 30);
  if (!q) return { ok: true, items: [] };
  var cache = CacheService.getScriptCache(), key = 'sug_' + Math.floor(Date.now() / 60000);
  var cnt = Number(cache.get(key) || 0) + 1;
  cache.put(key, String(cnt), 120);
  if (cnt > CONFIG.SUGGEST_MAX_PER_MIN) return { ok: false, error: 'busy' };
  var items = [], rest = [], all = dbLoad_(), qk = blockKey_(q);
  for (var i = 0; i < all.length && items.length < CONFIG.SUGGEST_MAX; i++) {
    var n = all[i].n, nk = blockKey_(n);
    if (nk.indexOf(qk) === 0 || blockKey_(n.replace(HONOR_RE, '')).indexOf(qk) === 0) items.push({ k: all[i].r, n: n, m: all[i].m });      // নামের শুরুর মিল আগে
    else if (rest.length < CONFIG.SUGGEST_MAX && qk.length >= 2 && nk.indexOf(qk) > 0) rest.push({ k: all[i].r, n: n, m: all[i].m });      // নামের মাঝের অংশের মিল পরে
  }
  items = items.concat(rest).slice(0, CONFIG.SUGGEST_MAX);
  return { ok: true, items: items };
}

function requestAccess_(r) {
  if (r.website) return { ok: false, error: 'rejected' };
  if (!checkCaptcha_(r.cid, r.captcha)) return { ok: false, error: 'captcha' };
  var name = String(r.name || '').replace(/\s+/g, ' ').trim();
  var phone = enDigits_(String(r.phone || '')).replace(/[\s-]/g, '');
  var fatherIn = normName_(r.father).substring(0, 100);
  if (name.length < 2 || name.length > 100 || !BN_NAME_RE.test(name)) return { ok: false, error: 'invalid name' };
  if (isBlocked_(name) || isBlockedPhone_(r.phone)) return { ok: false, error: 'blocked' };
  // ডাটাবেইজ থেকে বাছাই করা নাম মিললে সারি মনে রাখা (নাম বদলানো হলে বাদ)
  var dbRow = 0, dbMask = 0, dbRef = Number(r.dbRow) || 0;
  if (dbRef > 0) {
    var all = dbLoad_();
    for (var di = 0; di < all.length; di++) if (all[di].r === dbRef && normName_(all[di].n) === name) { dbRow = dbRef; dbMask = all[di].m; break; }
  }
  var fatherUse = fatherIn, dGender = '', dReligion = '';
  if (dbRow) { var drec = dbRecord_(dbRow); if (drec) { if (drec.father) fatherUse = drec.father; dGender = drec.gender; dReligion = drec.religion; } }
  if (fatherUse.length < 2 || !BN_NAME_RE.test(fatherUse)) return { ok: false, error: 'invalid father' };
  if (!/^\+?\d{7,16}$/.test(phone)) return { ok: false, error: 'invalid phone' };

  var rid = Utilities.getUuid().replace(/-/g, '');
  var tsStr = nowInfo_().sheet, prow = 0;
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sh = sheet_(CONFIG.PERMIT_TAB, PERMIT_HEADERS);
    var data = sh.getDataRange().getValues();
    var head = data[0].map(String), iT = head.indexOf('অনুরোধের সময়'), iP = head.indexOf('ফোন');
    var since = Date.now() - 24 * 3600 * 1000, total = 0, samePhone = 0;
    for (var i = 1; i < data.length; i++) {
      if (parseTs_(data[i][iT]) < since) continue;
      total++;
      if (String(data[i][iP]) === phone) samePhone++;
    }
    if (samePhone >= CONFIG.PERMIT_MAX_PER_PHONE) return { ok: false, error: 'limit_phone' };
    if (total >= CONFIG.PERMIT_MAX_PER_DAY) return { ok: false, error: 'limit_day' };
    prow = appendByHeader_(sh, {
      'অনুরোধ আইডি': rid, 'অনুরোধের সময়': "'" + tsStr, 'নাম': safe_(name, 100), 'ফোন': "'" + phone,
      'অবস্থা': ST.PENDING, 'অনুমোদনকারী': '', 'সিদ্ধান্তের সময়': '', 'ফরম নম্বর': '', 'ডাটাবেইজ সারি': dbRow || '', 'পিতার নাম': safe_(fatherUse, 100)
    });
  } finally {
    lock.releaseLock();
  }
  var mres = mailApprovers_(rid, name, phone, tsStr, fatherUse);
  try {
    var ish = sheet_(CONFIG.PERMIT_TAB, PERMIT_HEADERS);
    ish.getRange(prow, colOf_(ish, 'ইমেইল অবস্থা')).setValue(mres);   // ব্যর্থ হলে কারণসহ
  } catch (e) { console.error('mail status write failed: ' + (e && e.message)); }
  return { ok: true, rid: rid, m: dbMask, father: fatherUse, gender: dGender, religion: dReligion };
}

function mailApprovers_(rid, name, phone, tsStr, father) {
  var results = [];
  CONFIG.APPROVERS.forEach(function (email, idx) {
    try {
      var ok = CONFIG.SITE_URL + '/pages/decide.html?rid=' + rid + '&v=approve&u=' + idx + '&sig=' + sign_(rid, 'approve', idx);
      var no = CONFIG.SITE_URL + '/pages/decide.html?rid=' + rid + '&v=reject&u=' + idx + '&sig=' + sign_(rid, 'reject', idx);
      var btn = 'display:inline-block;color:#fff;padding:14px 26px;border-radius:10px;text-decoration:none;font-weight:bold;font-size:16px;margin:6px 8px 6px 0;';
      var html = '<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;color:#111;max-width:520px">' +
        '<h2 style="color:#0b3d24;margin:0 0 10px">সদস্য আবেদনের অনুমতির অনুরোধ</h2>' +
        '<p style="margin:0 0 4px"><b>নাম:</b> ' + esc_(name) + '</p>' +
        (father ? '<p style="margin:0 0 4px"><b>পিতার নাম:</b> ' + esc_(father) + '</p>' : '') +
        '<p style="margin:0 0 4px"><b>ফোন:</b> ' + esc_(phone) + '</p>' +
        '<p style="margin:0 0 16px"><b>সময়:</b> ' + esc_(tsStr) + '</p>' +
        '<a href="' + ok + '" style="' + btn + 'background:#157347">✔ অনুমোদন দিন</a>' +
        '<a href="' + no + '" style="' + btn + 'background:#c0392b">✖ বাতিল করুন</a>' +
        '<p style="color:#555;font-size:13px;margin-top:16px">যিনি আগে সিদ্ধান্ত নেবেন সেটাই কার্যকর হবে। অনুমতি ' + CONFIG.PERMIT_VALID_HOURS +
        ' ঘণ্টা বৈধ এবং একটি আবেদনের জন্যই। এই লিংক অন্য কাউকে পাঠাবেন না।</p></div>';
      MailApp.sendEmail({
        to: email,
        subject: 'অনুমতির অনুরোধ: ' + name + ' (' + phone + ') — ' + tsStr.substring(11, 16) + ' #' + rid.substring(0, 4),
        htmlBody: html,
        body: 'অনুমতির অনুরোধ — নাম: ' + name + ', ফোন: ' + phone + '\nঅনুমোদন: ' + ok + '\nবাতিল: ' + no,
        name: 'সৃজনশীল তরুণ সংঘ ওয়েবসাইট'
      });
      results.push('পাঠানো হয়েছে: ' + email);
    } catch (err) {
      console.error('mail failed for ' + email + ': ' + (err && err.message));
      results.push('ব্যর্থ ' + email + ' — ' + String(err && err.message || err).substring(0, 120));
    }
  });
  var left = '?';
  try { left = MailApp.getRemainingDailyQuota(); } catch (e) {}
  return results.join(' | ');
}

// ইমেইল ঠিকমতো যায় কি না পরীক্ষা: এডিটরে testMail Run করুন; দুই অনুমোদনকারীর ইনবক্সে (বা স্প্যামে) একটি পরীক্ষামূলক মেইল যাবে
function testMail() {
  console.log('বাকি দৈনিক কোটা: ' + MailApp.getRemainingDailyQuota());
  console.log(mailApprovers_('0'.repeat(32), 'পরীক্ষা', '01700000000', nowInfo_().sheet));
}

function accessStatus_(r) {
  var rid = String(r.rid || '');
  if (!/^[0-9a-f]{32}$/.test(rid)) return { ok: false, error: 'bad id' };
  var sh = sheet_(CONFIG.PERMIT_TAB, PERMIT_HEADERS);
  var f = findReq_(sh, rid);
  if (!f) return { ok: false, error: 'not found' };
  var st = effectiveStatus_(f.rec);
  var code = st === ST.APPROVED ? 'approved' : st === ST.REJECTED ? 'rejected' : st === ST.USED ? 'used' : st === ST.EXPIRED ? 'expired' : 'pending';
  return { ok: true, status: code };
}

// অনুমোদনকারীর ইমেইলের লিংক খুললে
function decidePage_(q) {
  var d = decideCore_(q), msg = d.msg, good = d.good;
  var color = good ? '#157347' : '#8a5a00';
  var html = '<div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:40px auto;padding:24px;border:2px solid ' + color + ';border-radius:14px;text-align:center">' +
    '<h2 style="color:' + color + ';line-height:1.5">' + msg + '</h2><p style="color:#555">সৃজনশীল তরুণ সংঘ</p></div>';
  return HtmlService.createHtmlOutput(html).setTitle('অনুমতি').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

// সিদ্ধান্তের মূল কাজ (ইমেইল-লিংক পেইজ ও সরাসরি লিংক দুটোই এটি ব্যবহার করে)
function decideCore_(q) {
  var rid = String(q.rid || ''), verdict = String(q.v || ''), idx = Number(q.u);
  var msg, good = false;
  try {
    if (!/^[0-9a-f]{32}$/.test(rid) || (verdict !== 'approve' && verdict !== 'reject') || !(idx >= 0 && idx < CONFIG.APPROVERS.length) ||
        String(q.sig || '') !== sign_(rid, verdict, idx)) {
      msg = 'লিংকটি সঠিক নয়।';
    } else {
      var lock = LockService.getScriptLock();
      lock.waitLock(30000);
      try {
        var sh = sheet_(CONFIG.PERMIT_TAB, PERMIT_HEADERS);
        var f = findReq_(sh, rid);
        if (!f) msg = 'অনুরোধটি পাওয়া যায়নি।';
        else {
          var st = effectiveStatus_(f.rec);
          if (st === ST.EXPIRED) msg = 'অনুরোধের মেয়াদ শেষ হয়ে গেছে।';
          else if (st !== ST.PENDING) {
            msg = 'এই অনুরোধে ইতোমধ্যে সিদ্ধান্ত নেওয়া হয়েছে: ' + st + (f.rec['অনুমোদনকারী'] ? ' (' + f.rec['অনুমোদনকারী'] + ')' : '') + '।';
          } else {
            var nowS = nowInfo_().sheet;
            sh.getRange(f.row, colOf_(sh, 'অবস্থা')).setValue(verdict === 'approve' ? ST.APPROVED : ST.REJECTED);
            sh.getRange(f.row, colOf_(sh, 'অনুমোদনকারী')).setValue(CONFIG.APPROVERS[idx]);
            sh.getRange(f.row, colOf_(sh, 'সিদ্ধান্তের সময়')).setValue("'" + nowS);
            var w = who_(q); sh.getRange(f.row, colOf_(sh, 'অনুমোদনের আইপি')).setNumberFormat('@').setValue(w.ip); sh.getRange(f.row, colOf_(sh, 'অনুমোদনের ডিভাইস')).setValue(w.dev);
            good = true;
            msg = (verdict === 'approve' ? '✔ অনুমোদন দেওয়া হয়েছে' : '✖ অনুরোধ বাতিল করা হয়েছে') + ' — ' + esc_(f.rec['নাম']) + ' (' + esc_(f.rec['ফোন']) + ')।';
          }
        }
      } finally {
        lock.releaseLock();
      }
    }
  } catch (err) {
    console.error(err && err.stack || err);
    msg = 'সমস্যা হয়েছে, আবার চেষ্টা করুন।';
  }
  return { ok: true, good: good, msg: msg };
}

// ---------------------------------------------------------------- ১) আবেদন জমা
function submit_(d) {
  if (d.website) return { ok: false, error: 'rejected' };            // হানিপট
  var type = String(d.memberType || '');
  if (!CONFIG.FOLDERS[type]) return { ok: false, error: 'invalid member type' };      // দাতা সদস্য এখানে নয় — আলাদা স্ক্রিপ্টে (apps-script/donor)

  var required = ['nameBn', 'nameEn', 'education', 'profession', 'country'];
  for (var i = 0; i < required.length; i++) {
    if (!String(d[required[i]] || '').trim()) return { ok: false, error: 'missing ' + required[i] };
  }
  if (!BN_NAME_RE.test(String(d.nameBn))) return { ok: false, error: 'nameBn must be bengali' };
  if (isBlocked_(d.nameBn) || isBlockedPhone_(d.phone) || isBlockedPhone_(d.whatsapp)) return { ok: false, error: 'blocked' };
  if (!EN_NAME_RE.test(String(d.nameEn))) return { ok: false, error: 'nameEn must be english' };
  if (d.email && !/^[\x21-\x7E]+$/.test(String(d.email))) return { ok: false, error: 'email must be english' };
  var p = d.perm || {};
  if (!p.div || !p.dist || !p.upa || !p.thana || !p.po || !p.village) return { ok: false, error: 'missing address' };

  // এনআইডি/জন্মনিবন্ধন: সাধারণ = এনআইডি আবশ্যক; জুনিয়র = দুটির একটি আবশ্যক; অন্যরা ঐচ্ছিক
  var nid = String(d.nid || '').trim(), reg = String(d.birthReg || '').trim();
  if (nid && !/^(\d{10}|\d{13}|\d{17})$/.test(nid)) return { ok: false, error: 'invalid nid' };
  if (reg && !/^\d{10,20}$/.test(reg)) return { ok: false, error: 'invalid birth reg' };
  if (type === 'general' && !nid) return { ok: false, error: 'nid required' };
  if (type === 'junior' && !nid && !reg) return { ok: false, error: 'nid or birth reg required' };

  // রেফারেন্স: নিজের সদস্য ধরণের রেফারেন্স চলবে না
  var ref = String(d.reference || 'none');
  if (!CONFIG.REF_LABEL[ref]) return { ok: false, error: 'invalid reference' };
  if (ref === type) return { ok: false, error: 'reference not allowed for this type' };
  if (ref === 'former' && type !== 'general' && type !== 'junior') return { ok: false, error: 'reference not allowed for this type' };
  var proof = safe_(d.referenceProof, 120);
  if (ref !== 'none' && !proof) return { ok: false, error: 'reference proof required' };
  var fee = ref === 'former' ? 10 : Math.round(CONFIG.FEES[type] * (ref === 'none' ? 1 : 1 - CONFIG.REF_DISCOUNT));      // পূর্বের সদস্য: ১০ টাকা (পূর্বে পরিশোধিত)

  var accessId = String(d.accessId || '');
  if (!/^[0-9a-f]{32}$/.test(accessId)) return { ok: false, error: 'permission' };

  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    // অনুমতি: অনুমোদিত, মেয়াদের মধ্যে ও অব্যবহৃত হতে হবে
    var psh = sheet_(CONFIG.PERMIT_TAB, PERMIT_HEADERS);
    var preq = findReq_(psh, accessId);
    if (!preq || effectiveStatus_(preq.rec) !== ST.APPROVED) return { ok: false, error: 'permission' };

    // পিতা/মাতা/জন্ম তারিখ: ডাটাবেইজে থাকলে সেখান থেকে (ব্যবহারকারী দেখে না), না থাকলে ফরমে লেখা মান
    var dbRowN = Number(preq.rec['ডাটাবেইজ সারি']);
    var dbr = dbRowN > 0 ? dbRecord_(dbRowN) : null;
    if (dbr && normName_(dbr.name) !== normName_(d.nameBn)) dbr = null;       // নাম বদলালে ডাটাবেইজের তথ্য নয়
    d.father = (dbr && dbr.father) || String(d.father || '').trim() || String(preq.rec['পিতার নাম'] || '').trim();
    d.mother = (dbr && dbr.mother) || String(d.mother || '').trim();
    d.dob = (dbr && dbr.dob) || String(d.dob || '').trim();
    d.gender = (dbr && dbr.gender) || String(d.gender || '').trim();
    d.religion = (dbr && dbr.religion) || String(d.religion || '').trim();
    if (!d.gender) return { ok: false, error: 'missing gender' };
    if (!d.religion) return { ok: false, error: 'missing religion' };
    if (!d.mother) return { ok: false, error: 'missing mother' };
    if (!d.dob) return { ok: false, error: 'missing dob' };
    if (!d.father) return { ok: false, error: 'missing father' };

    var sh = sheet_(CONFIG.APPLY_TAB, APPLY_HEADERS);

    // একই এনআইডি/জন্মনিবন্ধন নম্বরে দ্বিতীয় আবেদন নয় (বাতিল করা সারি বাদে)
    var last = sh.getLastRow();
    if (last > 1) {
      var stCol = colOf_(sh, 'অবস্থা'), tyCol = colOf_(sh, 'সদস্য ধরণ');
      var stV = stCol ? sh.getRange(2, stCol, last - 1, 1).getValues() : [];
      var tyV = tyCol ? sh.getRange(2, tyCol, last - 1, 1).getValues() : [];
      var myType = CONFIG.TYPE_LABEL[type];
      // একই সদস্য ধরণে একই এনআইডি/জন্মনিবন্ধন দিয়ে দ্বিতীয় আবেদন নয়; ভিন্ন ধরণে চলবে
      var dupCheck = function (colName, val) {
        var c = colOf_(sh, colName);
        if (!c || !val) return false;
        var vals = sh.getRange(2, c, last - 1, 1).getValues();
        for (var i = 0; i < vals.length; i++) {
          if (String(vals[i][0]).replace(/^'/, '').trim() === val &&
              String(tyV[i] ? tyV[i][0] : '') === myType &&
              String(stV[i] ? stV[i][0] : '').indexOf('বাতিল') < 0) return true;
        }
        return false;
      };
      if (dupCheck('এনআইডি', nid) || dupCheck('জন্মনিবন্ধন সনদ নম্বর', reg)) return { ok: false, error: 'duplicate' };
    }
    var t = nowInfo_();

    // ক্রমিক ফরম নম্বর: STS-২০২৬-০০৩৪, সাল বদলালেও ক্রম চলতে থাকে (STS-২০২৭-০০৩৫)
    var props = PropertiesService.getScriptProperties();
    resetSeqOnce_(props);
    var key = 'seq_all';
    var lastSeq = props.getProperty(key);
    if (lastSeq === null) {      // প্রথমবার: আগের বছরভিত্তিক ক্রমের সর্বোচ্চ থেকে চালিয়ে যায়
      var all = props.getProperties(); lastSeq = 0;
      Object.keys(all).forEach(function (k) { if (/^seq_\d{4}$/.test(k)) lastSeq = Math.max(lastSeq, Number(all[k]) || 0); });
    }
    var seq = Number(lastSeq || 0) + 1;
    props.setProperty(key, String(seq));
    var formNo = 'STS-' + t.year + '-' + ('0000' + seq).slice(-4);

    var vcode = 'v' + Utilities.getUuid().replace(/-/g, '').slice(0, 9);      // ফরম ও আইডি কার্ডের কিউআর-এর গোপন যাচাই-কোড (প্রতি আবেদনে আলাদা)
    var ex = !!(d.cur && d.cur.foreign);                       // প্রবাসী: বর্তমান ঠিকানা বিদেশের
    var same = !ex && !!d.addrSame;
    var rec = {
      'ফরম নম্বর': formNo, 'জমার সময়': t.sheet, 'সদস্য ধরণ': CONFIG.TYPE_LABEL[type], 'নিবন্ধন ফি (টাকা)': fee, 'সদস্য নম্বর': '', 'সদস্যপদ লাভের তারিখ': '', 'সদস্যের অবস্থা': '',
      'নাম (বাংলা)': safe_(d.nameBn, 100), 'নাম (ইংরেজি)': safe_(d.nameEn, 100), 'পিতার নাম': safe_(d.father, 100), 'মাতার নাম': safe_(d.mother, 100),
      'জন্ম তারিখ': safe_(d.dob, 12), 'লিঙ্গ': safe_(d.gender, 10), 'রক্ত গ্রুপ': safe_(d.blood, 20),
      'শিক্ষাগত যোগ্যতা': safe_(d.education, 80), 'পেশা': safe_(d.profession, 80), 'ধর্ম': safe_(d.religion, 40),
      'এনআইডি': nid ? "'" + nid : '', 'জন্মনিবন্ধন সনদ নম্বর': reg ? "'" + reg : '',
      'ফোন': d.phone ? "'" + safe_(d.phone, 20) : '', 'ওয়াটসঅ্যাপ': d.whatsapp ? "'" + safe_(d.whatsapp, 20) : '', 'ইমেইল': safe_(d.email, 120),
      'বর্তমান ঠিকানা': same ? 'স্থায়ী ঠিকানার অনুরূপ' : 'বর্তমান ঠিকানা ভিন্ন',
      'বর্তমান: বিদেশের ঠিকানা': ex ? safe_(d.currentText, 500) : '',
      'বর্তমান বসবাসরত দেশের নাম': safe_(d.country, 60), 'পিডিএফ লিংক': '', 'আপলোড ফরম': '', 'অবস্থা': 'পিডিএফ অপেক্ষমাণ', 'যাচাই কোড': vcode,
      'সূত্র/সুপারিশ': CONFIG.REF_LABEL[ref], 'সূত্র/সুপারিশ প্রমাণক': ref === 'none' ? '' : proof,
      'অনুমোদনকারী': preq.rec['অনুমোদনকারী'], 'অনুমোদনের আইপি': preq.rec['অনুমোদনের আইপি'] || '', 'অনুমোদনের ডিভাইস': preq.rec['অনুমোদনের ডিভাইস'] || '',
      'ছবি': '', 'ছবির লিংক': ''
    };
    addrCells_('স্থায়ী', p, rec);
    if (!same && !ex) addrCells_('বর্তমান', d.cur, rec);      // বর্তমান ঠিকানা ভিন্ন হলেই বর্তমান ঠিকানার শাখাগুলো ভরে
    var row = appendByHeader_(sh, rec);
    psh.getRange(preq.row, colOf_(psh, 'অবস্থা')).setValue(ST.USED);
    psh.getRange(preq.row, colOf_(psh, 'ফরম নম্বর')).setValue(formNo);

    // একবার-ব্যবহারযোগ্য টোকেন: শুধু এই আবেদনকারীই পিডিএফ আপলোড করতে পারবে
    var token = Utilities.getUuid();
    CacheService.getScriptCache().put('tok_' + formNo, token + '|' + row + '|' + type, 6 * 60 * 60);

    return { ok: true, formNo: formNo, vcode: vcode, token: token, timestamp: t.sheet, timestampBn: t.bn, prefill: { father: d.father, mother: d.mother, dob: d.dob, gender: d.gender, religion: d.religion } };
  } finally {
    lock.releaseLock();
  }
}


// ফরম নম্বরের ক্রম একবার ১ থেকে শুরু করে (RESET_SEQ_VERSION বদলালে আবার একবার শূন্য হয়)
var SEQ_START = 3;      // সদস্য আবেদন ফরমের প্রথম নম্বর (v4 রিসেটে এখান থেকে শুরু)
var RESET_SEQ_VERSION = 'v4';      // (v3: আবার ১ থেকে; আগের বার শূন্য করা হয়েছিল; ভবিষ্যতে আবার শূন্য করতে চাইলে এই সংখ্যা বদলান)
function resetSeqOnce_(props) {
  if (props.getProperty('seq_reset') === RESET_SEQ_VERSION) return;
  var all = props.getProperties();
  Object.keys(all).forEach(function (k) { if (/^seq_(all|\d{4})$/.test(k)) props.deleteProperty(k); });
  props.setProperty('seq_all', String(SEQ_START - 1));      // পরের আবেদনের নম্বর SEQ_START থেকে
  props.setProperty('seq_reset', RESET_SEQ_VERSION);
}

// অনুমোদনকারীর ব্রাউজার থেকে আসা আইপি ও ডিভাইসের তথ্য (ওয়েবসাইটের নিশ্চিতকরণ পেইজ পাঠায়); যাচাই করে সংক্ষেপে রাখে
function who_(q) {
  var ip = String(q.ip || '').trim(), ua = String(q.ua || '').replace(/[\r\n\u0000-\u001f]/g, ' ').trim(), dev = String(q.dev || '').replace(/[\r\n\u0000-\u001f]/g, ' ').trim();
  if (!/^[0-9a-fA-F:.]{3,45}$/.test(ip)) ip = '';
  var d = (dev ? dev.substring(0, 80) : '') + (ua ? ' | ' + ua.substring(0, 160) : '');
  return { ip: ip, dev: d };
}



// ---------------------------------------------------------------- ২) পিডিএফ ও ছবি সংরক্ষণ
// টোকেন যাচাই: ফরম নম্বর + টোকেন মিললে (সারি, ধরণ) ফেরত দেয়
function auth_(req) {
  var stored = CacheService.getScriptCache().get('tok_' + req.formNo);
  if (!stored) return { error: 'expired' };
  var parts = stored.split('|');
  if (parts[0] !== req.token) return { error: 'bad token' };
  return { row: Number(parts[1]), type: parts[2] };   // ক্লায়েন্টের নয়, জমার সময়ের ধরণই চূড়ান্ত
}

function safeName_(nameEn) {
  return String(nameEn || 'APPLICANT').replace(/[^A-Za-z0-9 ]/g, '').trim().replace(/\s+/g, '_').substring(0, 40) || 'APPLICANT';
}

function setStatus_(sh, row, text) {
  sh.getRange(row, colOf_(sh, 'অবস্থা')).setValue(text);
}

function savePdf_(req) {
  var a = auth_(req);
  if (a.error) return { ok: false, error: a.error };
  var cache = CacheService.getScriptCache();
  if (cache.get('pdf_' + req.formNo)) return { ok: false, error: 'already saved' };

  var bytes = Utilities.base64Decode(String(req.pdf || ''));
  if (bytes.length < 1000 || bytes.length > CONFIG.MAX_PDF_BYTES) return { ok: false, error: 'bad size' };
  if (String.fromCharCode(bytes[0] & 255, bytes[1] & 255, bytes[2] & 255, bytes[3] & 255) !== '%PDF') return { ok: false, error: 'not pdf' };

  var sh = sheet_(CONFIG.APPLY_TAB, APPLY_HEADERS);
  try {
    var file = DriveApp.getFolderById(CONFIG.FOLDERS[a.type])
      .createFile(Utilities.newBlob(bytes, 'application/pdf', req.formNo + '_' + safeName_(req.nameEn) + '.pdf'));
    sh.getRange(a.row, colOf_(sh, 'পিডিএফ লিংক')).setValue(file.getUrl());
    setStatus_(sh, a.row, 'জমা সম্পন্ন');
    cache.put('pdf_' + req.formNo, '1', 6 * 60 * 60);
    return { ok: true, url: file.getUrl() };
  } catch (err) {
    console.error('pdf save failed', err && err.stack || err);
    setStatus_(sh, a.row, 'পিডিএফ সংরক্ষণ ব্যর্থ: ' + String(err && err.message || err).substring(0, 150));
    return { ok: false, error: 'drive: ' + String(err && err.message || err).substring(0, 150) };
  }
}

function savePhoto_(req) {
  var a = auth_(req);
  if (a.error) return { ok: false, error: a.error };
  var cache = CacheService.getScriptCache();
  if (cache.get('photo_' + req.formNo)) return { ok: false, error: 'already saved' };

  var bytes = Utilities.base64Decode(String(req.photo || ''));
  if (bytes.length < 200 || bytes.length > CONFIG.MAX_PHOTO_BYTES) return { ok: false, error: 'bad size' };
  if ((bytes[0] & 255) !== 0xFF || (bytes[1] & 255) !== 0xD8) return { ok: false, error: 'not jpeg' };

  var sh = sheet_(CONFIG.APPLY_TAB, APPLY_HEADERS);
  try {
    var file = DriveApp.getFolderById(CONFIG.FOLDERS[a.type])
      .createFile(Utilities.newBlob(bytes, 'image/jpeg', req.formNo + '_' + safeName_(req.nameEn) + '.jpg'));
    sh.getRange(a.row, colOf_(sh, 'ছবির লিংক')).setValue(file.getUrl());

    // শিটের ঘরে ছোট ছবি (ডেটা-ইউআরআই, তাই ছবি পাবলিক করতে হয় না)
    try {
      var thumb = String(req.thumb || '');
      if (thumb && thumb.length < 200000) {
        var img = SpreadsheetApp.newCellImage().setSourceUrl('data:image/jpeg;base64,' + thumb).setAltTextTitle(req.formNo).build();
        sh.getRange(a.row, colOf_(sh, 'ছবি')).setValue(img);
        sh.setRowHeight(a.row, 100);
        sh.setColumnWidth(colOf_(sh, 'ছবি'), 90);
      }
    } catch (e2) { console.error('cell image failed', e2 && e2.message); }

    cache.put('photo_' + req.formNo, '1', 6 * 60 * 60);
    return { ok: true, url: file.getUrl() };
  } catch (err) {
    console.error('photo save failed', err && err.stack || err);
    return { ok: false, error: 'drive: ' + String(err && err.message || err).substring(0, 150) };
  }
}

// ---------------------------------------------------------------- অনুমতি ও ফোল্ডার পরীক্ষা (এডিটরে একবার Run করুন)
// ট্যাবের নাম বদল ("আবেদন" → "সদস্য আবেদন") নতুন সংস্করণ চালুর পর প্রথম অনুরোধেই একবার হয়ে যায়
function renameTabsOnce_() {
  try {
    var props = PropertiesService.getScriptProperties();
    if (props.getProperty('tabs_renamed') === 'v1') return;
    var ss = SpreadsheetApp.openById(CONFIG.SHEET_ID), old = ss.getSheetByName('আবেদন');
    if (old && !ss.getSheetByName(CONFIG.APPLY_TAB)) old.setName(CONFIG.APPLY_TAB);
    props.setProperty('tabs_renamed', 'v1');
  } catch (e) { console.error('tab rename failed: ' + (e && e.message)); }
}

function setup() {
  SpreadsheetApp.openById(CONFIG.SHEET_ID).getName();
  sheet_(CONFIG.APPLY_TAB, APPLY_HEADERS);
  sheet_(CONFIG.PERMIT_TAB, PERMIT_HEADERS);
  console.log('ইমেইল পাঠানোর বাকি কোটা আজ: ' + MailApp.getRemainingDailyQuota());
  secret_();
  Object.keys(CONFIG.FOLDERS).forEach(function (k) {
    try {
      var f = DriveApp.getFolderById(CONFIG.FOLDERS[k]);
      console.log(k + ': OK — ' + f.getName() + ' (মালিক: ' + (f.getOwner() ? f.getOwner().getEmail() : '?') + ')');
    } catch (e) {
      console.error(k + ': ব্যর্থ — ' + e.message + ' → এই অ্যাকাউন্টে ফোল্ডারটি নেই বা অনুমতি নেই');
    }
  });
}

// ---------------------------------------------------------------- ৩) মতামত
function saveFeedback_(r) {
  if (r.website) return { ok: false, error: 'rejected' };
  var msg = safe_(r.message, 3000);
  if (msg.length < 5) return { ok: false, error: 'empty' };
  var sh = sheet_(CONFIG.FEEDBACK_TAB, FEEDBACK_HEADERS);
  sh.appendRow([nowInfo_().sheet, safe_(r.name, 100), safe_(r.contact, 100), msg]);
  return { ok: true };
}

// আবেদন শিটে "সদস্য নম্বর" কলাম যোগ করতে এডিটরে একবার Run করুন (কলাম আগে থেকে থাকলে কিছু বদলায় না)
function addMemberNumberColumn() {
  var sh = sheet_(CONFIG.APPLY_TAB, APPLY_HEADERS);
  Logger.log('কলাম নম্বর (সদস্য নম্বর): ' + colOf_(sh, 'সদস্য নম্বর') + ' — শিট: ' + sh.getParent().getName() + ' / ' + sh.getName());
}
