/**
 * সৃজনশীল তরুণ সংঘ — দাতা সদস্য ব্যাকএন্ড (Google Apps Script) — আলাদা প্রজেক্ট
 *
 * কাজ (শুধু দাতা সদস্য; সাধারণ/প্রবাসী/জুনিয়র আবেদনের স্ক্রিপ্ট আলাদা: apps-script/Code.gs):
 *  1) action=suggest / pick : নোয়াগাঁও গ্রামের দাতার নাম সাজেশন ও পিতার নাম (নামের ডাটাবেইজ থেকে)
 *  2) action=submit : দাতা আবেদন শিটের "প্রাথমিক দাতা আবেদন ফরম" ট্যাবে যোগ করে; ফরম নম্বর STS/D-00001; অনুমোদনকারীদের মেইল যায়
 *  3) action=pdf / photo : পিডিএফ ও ছবি দাতা ফোল্ডারে রাখে
 *  4) action=decide : মেইলের অনুমোদন/বাতিল (ওয়েবসাইটের নিশ্চিতকরণ পেইজ থেকে); অনুমোদনে সদস্য নম্বর STS/DM/26-0001 ও "দাতা সদস্য তালিকা" ট্যাবে কপি
 *  5) action=donors : ওয়েবসাইটের দাতা তালিকা
 *
 * ডিপ্লয়: নতুন Apps Script প্রজেক্টে এই ফাইল ও appsscript.json বসান → Execute as = Me (srijonshil2011@gmail.com), Who has access = Anyone
 * প্রথমবার: setup ফাংশন একবার Run করে অনুমতি (Drive, Sheets, Mail) দিন।
 * কোড বদলালে অবশ্যই Deploy > Manage deployments > Edit > New version করতে হবে (লিংক একই থাকবে)।
 * ওয়েবসাইটের config.js-এর DONOR_URL-এ এই প্রজেক্টের ওয়েব অ্যাপ লিংক বসাতে হবে।
 */

var CONFIG = {
  SHEET_ID: '1uEdRCRK61ZWU7If9S-YSXMErZdBXpxQfnocQQtNR9PU',
  DONOR_TAB: 'প্রাথমিক দাতা আবেদন ফরম',      // দাতা নিবন্ধন ফরমের সব আবেদন (সব তথ্যসহ)
  DONOR_MEMBERS_TAB: 'দাতা সদস্য তালিকা',    // অনুমোদিত আবেদনগুলো (সব তথ্য ও অনুমোদনকারীসহ)
  TZ: 'Asia/Dhaka',
  FOLDER_ID: '14a9y9wRFKKEAy8XgXDJtDUlAqh-fX0r2',   // দাতা সদস্য আবেদন (পিডিএফ ও ছবি)
  FEE: 1000,
  MAX_PHOTO_BYTES: 8 * 1024 * 1024,
  MAX_PDF_BYTES: 4 * 1024 * 1024,

  // নামের ডাটাবেইজ (সাজেশনের জন্য): ফাঁকা রাখলে আবেদন/অনুমতি/মতামত/দাতা বাদে প্রথম উপযুক্ত ট্যাব
  DB_TAB: 'জনতালিকা',        // নামের ডাটাবেইজের ট্যাব (নামের ফাঁকা/অদৃশ্য অক্ষরের পার্থক্য উপেক্ষা করে খোঁজে; না পেলে আগের মতো নিজে বেছে নেয়)
  SUGGEST_MAX: 12,
  SUGGEST_MAX_PER_MIN: 90,

  APPROVERS: ['srijonshil2011@gmail.com', 'chairmanofsts@gmail.com'],
  SITE_URL: 'https://noagaon.github.io/newsrijon',      // ইমেইলের অনুমোদন-লিংক ওয়েবসাইটের পেইজে যায়
  DONOR_VALID_DAYS: 7              // অনুমোদন/বাতিল লিংক এত দিন কার্যকর থাকে
};

var RESET_SEQ_VERSION = 'v1';      // বদলালে ফরম নম্বর (STS/D-…) আবার একবার ১ থেকে শুরু হয়
var ADDR_PARTS = ['বিভাগ', 'জেলা', 'উপজেলা/সিটি', 'ওয়ার্ড নম্বর (সিটি কর্পোরেশন)', 'থানা', 'ইউনিয়ন/পৌরসভা', 'ওয়ার্ড নম্বর (ইউনিয়ন/পৌরসভা)', 'পোস্ট অফিস', 'গ্রাম', 'পাড়া'];
function addrHeaders_(pre) { return ADDR_PARTS.map(function (x) { return pre + ': ' + x; }); }
function addrCells_(pre, a, rec) {
  a = a || {};
  var v = { 'বিভাগ': [a.div, 40], 'জেলা': [a.dist, 40], 'উপজেলা/সিটি': [a.upa, 60], 'ওয়ার্ড নম্বর (সিটি কর্পোরেশন)': [a.union ? '' : a.ward, 40], 'থানা': [a.thana, 60],
    'ইউনিয়ন/পৌরসভা': [a.union, 80], 'ওয়ার্ড নম্বর (ইউনিয়ন/পৌরসভা)': [a.union ? a.ward : '', 40], 'পোস্ট অফিস': [a.po, 80], 'গ্রাম': [a.village, 80], 'পাড়া': [a.para, 80] };
  ADDR_PARTS.forEach(function (k) { rec[pre + ': ' + k] = safe_(v[k][0], v[k][1]); });
}

// "প্রাথমিক দাতা আবেদন ফরম" ও "দাতা সদস্য তালিকা" — দুই ট্যাবেই এই একই শিরোনাম; শুধু দাতা-সংক্রান্ত তথ্য
var DONOR_HEADERS = [
  'ফরম নম্বর', 'জমার সময়', 'সদস্য ধরণ', 'নিবন্ধন ফি (টাকা)', 'সদস্য নম্বর', 'তালিকাভুক্তির তারিখ',
  'নাম (বাংলা)', 'নাম (ইংরেজি)', 'পিতার নাম', 'মাতার নাম', 'জন্ম তারিখ', 'লিঙ্গ', 'রক্ত গ্রুপ',
  'শিক্ষাগত যোগ্যতা', 'পেশা', 'ধর্ম', 'এনআইডি', 'ফোন', 'ওয়াটসঅ্যাপ', 'ইমেইল', 'দাতার ধরণ'
].concat(addrHeaders_('স্থায়ী'), ['বর্তমান ঠিকানা'], addrHeaders_('বর্তমান'), [
  'পিডিএফ লিংক', 'আপলোড ফরম', 'অবস্থা', 'ছবি', 'ছবির লিংক', 'যাচাই কোড',
  'অনুমোদনের অবস্থা', 'অনুমোদনকারী', 'অনুমোদন আইডি', 'অনুমোদনের আইপি', 'অনুমোদনের ডিভাইস'
]);

// ---------------------------------------------------------------- প্রবেশদ্বার
function doGet(e) {
  var q = (e && e.parameter) || {};
  if (q.a === 'decide') {
    var d = decideDonor_(q), color = d.good ? '#157347' : '#8a5a00';
    var html = '<div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:40px auto;padding:24px;border:2px solid ' + color + ';border-radius:14px;text-align:center">' +
      '<h2 style="color:' + color + ';line-height:1.5">' + d.msg + '</h2><p style="color:#555">সৃজনশীল তরুণ সংঘ</p></div>';
    return HtmlService.createHtmlOutput(html).setTitle('দাতা আবেদন').addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }
  return json_({ ok: true, service: 'srijonshil-donor', time: new Date().toISOString() });
}

function doPost(e) {
  try {
    var req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    switch (req.action) {
      case 'suggest': return json_(suggest_(req));
      case 'pick':    return json_(pick_(req));
      case 'submit':  return json_(submit_(req.data || {}));
      case 'pdf':     return json_(savePdf_(req));
      case 'photo':   return json_(savePhoto_(req));
      case 'decide':  return json_(decideDonor_(req));
      case 'donors':  return json_(donorList_());
      default:        return json_({ ok: false, error: 'unknown action' });
    }
  } catch (err) {
    console.error(err && err.stack || err);
    return json_({ ok: false, error: 'server error: ' + String(err && err.message || err).substring(0, 200) });
  }
}

// ---------------------------------------------------------------- হেল্পার
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// শিট ও কলাম-কাঠামো ঠিক রাখে: ট্যাব না থাকলে বানায়; হেডার না থাকলে নির্ধারিত ক্রমের জায়গায় (আগের কলামের পাশে) নতুন কলাম বসায়।
// আগের কলাম ও তাদের তথ্য নড়ে না বা মুছে যায় না; আর হেডারের নাম ধরেই সব কাজ হয়, তাই আপনি কলাম সরালেও সমস্যা নেই।
var HEAD_BG = '#0b3d24', TEXT_COLS = ['সদস্য নম্বর'];
function styleHead_(rng) { return rng.setFontWeight('bold').setBackground(HEAD_BG).setFontColor('#ffffff'); }
function sheet_(name, headers) {
  var ss = SpreadsheetApp.openById(CONFIG.SHEET_ID);
  var sh = ss.getSheetByName(name);
  if (!sh && name === CONFIG.DONOR_TAB && ss.getSheetByName('দাতা আবেদন')) { sh = ss.getSheetByName('দাতা আবেদন'); sh.setName(name); }      // আগের নাম থাকলে নাম বদলে নেয়
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    styleHead_(sh.getRange(1, 1, 1, headers.length).setValues([headers]));
    sh.setFrozenRows(1);
    TEXT_COLS.forEach(function (h) { var i = headers.indexOf(h); if (i >= 0) sh.getRange(2, i + 1, Math.max(1, sh.getMaxRows() - 1), 1).setNumberFormat('@'); });
  } else {
    var have = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
    // নাম বদলানো কলাম: পুরোনো হেডার থাকলে জায়গায়ই নতুন নাম বসে (ডেটা নড়ে না)
    var RENAMES = { 'স্থায়ী: ওয়ার্ড': 'স্থায়ী: ওয়ার্ড (পুরোনো)' };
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

// ---------------------------------------------------------------- নামের ডাটাবেইজ (শুধু নাম বাইরে যায়; পিতা/মাতা/জন্ম তারিখ সার্ভারেই থাকে)
var HONOR_RE = /^(মোঃ|মো\.|মোহাম্মদ|মুহাম্মদ|মোহাঃ|মোছাঃ|মোছাম্মৎ|মোসাঃ|মোসাম্মৎ)\s+/;
var BN_NAME_RE = /^[\u0980-\u09FF\u200c\u200d\s.\-]+$/;
var EN_NAME_RE = /^[A-Za-z\s.\-']+$/;
// ব্লক করা নাম: এই নামে আবেদন/অনুমতি চলবে না (ফাঁকা/বিশেষ অক্ষর বাদ দিয়ে মেলানো হয়)
var BLOCKED_NAMES = ['মোজাহিদ আহমদ', 'মোজাহিদ আহমেদ', 'মুজাহিদ আহমদ', 'মুজাহিদ আহমেদ', 'মোজাহেদ আহমদ', 'মোজাহিদ আহম্মদ', 'মুজাহিদ আহম্মদ'];
function blockKey_(s) {      // ইউনিকোডের রূপভেদ (ো/য়), ফাঁকা ও অদৃশ্য অক্ষর বাদ দিয়ে তুলনার চাবি
  return String(s || '').normalize('NFC').replace('\u09cb', '\u09c7\u09be').replace('\u09df', '\u09af\u09bc').replace(/[\s\u200b-\u200d\u00a0\u2060\ufeff]+/g, '');
}
var BLOCKED_PHONES = ['01753044830'];      // ব্লক করা ফোন নম্বর (+৮৮০ থাকুক বা না থাকুক)
function isBlockedPhone_(p) {
  var n = enDigits_(String(p || '')).replace(/\D/g, '').replace(/^8800?/, '0');
  if (n && n.charAt(0) !== '0') n = '0' + n;
  return !!n && BLOCKED_PHONES.indexOf(n) >= 0;
}
function isBlocked_(name) {
  var n = blockKey_(name);
  return BLOCKED_NAMES.some(function (b) { return blockKey_(b) === n; });
}

function normName_(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }

function dbSheet_() {
  var ss = SpreadsheetApp.openById(CONFIG.SHEET_ID);
  var skip = [CONFIG.DONOR_TAB, CONFIG.DONOR_MEMBERS_TAB, 'দাতা আবেদন', 'সদস্য আবেদন', 'আবেদন', 'অনুমতি', 'মতামত'];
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


// ---------------------------------------------------------------- ১) দাতা আবেদন জমা
// অনুমতি লাগে না; বাধ্যতামূলক: নাম (বাংলা), পিতা, পেশা, ফোন, বর্তমান ঠিকানা। স্প্যাম ঠেকাতে ফোনভিত্তিক ও দৈনিক সীমা আছে।
function submit_(d) {
  if (d.website) return { ok: false, error: 'rejected' };            // হানিপট
  if (String(d.memberType || '') !== 'donor') return { ok: false, error: 'invalid member type' };
  var required = ['nameBn', 'father', 'profession', 'phone'];
  for (var i = 0; i < required.length; i++) {
    if (!String(d[required[i]] || '').trim()) return { ok: false, error: 'missing ' + required[i] };
  }
  if (!BN_NAME_RE.test(String(d.nameBn))) return { ok: false, error: 'nameBn must be bengali' };
  if (isBlocked_(d.nameBn) || isBlockedPhone_(d.phone) || isBlockedPhone_(d.whatsapp)) return { ok: false, error: 'blocked' };
  if (String(d.nameEn || '').trim() && !EN_NAME_RE.test(String(d.nameEn))) return { ok: false, error: 'nameEn must be english' };
  if (d.email && !/^[\x21-\x7E]+$/.test(String(d.email))) return { ok: false, error: 'email must be english' };
  var cu = d.cur || {};
  if (!cu.div || !cu.dist || !cu.upa || !cu.thana || !cu.po || !cu.village) return { ok: false, error: 'missing address' };
  var dk = String(d.donorKind || '');
  if (dk !== 'noagaon' && dk !== 'other') return { ok: false, error: 'missing donorKind' };
  var nid = String(d.nid || '').trim();
  if (nid && !/^(\d{10}|\d{13}|\d{17})$/.test(nid)) return { ok: false, error: 'invalid nid' };

  var dph = String(d.phone || '').replace(/[^0-9+]/g, ''), dc = CacheService.getScriptCache();
  var kp = 'dn_p_' + dph, ka = 'dn_all', np_ = Number(dc.get(kp) || 0), na_ = Number(dc.get(ka) || 0);
  if (np_ >= 3 || na_ >= 30) return { ok: false, error: 'limit' };
  dc.put(kp, String(np_ + 1), 21600); dc.put(ka, String(na_ + 1), 21600);

  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    // পিতা/মাতা/জন্ম তারিখ: নোয়াগাঁও গ্রামের হলে নামের ডাটাবেইজে থাকলে সেখান থেকে, না হলে ফরমে লেখা মান
    var dbRowN = dk === 'noagaon' ? Number(d.dbRow) || 0 : 0;
    var dbr = dbRowN > 0 ? dbRecord_(dbRowN) : null;
    if (dbr && normName_(dbr.name) !== normName_(d.nameBn)) dbr = null;       // নাম বদলালে ডাটাবেইজের তথ্য নয়
    d.father = (dbr && dbr.father) || String(d.father || '').trim();
    d.mother = (dbr && dbr.mother) || String(d.mother || '').trim();
    d.dob = (dbr && dbr.dob) || String(d.dob || '').trim();
    d.gender = (dbr && dbr.gender) || String(d.gender || '').trim();
    d.religion = (dbr && dbr.religion) || String(d.religion || '').trim();
    if (!d.father) return { ok: false, error: 'missing father' };

    var sh = sheet_(CONFIG.DONOR_TAB, DONOR_HEADERS);
    var t = nowInfo_();

    // ক্রমিক ফরম নম্বর: STS/D-00001 (বছরহীন)
    var props = PropertiesService.getScriptProperties();
    if (props.getProperty('seq_reset') !== RESET_SEQ_VERSION) { props.deleteProperty('seqd_all'); props.setProperty('seq_reset', RESET_SEQ_VERSION); }      // একবার ১ থেকে শুরু
    var seq = Number(props.getProperty('seqd_all') || 0) + 1;
    props.setProperty('seqd_all', String(seq));
    var formNo = 'STS/D-' + ('00000' + seq).slice(-5);

    var vcode = 'v' + Utilities.getUuid().replace(/-/g, '').slice(0, 9);      // কিউআর-এর গোপন যাচাই-কোড (প্রতি আবেদনে আলাদা)
    var did = Utilities.getUuid().replace(/-/g, '');
    var same = !!d.addrSame;           // true = স্থায়ী ঠিকানা বর্তমান ঠিকানার সমান
    var perm = same ? cu : (d.perm || {});
    var rec = {
      'ফরম নম্বর': formNo, 'জমার সময়': t.sheet, 'সদস্য ধরণ': 'দাতা সদস্য', 'নিবন্ধন ফি (টাকা)': CONFIG.FEE, 'সদস্য নম্বর': '', 'তালিকাভুক্তির তারিখ': '',
      'নাম (বাংলা)': safe_(d.nameBn, 100), 'নাম (ইংরেজি)': safe_(d.nameEn, 100), 'পিতার নাম': safe_(d.father, 100), 'মাতার নাম': safe_(d.mother, 100),
      'জন্ম তারিখ': safe_(d.dob, 12), 'লিঙ্গ': safe_(d.gender, 10), 'রক্ত গ্রুপ': safe_(d.blood, 20),
      'শিক্ষাগত যোগ্যতা': safe_(d.education, 80), 'পেশা': safe_(d.profession, 80), 'ধর্ম': safe_(d.religion, 40),
      'এনআইডি': nid ? "'" + nid : '',
      'ফোন': d.phone ? "'" + safe_(d.phone, 20) : '', 'ওয়াটসঅ্যাপ': d.whatsapp ? "'" + safe_(d.whatsapp, 20) : '', 'ইমেইল': safe_(d.email, 120),
      'দাতার ধরণ': dk === 'noagaon' ? 'নোয়াগাঁও গ্রামের' : 'অন্য গ্রাম/মহল্লা/এলাকার',
      'বর্তমান ঠিকানা': same ? 'স্থায়ী ঠিকানার অনুরূপ' : 'বর্তমান ঠিকানা ভিন্ন',
      'পিডিএফ লিংক': '', 'আপলোড ফরম': '', 'অবস্থা': 'পিডিএফ অপেক্ষমাণ', 'ছবি': '', 'ছবির লিংক': '', 'যাচাই কোড': vcode,
      'অনুমোদনের অবস্থা': 'অনুমোদনের অপেক্ষায়', 'অনুমোদন আইডি': did
    };
    addrCells_('স্থায়ী', perm, rec);
    if (!same) addrCells_('বর্তমান', cu, rec);        // বর্তমান ঠিকানা ভিন্ন হলেই বর্তমান ঠিকানার শাখাগুলো ভরে
    var row = appendByHeader_(sh, rec);

    // ফরম জমা হওয়ামাত্র অনুমোদনকারীদের মেইল (মেইল না গেলেও আবেদন জমা থাকে)
    rec['বর্তমান ঠিকানা'] = safe_(d.currentText, 500);      // মেইলে পুরো ঠিকানা
    try { mailDonorApprovers_(did, formNo, rec, CONFIG.FEE, t.sheet); } catch (me) { console.error('donor mail failed', me && me.message); }

    // একবার-ব্যবহারযোগ্য টোকেন: শুধু এই আবেদনকারীই পিডিএফ/ছবি আপলোড করতে পারবে
    var token = Utilities.getUuid();
    CacheService.getScriptCache().put('tok_' + formNo, token + '|' + row + '|donor', 6 * 60 * 60);

    return { ok: true, formNo: formNo, vcode: vcode, token: token, timestamp: t.sheet, timestampBn: t.bn, prefill: { father: d.father, mother: d.mother, dob: d.dob, gender: d.gender, religion: d.religion } };
  } finally {
    lock.releaseLock();
  }
}

// ---------------------------------------------------------------- দাতা আবেদনের অনুমোদন
// ---------------------------------------------------------------- দাতা আবেদনের অনুমোদন
function mailDonorApprovers_(did, formNo, rec, fee, tsStr) {
  var name = rec['নাম (বাংলা)'];
  CONFIG.APPROVERS.forEach(function (email, idx) {
    try {
      var base = CONFIG.SITE_URL + '/pages/decide.html?t=d&rid=' + did + '&u=' + idx + '&v=';
      var ok = base + 'approve&sig=' + sign_(did, 'approve', idx), no = base + 'reject&sig=' + sign_(did, 'reject', idx);
      var btn = 'display:inline-block;color:#fff;padding:14px 26px;border-radius:10px;text-decoration:none;font-weight:bold;font-size:16px;margin:6px 8px 6px 0;';
      var row = function (k, v) { return v ? '<p style="margin:0 0 4px"><b>' + k + ':</b> ' + esc_(v) + '</p>' : ''; };
      var html = '<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;color:#111;max-width:520px">' +
        '<h2 style="color:#8a6d00;margin:0 0 10px">দাতা তালিকায় যুক্ত হওয়ার আবেদন</h2>' +
        row('ফরম নম্বর', formNo) + row('নাম', name) + row('পিতার নাম', rec['পিতার নাম']) + row('ধরণ', rec['দাতার ধরণ']) +
        row('পেশা', rec['পেশা']) + row('ফোন', String(rec['ফোন']).replace(/^'/, '')) + row('বর্তমান ঠিকানা', rec['বর্তমান ঠিকানা']) +
        row('ফি', fee + ' টাকা') + '<p style="margin:0 0 16px"><b>সময়:</b> ' + esc_(tsStr) + '</p>' +
        '<a href="' + ok + '" style="' + btn + 'background:#157347">✔ অনুমোদন করুন</a>' +
        '<a href="' + no + '" style="' + btn + 'background:#c0392b">✖ বাতিল করুন</a>' +
        '<p style="color:#555;font-size:13px;margin-top:16px">যিনি আগে সিদ্ধান্ত নেবেন সেটাই কার্যকর হবে। অনুমোদন করলে স্বয়ংক্রিয়ভাবে দাতা তালিকায় নাম, তালিকাভুক্তির তারিখ ও সদস্য নম্বর বসবে। লিংক ' +
        CONFIG.DONOR_VALID_DAYS + ' দিন কার্যকর থাকবে। এই লিংক অন্য কাউকে পাঠাবেন না।</p></div>';
      MailApp.sendEmail({
        to: email, subject: 'দাতা আবেদন: ' + name + ' — ' + formNo, htmlBody: html,
        body: 'দাতা আবেদন — ' + name + ' (' + formNo + ')\nঅনুমোদন: ' + ok + '\nবাতিল: ' + no, name: 'সৃজনশীল তরুণ সংঘ ওয়েবসাইট'
      });
    } catch (err) { console.error('donor mail failed for ' + email + ': ' + (err && err.message)); }
  });
}

// অনুমোদনকারীর ব্রাউজার থেকে আসা আইপি ও ডিভাইসের তথ্য (ওয়েবসাইটের নিশ্চিতকরণ পেইজ পাঠায়); যাচাই করে সংক্ষেপে রাখে
function who_(q) {
  var ip = String(q.ip || '').trim(), ua = String(q.ua || '').replace(/[\r\n\u0000-\u001f]/g, ' ').trim(), dev = String(q.dev || '').replace(/[\r\n\u0000-\u001f]/g, ' ').trim();
  if (!/^[0-9a-fA-F:.]{3,45}$/.test(ip)) ip = '';
  var d = (dev ? dev.substring(0, 80) : '') + (ua ? ' | ' + ua.substring(0, 160) : '');
  return { ip: ip, dev: d };
}

function decideDonor_(q) {
  var did = String(q.rid || ''), verdict = String(q.v || ''), idx = Number(q.u), msg, good = false;
  try {
    if (!/^[0-9a-f]{32}$/.test(did) || (verdict !== 'approve' && verdict !== 'reject') || !(idx >= 0 && idx < CONFIG.APPROVERS.length) ||
        String(q.sig || '') !== sign_(did, verdict, idx)) {
      msg = 'লিংকটি সঠিক নয়।';
    } else {
      var lock = LockService.getScriptLock();
      lock.waitLock(30000);
      try {
        var sh = sheet_(CONFIG.DONOR_TAB, DONOR_HEADERS);
        var last = sh.getLastRow(), cId = colOf_(sh, 'অনুমোদন আইডি'), row = 0;
        if (last > 1) { var ids = sh.getRange(2, cId, last - 1, 1).getValues(); for (var i = ids.length - 1; i >= 0; i--) if (String(ids[i][0]) === did) { row = i + 2; break; } }
        if (!row) msg = 'আবেদনটি পাওয়া যায়নি।';
        else {
          var cSt = colOf_(sh, 'অনুমোদনের অবস্থা'), st = String(sh.getRange(row, cSt).getValue()), nm = String(sh.getRange(row, colOf_(sh, 'নাম (বাংলা)')).getValue());
          var sub = sh.getRange(row, colOf_(sh, 'জমার সময়')).getValue();      // তারিখ বা লেখা, দুটোই parseTs_ বোঝে
          if (st !== 'অনুমোদনের অপেক্ষায়') {
            var who = String(sh.getRange(row, colOf_(sh, 'অনুমোদনকারী')).getValue());
            msg = 'এই আবেদনে ইতোমধ্যে সিদ্ধান্ত নেওয়া হয়েছে: ' + st + (who ? ' (' + who + ')' : '') + '।';
          } else if (parseTs_(sub) && Date.now() - parseTs_(sub) > CONFIG.DONOR_VALID_DAYS * 86400000) {
            msg = 'এই লিংকের মেয়াদ শেষ হয়ে গেছে (' + CONFIG.DONOR_VALID_DAYS + ' দিন)। শিট থেকে হাতে সিদ্ধান্ত দিন।';
          } else {
            var now = nowInfo_();
            sh.getRange(row, colOf_(sh, 'অনুমোদনকারী')).setValue(CONFIG.APPROVERS[idx]);
            var w = who_(q); sh.getRange(row, colOf_(sh, 'অনুমোদনের আইপি')).setNumberFormat('@').setValue(w.ip); sh.getRange(row, colOf_(sh, 'অনুমোদনের ডিভাইস')).setValue(w.dev);
            if (verdict === 'approve') {
              var props = PropertiesService.getScriptProperties(), yy = now.year.slice(-2), key = 'dm_seq_' + yy;
                            var seq = Number(props.getProperty(key) || 0) + 1;
              props.setProperty(key, String(seq));
              var no = 'STS/DM/' + yy + '-' + ('0000' + seq).slice(-4);       // অনুমোদনের ক্রমে: যার আবেদন আগে অনুমোদন হবে তার নম্বর আগে
              sh.getRange(row, colOf_(sh, 'সদস্য নম্বর')).setNumberFormat('@').setValue(no);
              sh.getRange(row, colOf_(sh, 'তালিকাভুক্তির তারিখ')).setNumberFormat('@').setValue(now.sheet.substring(0, 10));
              sh.getRange(row, cSt).setValue('অনুমোদিত');
              good = true; msg = '✔ অনুমোদন দেওয়া হয়েছে — ' + esc_(nm) + '। সদস্য নম্বর: ' + no;
            } else {
              sh.getRange(row, cSt).setValue('বাতিল');
              good = true; msg = '✖ আবেদন বাতিল করা হয়েছে — ' + esc_(nm) + '।';
            }
            if (verdict === 'approve') {      // অনুমোদিত আবেদন সব তথ্যসহ "দাতা সদস্য তালিকা" ট্যাবে কপি হয় (মূল ট্যাবেও থাকে)
              var msh = sheet_(CONFIG.DONOR_MEMBERS_TAB, DONOR_HEADERS), n = sh.getLastColumn(), dest = msh.getLastRow() + 1;
              if (msh.getLastColumn() < n) msh.insertColumnsAfter(msh.getLastColumn(), n - msh.getLastColumn());
              sh.getRange(row, 1, 1, n).copyTo(msh.getRange(dest, 1, 1, n));
              msh.setRowHeight(dest, 100);
            }
            try { CacheService.getScriptCache().remove('donor_list'); } catch (e2) {}
          }
        }
      } finally { lock.releaseLock(); }
    }
  } catch (err) { console.error(err && err.stack || err); msg = 'সমস্যা হয়েছে, আবার চেষ্টা করুন।'; }
  return { ok: true, good: good, msg: msg };
}


// ওয়েবসাইটের দাতা তালিকা: শুধু অনুমোদিতদের নাম, সদস্য নম্বর ও তালিকাভুক্তির তারিখ (ফোন/ঠিকানা কখনো যায় না)
function donorList_() {
  var cache = CacheService.getScriptCache(), hit = cache.get('donor_list');
  if (hit) return JSON.parse(hit);
  var ss = SpreadsheetApp.openById(CONFIG.SHEET_ID), sh = ss.getSheetByName(CONFIG.DONOR_MEMBERS_TAB), items = [];
  if (sh && sh.getLastRow() > 1) {
    var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
    var vals = sh.getRange(2, 1, sh.getLastRow() - 1, head.length).getDisplayValues();
    var cS = head.indexOf('অনুমোদনের অবস্থা'), cN = head.indexOf('নাম (বাংলা)'), cNo = head.indexOf('সদস্য নম্বর'), cD = head.indexOf('তালিকাভুক্তির তারিখ'), cK = head.indexOf('দাতার ধরণ');
    vals.forEach(function (r) {
      if (r[cNo] && r[cS] === 'অনুমোদিত') items.push({ no: r[cNo], name: normName_(r[cN]), date: r[cD], kind: r[cK] });
    });
    items.sort(function (a, b) { return a.no < b.no ? -1 : a.no > b.no ? 1 : 0; });
  }
  var out = { ok: true, items: items };
  cache.put('donor_list', JSON.stringify(out), 300);
  return out;
}

// ---------------------------------------------------------------- ২) পিডিএফ ও ছবি সংরক্ষণ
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

  var sh = sheet_(CONFIG.DONOR_TAB, DONOR_HEADERS);
  try {
    var file = DriveApp.getFolderById(CONFIG.FOLDER_ID)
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

  var sh = sheet_(CONFIG.DONOR_TAB, DONOR_HEADERS);
  try {
    var file = DriveApp.getFolderById(CONFIG.FOLDER_ID)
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
function setup() {
  SpreadsheetApp.openById(CONFIG.SHEET_ID).getName();
  sheet_(CONFIG.DONOR_TAB, DONOR_HEADERS);
  sheet_(CONFIG.DONOR_MEMBERS_TAB, DONOR_HEADERS);
  console.log('ইমেইল পাঠানোর বাকি কোটা আজ: ' + MailApp.getRemainingDailyQuota());
  secret_();
  try {
    var f = DriveApp.getFolderById(CONFIG.FOLDER_ID);
    console.log('দাতা ফোল্ডার: OK — ' + f.getName() + ' (মালিক: ' + (f.getOwner() ? f.getOwner().getEmail() : '?') + ')');
  } catch (e) {
    console.error('দাতা ফোল্ডার: ব্যর্থ — ' + e.message + ' → এই অ্যাকাউন্টে ফোল্ডারটি নেই বা অনুমতি নেই');
  }
}
