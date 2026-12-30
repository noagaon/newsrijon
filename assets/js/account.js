/* সদস্য অ্যাকাউন্ট — খোলা, লগইন, পাসওয়ার্ড রিকভারি, প্রোফাইল, কার্ড, রসিদ, চাঁদার হিসাব */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  if (!$('acct')) return;
  var CFG = window.SRIJON_CONFIG || {}, TK = 'srijon_acct_token', token = '', me = null, loaded = {};
  var MODE = $('acct').dataset.mode || 'account', P_LOGIN = 'mysrijon-login.html', P_ACC = 'mysrijon-account.html';
  var BN = '০১২৩৪৫৬৭৮৯';
  function bn(s) { return String(s).replace(/\d/g, function (d) { return BN[d]; }); }
  function money(n) { return '৳ ' + bn(Number(n || 0).toLocaleString('en-US')); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function status(cls, m) { var s = $('aStatus'); s.className = 'status' + (cls ? ' ' + cls : ''); s.textContent = m || ''; if (m) s.scrollIntoView({ block: 'nearest' }); }
  function store(v) { try { if (v) localStorage.setItem(TK, v); else { localStorage.removeItem(TK); sessionStorage.removeItem(TK); } } catch (e) { try { if (v) sessionStorage.setItem(TK, v); } catch (e2) {} } }   // লগআউট না করা পর্যন্ত এই ডিভাইসে লগইন থাকে
  function stored() { try { return localStorage.getItem(TK) || sessionStorage.getItem(TK) || ''; } catch (e) { return ''; } }

  var ERR = {
    noupl: 'আপলোডকৃত ফরম পাওয়া যায়নি।', badtype: 'ফাইলের ধরণ সমর্থিত নয় (শুধু পিডিএফ বা ছবি)।',
    filled: 'এই তথ্য আগেই দেওয়া আছে, তাই বদলানো যাবে না।', nothing: 'যোগ করার মতো কিছু লেখা হয়নি।', duplicate: 'এই নম্বর দিয়ে একই ধরণে আরেকটি আবেদন আছে।',
    invalid: 'তথ্য সঠিকভাবে দিন (এনআইডি শুধু সংখ্যা)।',
    nomatch: 'দেওয়া তথ্য আমাদের রেকর্ডের সাথে মেলেনি। সদস্য ধরণ, নম্বর ও এনআইডি ঠিক আছে কি না দেখুন। বারবার ভুল হলে ৩০ মিনিটের জন্য তালা পড়বে।',
    ticket_expired: 'যাচাইয়ের মেয়াদ (১৫ মিনিট) শেষ। আবার তথ্য যাচাই করুন।',
    exists: 'এই সদস্য নম্বরে আগেই অ্যাকাউন্ট খোলা হয়েছে। লগইন করুন, না পারলে "পাসওয়ার্ড ভুলে গেছেন?" ব্যবহার করুন।',
    mail_failed: 'কোড ইমেইলে পাঠানো যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।',
    bad_image: 'ছবিটি নেওয়া যায়নি। JPG/PNG ছবি দিন।', bad_pdf: 'কার্ড সংরক্ষণ করা যায়নি।', too_many: 'অনেক বেশিবার আপলোড হয়েছে, এক ঘণ্টা পরে চেষ্টা করুন।', nocard: 'সংরক্ষিত কার্ড পাওয়া যায়নি।',
    empty: 'কিছু লিখুন।', too_long: 'লেখাটি অনেক বড় (সর্বোচ্চ ১০০০ অক্ষর)।', too_many_posts: 'অনেক বেশি পোস্ট করা হয়েছে, কিছুক্ষণ পরে চেষ্টা করুন।', nopdf: 'আবেদন ফরমের কপি পাওয়া যায়নি।', noreg: 'নিবন্ধন ফরম এখনো আপলোড করা হয়নি।',
    too_many_otp: 'এই নম্বরে ঘণ্টায় অনেকবার OTP চাওয়া হয়েছে। পরে চেষ্টা করুন।',
    otp_wrong: 'কোড ভুল হয়েছে।', otp_expired: 'কোডের মেয়াদ শেষ বা ভুল চেষ্টা বেশি হয়েছে। নতুন কোড নিন।',
    bad_username: 'ইউজারনেম ৩–৩০ অক্ষরের, ইংরেজি ছোট হরফ/সংখ্যা/_/. দিয়ে হতে হবে।',
    bad_password: 'পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে; ইউজারনেমের সমান বা প্রাথমিক পাসওয়ার্ড দেওয়া যাবে না।',
    badcurrent: 'বর্তমান পাসওয়ার্ড ভুল।', nothing: 'বদলানোর মতো কিছু দেননি।', bad_email: 'ইমেইল ঠিকানা সঠিক নয়।',
    user_taken: 'এই ইউজারনেম আগেই নেওয়া হয়েছে, অন্যটি দিন।',
    need_email: 'সঠিক ইমেইল দিন (পাসওয়ার্ড রিকভারির জন্য)।',
    badlogin: 'ইউজারনেম বা পাসওয়ার্ড ভুল।', locked: 'অনেকবার ভুল হয়েছে। ৩০ মিনিট পর আবার চেষ্টা করুন।',
    busy: 'এখন অনেক অনুরোধ চলছে, একটু পরে চেষ্টা করুন।', session: 'সেশনের মেয়াদ শেষ। আবার লগইন করুন।'
  };
  function errMsg(r) { return ERR[r && r.error] || 'কিছু ভুল হয়েছে। আবার চেষ্টা করুন।'; }
  function call(p) {
    if (!CFG.ACCOUNT_URL) return Promise.reject(new Error('nourl'));
    return fetch(CFG.ACCOUNT_URL, { method: 'POST', body: JSON.stringify(p) }).then(function (r) { return r.json(); });
  }
  function busy(btn, on) { btn.disabled = on; }
  function run(btn, p, ok) {
    status('info', 'অপেক্ষা করুন…'); busy(btn, true);
    call(p).then(function (r) { busy(btn, false); if (r && r.ok) { status('', ''); ok(r); } else { if (r && r.error === 'session') logoutLocal(); status('error', errMsg(r)); } })
      .catch(function (e) { busy(btn, false); status('error', e.message === 'nourl' ? 'অ্যাকাউন্ট সেবা এখনো চালু হয়নি।' : 'সংযোগে সমস্যা। ইন্টারনেট দেখে আবার চেষ্টা করুন।'); });
  }

  /* ---------- অতিথি: ট্যাব ---------- */
  var gTabs = $('aGuestTabs').querySelectorAll('a'), panes = { login: $('gLogin'), signup: $('gSignup'), forgot: $('gForgot') };
  function gShow(k) { Object.keys(panes).forEach(function (x) { panes[x].hidden = x !== k; }); Array.prototype.forEach.call(gTabs, function (a) { a.classList.toggle('active', a.dataset.g === k); }); status('', ''); }
  Array.prototype.forEach.call(gTabs, function (a) { a.addEventListener('click', function (e) { e.preventDefault(); gShow(a.dataset.g); }); });
  function fromHash() { gShow(MODE === 'signup' ? 'signup' : (location.hash === '#forgot' ? 'forgot' : 'login')); }
  document.addEventListener('click', function (e) { var a = e.target.closest('a[data-go]'); if (a) { e.preventDefault(); gShow(a.dataset.go); } });
  fromHash(); window.addEventListener('hashchange', function () { if (!$('aGuest').hidden) fromHash(); });

  /* ---------- লগইন ---------- */
  $('gLogin').addEventListener('submit', function () {
    if (!$('lUser').value.trim() || !$('lPass').value) { status('error', 'ইউজারনেম ও পাসওয়ার্ড দিন।'); return; }
    run($('lGo'), { action: 'acct_login', username: $('lUser').value, password: $('lPass').value }, function (r) { $('lPass').value = ''; enter(r); });
  });

  /* ---------- অ্যাকাউন্ট খোলা: ধরণ → নম্বর (সাজেস্ট) → নাম (নিজে বসে) → এনআইডি যাচাই → পাসওয়ার্ড ---------- */
  var ALL = window.SRIJON_MEMBERS || {}, ticket = '', signNo = '';
  var PREFIX = { general: 'STS/GM/', expat: 'STS/OM/', donor: 'STS/DM/', junior: 'STS/JM/' };
  function toEn(v) { return String(v).replace(/[০-৯]/g, function (c) { return BN.indexOf(c); }); }
  function prefix() { return PREFIX[$('sType').value] || ''; }
  function suggestList() {
    var list = ALL[$('sType').value] || [], dl = $('sNoList'), pf = prefix();
    dl.innerHTML = list.map(function (m) { return '<option value="' + esc(m.no) + '">' + esc(m.n) + '</option>'; }).join('');
    $('sNo').disabled = !pf; $('sNo').value = pf; $('sName').value = ''; $('sNid').disabled = true; $('sNid').value = ''; $('sCheck').disabled = true;
    $('sNo').placeholder = pf ? pf + '0000' : 'আগে সদস্য ধরণ বাছাই করুন';
    if (pf) { $('sNo').focus(); }
    if (pf && !list.length) status('info', 'এই ধরণে এখনো কোনো সদস্য তালিকাভুক্ত নেই।'); else status('', '');
  }
  function memberOf(no) { var l = ALL[$('sType').value] || [], k = String(no).trim().toUpperCase(); for (var i = 0; i < l.length; i++) if (l[i].no.toUpperCase() === k) return l[i]; return null; }
  // সদস্য নম্বর: প্রিফিক্স (STS/GM/) ঠিক থাকে; বাংলা/ইংরেজি সংখ্যা লিখলে ইংরেজি হয়ে যায়; ৪ সংখ্যা হলেই নাম বসে
  function onNo(e) {
    var pf = prefix(); if (!pf) return;
    var en = toEn($('sNo').value).toUpperCase(), suf = (en.indexOf(pf) === 0 ? en.slice(pf.length) : en).replace(/\D/g, '').slice(0, 4);
    if (e && e.type === 'change' && suf.length > 0 && suf.length < 4) suf = ('0000' + suf).slice(-4);   // ফাঁকা হলে ০ দিয়ে ভরে (5 → 0005)
    var v = pf + suf; if ($('sNo').value !== v) $('sNo').value = v;
    var m = suf.length === 4 ? memberOf(v) : null;
    $('sName').value = m ? m.n : ''; $('sNid').disabled = !m; if (!m) $('sNid').value = '';
    if (suf.length === 4 && !m) status('error', 'এই নম্বরে কোনো সদস্য পাওয়া যায়নি। নম্বরটি আবার দেখুন।'); else if (m) status('', '');
    checkReady();
  }
  function checkReady() { $('sCheck').disabled = !(memberOf($('sNo').value) && /^\d{10,17}$/.test(toEn($('sNid').value).trim())); }
  $('sType').addEventListener('change', suggestList);
  $('sNo').addEventListener('input', onNo); $('sNo').addEventListener('change', onNo);
  $('sNid').addEventListener('input', function () { var v = toEn($('sNid').value).replace(/\D/g, ''); if ($('sNid').value !== v) $('sNid').value = v; checkReady(); });
  $('gSignup').addEventListener('submit', function (e) { e.preventDefault(); });
  function lockIdentity(on) { ['sType', 'sNo', 'sNid'].forEach(function (i) { $(i).disabled = on; }); $('sCheck').hidden = on; if (!on) onNo(); }
  $('sCheck').addEventListener('click', function () {
    var m = memberOf($('sNo').value); if (!m) { status('error', 'তালিকা থেকে সদস্য নম্বর বাছাই করুন।'); return; }
    signNo = m.no;
    run($('sCheck'), { action: 'acct_signup_check', type: $('sType').value, memberNo: m.no, name: m.n, nid: toEn($('sNid').value) }, function (r) {
      ticket = r.ticket; lockIdentity(true); $('sStep2').hidden = false; $('sEmailWrap').hidden = !r.needEmail; $('sUser').focus();
    });
  });
  $('sBack').addEventListener('click', function (e) { e.preventDefault(); ticket = ''; lockIdentity(false); $('sStep2').hidden = true; ['sPass', 'sPass2'].forEach(function (i) { $(i).value = ''; }); status('', ''); });
  $('sGo2').addEventListener('click', function () {
    if (!ticket) { status('error', 'আগে তথ্য যাচাই করুন।'); return; }
    if (!$('sUser').value.trim() || !$('sPass').value) { status('error', 'ইউজারনেম ও পাসওয়ার্ড দিন।'); return; }
    if ($('sPass').value !== $('sPass2').value) { status('error', 'দুই পাসওয়ার্ড মিলছে না।'); return; }
    run($('sGo2'), { action: 'acct_signup_create', ticket: ticket, username: $('sUser').value, password: $('sPass').value, email: $('sEmail').value }, function (r) {
      var u = $('sUser').value.trim().toLowerCase(); ['sPass', 'sPass2', 'sNid'].forEach(function (i) { $(i).value = ''; }); ticket = '';
      $('sStep1').hidden = true; $('sStep2').hidden = true; $('sDone').hidden = false;
      $('sDoneMsg').textContent = (r.name || '') + ', সংগঠনের সদস্য অ্যাকাউন্টে আপনাকে স্বাগতম! আপনার অ্যাকাউন্ট সফলভাবে খোলা হয়েছে। সদস্য নম্বর: ' + (r.memberNo || signNo) + ', ইউজারনেম: ' + u + '। এখন লগইন করে প্রোফাইল, আইডি কার্ড, ফটোকার্ড, রসিদ ও চাঁদার হিসাব দেখুন।';
      $('sToLogin').onclick = function () { location.href = P_LOGIN; return; $('sDone').hidden = true; $('sStep1').hidden = false; lockIdentity(false); suggestList(); $('sType').value = ''; gShow('login'); $('lUser').value = u; $('lPass').focus(); };
    });
  });

  /* ---------- পাসওয়ার্ড রিকভারি ---------- */
  var fUser = '';
  $('gForgot').addEventListener('submit', function (e) { e.preventDefault(); });
  $('fGo1').addEventListener('click', function () {
    if (!$('fUser').value.trim()) { status('error', 'ইউজারনেম দিন।'); return; }
    fUser = $('fUser').value;
    run($('fGo1'), { action: 'acct_recover_start', username: fUser }, function (r) {
      $('fStep1').hidden = true; $('fStep2').hidden = false;
      $('fInfo').textContent = 'ইউজারনেমটি সঠিক হলে রিকভারি ইমেইলে' + (r.emailMasked ? ' (' + r.emailMasked + ')' : '') + ' একটি কোড পাঠানো হয়েছে (১৫ মিনিট বৈধ; স্প্যাম ফোল্ডারও দেখুন)।';
    });
  });
  $('fGo2').addEventListener('click', function () {
    if (!$('fCode').value.trim() || !$('fPass').value) { status('error', 'কোড ও নতুন পাসওয়ার্ড দিন।'); return; }
    if ($('fPass').value !== $('fPass2').value) { status('error', 'দুই পাসওয়ার্ড মিলছে না।'); return; }
    run($('fGo2'), { action: 'acct_recover_verify', username: fUser, code: $('fCode').value, password: $('fPass').value }, function () {
      ['fCode', 'fPass', 'fPass2'].forEach(function (i) { $(i).value = ''; });
      $('fStep1').hidden = false; $('fStep2').hidden = true; gShow('login'); $('lUser').value = fUser.trim().toLowerCase();
      status('info', 'পাসওয়ার্ড বদলানো হয়েছে। নতুন পাসওয়ার্ডে লগইন করুন।');
    });
  });

  /* ---------- ভেতরের অংশ ---------- */
  var uTabs = $('aTabs').querySelectorAll('a'), secs = document.querySelectorAll('[data-tab]'), ctl = document.querySelector('[data-cardctl]');
  function tab(k) {
    Array.prototype.forEach.call(secs, function (s) { s.hidden = s.dataset.tab !== k; });
    Array.prototype.forEach.call(uTabs, function (a) { a.classList.toggle('active', a.dataset.t === k); });
    ctl.hidden = !(k === 'idcard' || k === 'photocard');
    if (k === 'profile') loadProfile(); if (k === 'receipts' || k === 'fund') loadReceipts(); if (k === 'feed') loadFeed(true);
    if ((k === 'idcard' || k === 'photocard') && window.SrijonCard) window.SrijonCard.render();
  }
  Array.prototype.forEach.call(uTabs, function (a) { a.addEventListener('click', function (e) { e.preventDefault(); tab(a.dataset.t); }); });
  function logoutLocal() { token = ''; me = null; loaded = {}; store(''); if (MODE === 'account') { location.replace(P_LOGIN); return; } $('aUser').hidden = true; }
  $('uOut').addEventListener('click', function () { call({ action: 'acct_logout', token: token }).catch(function () {}); logoutLocal(); status('info', 'লগআউট হয়েছে।'); });
  function enter(r) { token = r.token; store(token); location.href = P_ACC; }   // লগইন সফল → সদস্য অ্যাকাউন্ট পেইজ
  function api(action, extra) { var p = { action: action, token: token }; for (var k in extra) p[k] = extra[k]; return call(p).then(function (r) { if (r && r.error === 'session') { logoutLocal(); status('error', errMsg(r)); throw new Error('session'); } return r; }); }

  /* ---------- ইউজারনেম/পাসওয়ার্ড বদল ---------- */
  function credInit(r) {
    $('credUser').textContent = r.username || ''; $('credWarn').hidden = !r.defaultPw; $('cMailW').hidden = !!r.hasMail;
    if (r.defaultPw) { var t = document.querySelector('#aTabs [data-t="profile"]'); if (t) t.click(); }
  }
  $('cGo').addEventListener('click', function () {
    var u = $('cUser').value.trim().toLowerCase(), pw = $('cPw').value, m = $('cMail').value.trim(), msg = $('cMsg');
    if (!$('cCur').value) { msg.textContent = 'বর্তমান পাসওয়ার্ড দিন।'; return; }
    if (!u && !pw && !m) { msg.textContent = errMsg({ error: 'nothing' }); return; }
    msg.textContent = 'অপেক্ষা করুন…'; this.disabled = true; var btn = this;
    api('acct_change', { current: $('cCur').value, username: u, password: pw, email: m }).then(function (r) {
      btn.disabled = false;
      if (!r.ok) { if (r.error === 'session') logoutLocal(); msg.textContent = errMsg(r); return; }
      if (r.token) { token = r.token; store(token); }
      $('credUser').textContent = r.username; $('credWarn').hidden = true; if (m) $('cMailW').hidden = true;
      $('cCur').value = $('cUser').value = $('cPw').value = ''; msg.textContent = '✔ সংরক্ষিত হয়েছে।';
    }).catch(function () { btn.disabled = false; msg.textContent = 'সংযোগে সমস্যা। আবার চেষ্টা করুন।'; });
  });


  /* ---------- আবেদনের সময় ফাঁকা রাখা তথ্য পরে যোগ করা ---------- */
  function fillBox(list) {
    if (!list || !list.length) return '';
    var rows = list.map(function (m, i) {
      var id = 'fl' + i, inp;
      if (m.t === 'select') inp = '<select id="' + id + '" data-fk="' + esc(m.k) + '"><option value="">— বাছাই করুন —</option>' + m.o.map(function (o) { return '<option>' + esc(o) + '</option>'; }).join('') + '</select>';
      else inp = '<input id="' + id + '" data-fk="' + esc(m.k) + '" type="' + (m.t === 'date' ? 'date' : m.t === 'email' ? 'email' : 'text') + '"' + (m.t === 'nid' || m.t === 'reg' || m.t === 'phone' ? ' inputmode="numeric"' : '') + ' maxlength="100">';
      return '<div class="field"><label for="' + id + '">' + esc(m.k) + '</label>' + inp + '</div>';
    }).join('');
    return '<div class="form-card" id="fillBox"><h3>ফাঁকা তথ্য যোগ করুন</h3><p class="muted">আবেদনের সময় যে তথ্য দেওয়া হয়নি তা এখানে যোগ করা যাবে। যোগ করার পর আর বদলানো যাবে না। যে ঘরগুলো দিতে চান শুধু সেগুলো পূরণ করুন।</p><div class="grid-form">' + rows +
      '</div><div id="fillMsg" class="status" role="status"></div><button class="btn btn-primary" type="button" id="fillGo">সংরক্ষণ করুন</button></div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('#fillGo'); if (!b) return;
    var vals = {}, n = 0, msg = $('fillMsg');
    document.querySelectorAll('#fillBox [data-fk]').forEach(function (el) { if (el.value.trim()) { vals[el.dataset.fk] = el.value.trim(); n++; } });
    if (!n) { msg.className = 'status error'; msg.textContent = errMsg({ error: 'nothing' }); return; }
    b.disabled = true; msg.className = 'status'; msg.textContent = 'সংরক্ষণ হচ্ছে…';
    api('acct_fill', { values: vals }).then(function (r) {
      b.disabled = false;
      if (!r.ok) { msg.className = 'status error'; msg.textContent = (r.field ? '"' + r.field + '": ' : '') + (r.error === 'invalid' ? 'তথ্যটি সঠিক নয়, আবার দেখুন।' : errMsg(r)); return; }
      loaded.profile = 0; loadProfile(); status('info', 'তথ্য যুক্ত হয়েছে।');
    }).catch(function () { b.disabled = false; msg.className = 'status error'; msg.textContent = 'সংযোগে সমস্যা। আবার চেষ্টা করুন।'; });
  });
  /* ---------- হালনাগাদ আবেদন ফরম (পিডিএফ) তৈরি ---------- */
  function enStamp(ts) {      // "2026-10-16 22:14:58" → "16/10/2026, 10:14:58 pm" (প্রথম জমার সময়ই থাকে)
    var m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(ts || ''); if (!m) return ts || '';
    var h = +m[4], ap = h >= 12 ? 'pm' : 'am', h12 = h % 12 || 12;
    return m[3] + '/' + m[2] + '/' + m[1] + ', ' + ('0' + h12).slice(-2) + ':' + m[5] + ':' + m[6] + ' ' + ap;
  }
  function buildUpdatedForm() {
    return api('acct_form_data').then(function (d) {
      if (!d.ok) throw new Error('data');
      return api('acct_photo').catch(function () { return {}; }).then(function (ph) {
        var key = /প্রবাসী/.test(d.type) ? 'expat' : /জুনিয়র/.test(d.type) ? 'junior' : 'general', dob = d.dob.split('-');
        var pre = { general: 'STS/GM/00', expat: 'STS/OM/00', junior: 'STS/JM/00' }[key];
        var m = /\(([^)]+)\)/.exec(d.blood || '');
        var data = {
          formNo: d.formNo, vcode: d.vcode, memberNo: d.memberNo || pre, memberType: key,
          feeText: d.fee ? bn(d.fee) + ' টাকা' + (d.reference === 'former' ? ' (পূর্বে পরিশোধিত)' : '') : '', discount: false,
          reference: d.reference, referenceLabel: d.referenceLabel, referenceProof: d.referenceProof,
          nameBn: d.nameBn, nameEn: d.nameEn, father: d.father, mother: d.mother,
          dobText: dob.length === 3 ? bn(dob[2] + '/' + dob[1] + '/' + dob[0]) : '', gender: d.gender, blood: m ? m[1] : d.blood,
          education: d.education, profession: d.profession, religion: d.religion, nid: d.nid, birthReg: d.birthReg,
          phone: d.phone, whatsapp: d.whatsapp, email: d.email, perm: d.perm, cur: d.cur, currentText: d.currentText,
          country: d.country && d.country !== 'বাংলাদেশ' ? d.country : (d.country || ''), countryType: d.country && d.country !== 'বাংলাদেশ' ? 'প্রবাসী' : 'বাংলাদেশ',
          photoDataUrl: ph && ph.ok ? 'data:' + ph.mime + ';base64,' + ph.data : '', timestampEn: enStamp(d.timestamp)
        };
        return window.SrijonPDF.build(data).then(function (pdf) { return { pdf: pdf, name: 'Application-' + String(d.formNo || 'form').replace(/[^A-Za-z0-9]+/g, '-') + '.pdf' }; });
      });
    });
  }
  function loadProfile() {
    if (loaded.profile) return; loaded.profile = 1;
    api('acct_profile').then(function (r) {
      if (!r.ok) { $('pBody').innerHTML = '<p class="status error">আবেদনের তথ্য পাওয়া যায়নি।</p>'; return; }
      var pdfBox = '<div class="form-pdfs"><div class="form-pdf"><h3>আবেদন ফরম</h3><p>"দেখুন"-এ জমা দেওয়ার সময়ের মূল ফরম দেখা যাবে। "ডাউনলোড"-এ পরে যুক্ত করা তথ্যসহ হালনাগাদ ফরম নামবে (জমার সময় আগের মতোই থাকবে)।</p>' + (r.hasFormPdf ? '<button class="btn btn-primary" type="button" data-fview="apply">আবেদন ফরম দেখুন</button> ' : '') + '<button class="btn btn-outline" type="button" data-fdl="apply">⬇️ আবেদন ফরম (PDF) ডাউনলোড</button>' + '</div>' +
        '<div class="form-pdf"><h3>নিবন্ধন ফরম</h3><p>কর্তৃপক্ষের স্বাক্ষরসহ চূড়ান্ত ফরম।</p>' + (r.hasRegPdf ? '<button class="btn btn-primary" type="button" data-fview="reg">নিবন্ধন ফরম দেখুন</button> <button class="btn btn-outline" type="button" data-fdl="reg">⬇️ ডাউনলোড</button>' : '<span class="muted">কর্তৃপক্ষ এখনো আপলোড করেনি।</span>') + '</div>' +
        (r.hasUploadForm ? '<div class="form-pdf"><h3>আপলোডকৃত ফরম</h3><p>কর্তৃপক্ষের আপলোড করা সই-করা কপি।</p><button class="btn btn-primary" type="button" data-fview="upl">ফরম দেখুন</button> <button class="btn btn-outline" type="button" data-fdl="upl">⬇️ ডাউনলোড</button></div>' : '') + '</div>';
      $('pBody').innerHTML = pdfBox + fillBox(r.missing) + r.groups.map(function (g) {
        if (!g.items.length) return '';
        return '<h3>' + esc(g.title) + '</h3><div class="table-wrap"><table><tbody>' + g.items.map(function (i) { return '<tr><th scope="row">' + esc(i.k) + '</th><td>' + esc(i.v) + '</td></tr>'; }).join('') + '</tbody></table></div>';
      }).join('') + '<p class="muted">এনআইডি/জন্মনিবন্ধন নম্বরের শেষ ৪ সংখ্যা ছাড়া বাকি অংশ নিরাপত্তার জন্য ঢেকে দেখানো হয়। তথ্যে ভুল থাকলে কর্তৃপক্ষকে জানান।</p>';
      credInit(r);
      if (window.SrijonCard) window.SrijonCard.set(r.card);
      loaded.sv = r.saved; showSaved(r.saved);
      if (r.hasSig) api('acct_sig_get').then(function (g) { if (g.ok) showSig('data:' + g.mime + ';base64,' + g.data); }).catch(function () {});
      if (r.hasPhoto) api('acct_photo').then(function (p) { if (p.ok && window.SrijonCard) { var du = 'data:' + p.mime + ';base64,' + p.data; window.SrijonCard.photo(du); $('aPhotoImg').src = du; $('aPhotoImg').hidden = false; } }).catch(function () {});
    }).catch(function () { loaded.profile = 0; });
  }
  /* ---------- সংরক্ষিত কার্ড ও ছবি আপলোড ---------- */
  var SAVE_TXT = { id: 'আইডি কার্ড', photo: 'ফটোকার্ড' };
  function showSaved(sv) {
    sv = sv || {};
    [['id', 'savedId'], ['photo', 'savedPhoto']].forEach(function (x) {
      var el = $(x[1]); if (!el) return;
      el.innerHTML = (sv[x[0]] ? 'সংরক্ষিত ' + SAVE_TXT[x[0]] + ' (' + esc(bn(sv[x[0]])) + ') <button class="btn btn-outline" type="button" data-getcard="' + x[0] + '">⬇️ সংরক্ষিত কপি ডাউনলোড</button> — ' : '') + 'পিডিএফ ডাউনলোড করলে কার্ডটি আপনার অ্যাকাউন্টে নিজে থেকে সংরক্ষিত হয়।';
    });
  }
  function saveDownload(b64, name, mime) {
    var bin = atob(b64), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    var u = URL.createObjectURL(new Blob([a], { type: mime || 'application/pdf' })), l = document.createElement('a'); l.href = u; l.download = name; document.body.appendChild(l); l.click(); setTimeout(function () { l.remove(); URL.revokeObjectURL(u); }, 1500);
  }
  function b64OfBytes(bytes) { var s = '', ch = 0x8000; for (var i = 0; i < bytes.length; i += ch) s += String.fromCharCode.apply(null, bytes.subarray(i, i + ch)); return btoa(s); }
  document.addEventListener('click', function (e) {
    var f = e.target.closest('[data-fview],[data-fdl]'); if (!f) return;
    var kind = f.dataset.fview || f.dataset.fdl, view = !!f.dataset.fview, w = view ? window.open('', '_blank') : null;
    if (!view && kind === 'apply' && window.SrijonPDF) {      // ডাউনলোড = শিটের বর্তমান তথ্যে হালনাগাদ ফরম; ব্যর্থ হলে মূল কপি
      f.disabled = true; var old = f.textContent; f.textContent = 'ফরম তৈরি হচ্ছে…';
      buildUpdatedForm().then(function (x) {
        var a = document.createElement('a'), u = URL.createObjectURL(x.pdf.blob); a.href = u; a.download = x.name; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(u); }, 4000);
        f.disabled = false; f.textContent = old;
      }).catch(function () {
        f.textContent = old;
        api('acct_form_pdf', { kind: kind }).then(function (r) { f.disabled = false; if (r.ok) saveDownload(r.data, r.name); else status('error', errMsg(r)); }).catch(function () { f.disabled = false; });
      });
      return;
    }
    f.disabled = true;
    api('acct_form_pdf', { kind: kind }).then(function (r) {
      f.disabled = false; if (!r.ok) { if (w) w.close(); status('error', errMsg(r)); return; }
      if (view) { var bin = atob(r.data), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); var u = URL.createObjectURL(new Blob([a], { type: r.mime || 'application/pdf' })); if (w) w.location = u; else saveDownload(r.data, r.name, r.mime); }
      else saveDownload(r.data, r.name, r.mime);
    }).catch(function () { f.disabled = false; if (w) w.close(); });
  });
  /* ---------- নিউজফিড ---------- */
  var feedLast = 0;
  var RX = { like: '👍', love: '❤️', haha: '😂', wow: '😮', sad: '😢', angry: '😡' }, RXN = { like: 'লাইক', love: 'ভালোবাসা', haha: 'হাহা', wow: 'অবাক', sad: 'দুঃখ', angry: 'রাগ' };
  function rxSummary(c) {
    var tot = 0, parts = Object.keys(RX).filter(function (k) { return c && c[k]; }).sort(function (a, b) { return c[b] - c[a]; });
    parts.forEach(function (k) { tot += c[k]; });
    return tot ? parts.slice(0, 3).map(function (k) { return RX[k]; }).join('') + ' ' + bn(tot) : '';
  }
  function feedBar(p) {
    var my = p.my, label = my ? RX[my] + ' ' + RXN[my] : '👍 লাইক';
    return '<div class="feed-rx"><span class="rx-sum">' + rxSummary(p.reacts) + '</span><button type="button" class="rx-cm" data-fcm="' + p.id + '">💬 ' + (p.cc ? bn(p.cc) + 'টি মন্তব্য' : 'মন্তব্য') + '</button></div>' +
      '<div class="feed-btns"><span class="rx-wrap"><button type="button" class="rx-main' + (my ? ' on' : '') + '" data-frx="' + p.id + '" data-r="' + (my ? '' : 'like') + '">' + label + '</button>' +
      '<span class="rx-pick">' + Object.keys(RX).map(function (k) { return '<button type="button" data-frx="' + p.id + '" data-r="' + k + '" title="' + RXN[k] + '">' + RX[k] + '</button>'; }).join('') + '</span></span>' +
      '<button type="button" data-fcm="' + p.id + '">💬 মন্তব্য করুন</button></div><div class="feed-cm" hidden></div>';
  }
  function feedItem(p) {
    return '<article class="feed-post" data-id="' + p.id + '" data-cc="' + (p.cc || 0) + '"><header><strong>' + esc(p.name) + '</strong> <small>' + esc(bn(p.time)) + '</small>' + (p.mine ? ' <button type="button" class="feed-del" data-fdel="' + p.id + '">মুছুন</button>' : '') + '</header><p>' + esc(p.text).replace(/\n/g, '<br>') + '</p><div class="feed-bar">' + feedBar(p) + '</div></article>';
  }
  function loadFeed(reset) {
    if (reset) { feedLast = 0; $('feedList').innerHTML = '<p>লোড হচ্ছে…</p>'; }
    api('acct_feed_list', { before: feedLast }).then(function (r) {
      if (!r.ok) { $('feedList').innerHTML = '<p class="status error">লোড করা যায়নি।</p>'; return; }
      var h = r.posts.map(feedItem).join('');
      if (reset) $('feedList').innerHTML = h || '<p class="muted">এখনো কোনো পোস্ট নেই। প্রথম পোস্টটি আপনিই করুন!</p>'; else $('feedList').insertAdjacentHTML('beforeend', h);
      if (r.posts.length) feedLast = r.posts[r.posts.length - 1].id; $('feedMore').hidden = !r.more;
    }).catch(function () {});
  }
  $('feedMore').addEventListener('click', function () { loadFeed(false); });
  $('feedText').addEventListener('input', function () { $('feedCnt').textContent = bn(this.value.length) + '/১০০০'; });
  $('feedGo').addEventListener('click', function () {
    var t = $('feedText').value.trim(); if (!t) { status('error', errMsg({ error: 'empty' })); return; }
    run(this, { action: 'acct_feed_post', token: token, text: t }, function () { $('feedText').value = ''; $('feedCnt').textContent = '০/১০০০'; status('info', 'পোস্ট করা হয়েছে।'); loadFeed(true); });
  });
  /* প্রতিক্রিয়া (ফেসবুকের মতো: লাইক ও ইমোজি, হোভার/ট্যাপে ইমোজি বাছাই) */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-frx]'); if (!b) return;
    var post = b.closest('.feed-post'), bar = post.querySelector('.feed-bar'), react = b.dataset.r;
    var cur = post.querySelector('.rx-main'); if (cur && cur.classList.contains('on') && b.classList.contains('rx-main')) react = '';
    if (b.closest('.rx-pick') && cur && cur.classList.contains('on') && cur.textContent.indexOf(RX[react]) === 0) react = '';
    post.querySelectorAll('.rx-pick').forEach(function (x) { x.classList.remove('open'); });
    api('acct_feed_react', { id: b.dataset.frx, react: react }).then(function (r) {
      if (!r.ok) { status('error', errMsg(r)); return; }
      var cc = post.querySelector('.rx-cm'), n = cc ? cc.textContent.replace(/\D/g, '') : '';
      var p = { id: b.dataset.frx, reacts: r.reacts, my: r.my, cc: 0 }, open = post.querySelector('.feed-cm') && !post.querySelector('.feed-cm').hidden, keep = post.querySelector('.feed-cm').innerHTML;
      bar.innerHTML = feedBar(p); var cm = post.querySelector('.feed-cm'); cm.innerHTML = keep; cm.hidden = !open;
      var cb = post.querySelector('.rx-cm'); if (cb) cb.textContent = '💬 ' + (post.dataset.cc ? bn(post.dataset.cc) + 'টি মন্তব্য' : 'মন্তব্য'); 
    }).catch(function () {});
  });
  document.addEventListener('touchstart', function (e) { var w = e.target.closest('.rx-main'); if (w) { var pk = w.parentNode.querySelector('.rx-pick'); clearTimeout(w._t); w._t = setTimeout(function () { pk.classList.add('open'); w.dataset.long = '1'; }, 450); } }, { passive: true });
  document.addEventListener('touchend', function (e) { var w = e.target.closest('.rx-main'); if (w) { clearTimeout(w._t); if (w.dataset.long) { e.preventDefault(); delete w.dataset.long; } } });

  /* মন্তব্য */
  function cmItem(c) { return '<div class="cm" data-cid="' + c.id + '"><strong>' + esc(c.name) + '</strong> <small>' + esc(bn(c.time)) + '</small>' + (c.mine ? ' <button type="button" class="feed-del" data-cdel="' + c.id + '">মুছুন</button>' : '') + '<p>' + esc(c.text).replace(/\n/g, '<br>') + '</p></div>'; }
  function cmCount(post, n) { post.dataset.cc = n; var b = post.querySelector('.rx-cm'); if (b) b.textContent = '💬 ' + (n ? bn(n) + 'টি মন্তব্য' : 'মন্তব্য'); }
  function cmOpen(post) {
    var box = post.querySelector('.feed-cm');
    if (!box.hidden) { box.hidden = true; return; }
    box.hidden = false; box.innerHTML = '<p class="muted">লোড হচ্ছে…</p>';
    api('acct_feed_comments', { id: post.dataset.id }).then(function (r) {
      if (!r.ok) { box.innerHTML = '<p class="status error">মন্তব্য লোড করা যায়নি।</p>'; return; }
      box.innerHTML = '<div class="cm-list">' + r.comments.map(cmItem).join('') + '</div><div class="cm-new"><textarea rows="2" maxlength="500" placeholder="মন্তব্য লিখুন…"></textarea><button type="button" class="btn btn-primary" data-cpost="1">পাঠান</button></div>';
      cmCount(post, r.comments.length);
    }).catch(function () { box.innerHTML = '<p class="status error">সংযোগে সমস্যা।</p>'; });
  }
  document.addEventListener('click', function (e) {
    var c = e.target.closest('[data-fcm]'); if (c) { cmOpen(c.closest('.feed-post')); return; }
    var g = e.target.closest('[data-cpost]'); if (g) {
      var post = g.closest('.feed-post'), ta = post.querySelector('.cm-new textarea'), t = ta.value.trim(); if (!t) return; g.disabled = true;
      api('acct_feed_comment', { id: post.dataset.id, text: t }).then(function (r) {
        g.disabled = false; if (!r.ok) { status('error', errMsg(r)); return; }
        post.querySelector('.cm-list').insertAdjacentHTML('beforeend', cmItem(r.comment)); ta.value = ''; cmCount(post, post.querySelectorAll('.cm').length);
      }).catch(function () { g.disabled = false; });
      return;
    }
    var d = e.target.closest('[data-cdel]'); if (d && confirm('মন্তব্যটি মুছে ফেলবেন?')) {
      var post2 = d.closest('.feed-post');
      api('acct_feed_comment_delete', { id: d.dataset.cdel }).then(function (r) { if (r.ok) { d.closest('.cm').remove(); cmCount(post2, post2.querySelectorAll('.cm').length); } else status('error', errMsg(r)); }).catch(function () {});
    }
  });
  document.addEventListener('click', function (e) {
    var d = e.target.closest('[data-fdel]'); if (!d || !confirm('পোস্টটি মুছে ফেলবেন?')) return;
    api('acct_feed_delete', { id: d.dataset.fdel }).then(function (r) { if (r.ok) { var a = d.closest('.feed-post'); if (a) a.remove(); } else status('error', errMsg(r)); }).catch(function () {});
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-getcard]'); if (!b) return; b.disabled = true;
    api('acct_card_get', { kind: b.dataset.getcard }).then(function (r) { b.disabled = false; if (!r.ok) { status('error', errMsg(r)); return; } saveDownload(r.data, r.name); }).catch(function () { b.disabled = false; });
  });
  window.SRIJON_ONPDF = function (kind, bytes) {
    if (!token) return;
    api('acct_card_save', { kind: kind, data: b64OfBytes(new Uint8Array(bytes)) }).then(function (r) {
      if (r.ok) { var sv = Object.assign({}, loaded.sv || {}); sv[kind] = r.at; loaded.sv = sv; showSaved(sv); status('info', SAVE_TXT[kind] + ' আপনার অ্যাকাউন্টে সংরক্ষিত হয়েছে।'); }
      else status('error', errMsg(r));
    }).catch(function () {});
  };
  // সদস্যের স্বাক্ষর: স্বচ্ছ PNG বানিয়ে অ্যাকাউন্টে সংরক্ষণ → আইডি কার্ডে নিজে থেকে বসে
  var sigFile = null;
  function showSig(url) { $('aSigImg').src = url; $('aSigImg').hidden = false; if (window.SrijonCard) window.SrijonCard.sig('m', url); }
  $('aSigFile').addEventListener('change', function () { sigFile = this.files[0] || null; $('aSigGo').disabled = !sigFile; });
  $('aSigGo').addEventListener('click', function () {
    if (!sigFile || !window.SrijonCard) return; var btn = this; btn.disabled = true;
    window.SrijonCard.fileToSig(sigFile).then(function (u) {
      if (!u) { btn.disabled = false; status('error', 'স্বাক্ষর চেনা যায়নি। সাদা কাগজে গাঢ় কালিতে সই করে স্পষ্ট ছবি দিন।'); return; }
      run(btn, { action: 'acct_sig_upload', token: token, data: u }, function () { showSig(u); $('aSigFile').value = ''; sigFile = null; btn.disabled = true; status('info', 'স্বাক্ষর সংরক্ষিত হয়েছে। আইডি কার্ডের পেছনে ব্যবহার হবে।'); });
    });
  });
  // ছবি আপলোড: ছোট করে JPEG বানিয়ে পাঠানো
  var upFile = null;
  $('aPhotoFile').addEventListener('change', function () { upFile = this.files[0] || null; $('aPhotoGo').disabled = !upFile; });
  $('aPhotoGo').addEventListener('click', function () {
    if (!upFile) return; var btn = this;
    if (!/^image\//.test(upFile.type)) { status('error', 'শুধু ছবির ফাইল দিন।'); return; }
    var im = new Image(), u = URL.createObjectURL(upFile);
    im.onerror = function () { status('error', 'ছবিটি খোলা যায়নি।'); };
    im.onload = function () {
      var m = 1000, k = Math.min(1, m / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
      var data = c.toDataURL('image/jpeg', 0.9);
      run(btn, { action: 'acct_photo_upload', token: token, data: data }, function () {
        $('aPhotoImg').src = data; $('aPhotoImg').hidden = false; if (window.SrijonCard) window.SrijonCard.photo(data);
        $('aPhotoFile').value = ''; upFile = null; btn.disabled = true; status('info', 'ছবি সংরক্ষিত হয়েছে। আইডি কার্ড ও ফটোকার্ডে নতুন ছবি ব্যবহার হবে।');
      });
    };
    im.src = u;
  });

  function loadReceipts() {
    if (loaded.rc) return; loaded.rc = 1;
    api('acct_receipts').then(function (r) {
      if (!r.ok) throw new Error('x');
      var note = '<p class="muted">শুধু সেইসব রসিদ দেখানো হয় যেগুলোতে আপনার সদস্য নম্বর লেখা আছে।</p>';
      $('rBody').innerHTML = r.list.length ? '<div class="table-wrap"><table><thead><tr><th>রসিদ নম্বর</th><th>তারিখ</th><th>চাঁদার ধরণ</th><th>পরিমাণ</th><th>মাধ্যম</th><th>ডাউনলোড</th></tr></thead><tbody>' +
        r.list.map(function (x) { return '<tr><td>' + esc(x.no) + '</td><td>' + esc(x.date) + '</td><td>' + esc(x.kind) + '</td><td>' + money(x.amount) + '</td><td>' + esc(x.method) + '</td><td>' + (x.hasPdf ? '<button class="btn btn-outline" type="button" data-rno="' + esc(x.no) + '">⬇️ পিডিএফ</button> <button class="btn btn-outline" type="button" data-rno="' + esc(x.no) + '" data-img="1">🖼️ ছবি</button>' : '—') + '</td></tr>'; }).join('') + '</tbody></table></div>' + note
        : '<p>এখনো কোনো রসিদ পাওয়া যায়নি।</p>' + note;
      $('fBody').innerHTML = '<div class="fund-total"><span>এ পর্যন্ত মোট প্রদান</span><strong>' + money(r.total) + '</strong><small>' + bn(r.count) + 'টি রসিদ</small></div>' +
        (r.kinds.length ? '<h3>খাত অনুযায়ী</h3><div class="table-wrap"><table><thead><tr><th>খাত</th><th>মোট</th></tr></thead><tbody>' + r.kinds.map(function (k) { return '<tr><td>' + esc(k.kind) + '</td><td>' + money(k.amount) + '</td></tr>'; }).join('') + '<tr><th>সর্বমোট</th><th>' + money(r.total) + '</th></tr></tbody></table></div>' : '') +
        (r.list.length ? '<h3>সব লেনদেন (নতুন আগে)</h3><div class="table-wrap"><table><thead><tr><th>তারিখ</th><th>রসিদ</th><th>খাত</th><th>পরিমাণ</th></tr></thead><tbody>' + r.list.map(function (x) { return '<tr><td>' + esc(x.date) + '</td><td>' + esc(x.no) + '</td><td>' + esc(x.kind) + '</td><td>' + money(x.amount) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') + note;
    }).catch(function () { loaded.rc = 0; $('rBody').innerHTML = $('fBody').innerHTML = '<p class="status error">তথ্য আনা যায়নি। পরে আবার চেষ্টা করুন।</p>'; });
  }
  $('rBody').addEventListener('click', function (e) {
    var b = e.target.closest('[data-rno]'); if (!b) return; b.disabled = true;
    api('acct_receipt_pdf', { rno: b.dataset.rno }).then(function (r) {
      b.disabled = false; if (!r.ok) { status('error', 'পিডিএফ পাওয়া যায়নি।'); return; }
      var bin = atob(r.data), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
      var blob = b.dataset.img ? window.SrijonPDF.pdfToJpegBlob(a) : new Blob([a], { type: 'application/pdf' });
      if (!blob) { status('error', 'ছবি তৈরি করা যায়নি; পিডিএফ ডাউনলোড করুন।'); return; }
      var u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = b.dataset.img ? r.name.replace(/\.pdf$/i, '') + '.jpg' : r.name; document.body.appendChild(l); l.click(); setTimeout(function () { l.remove(); URL.revokeObjectURL(u); }, 1500);
    }).catch(function () { b.disabled = false; });
  });

  if (!CFG.ACCOUNT_URL) status('info', 'অ্যাকাউন্ট সেবা শিগগিরই চালু হচ্ছে।');
  else if (stored()) {   // সেশন থাকলে: লগইন/খোলার পেইজ থেকে সরাসরি অ্যাকাউন্টে; অ্যাকাউন্ট পেইজে প্রোফাইল দেখানো
    token = stored();
    call({ action: 'acct_profile', token: token }).then(function (r) {
      if (!(r && r.ok)) { if (r && r.error === 'session') logoutLocal(); else if (MODE === 'account') status('error', errMsg(r)); return; }
      if (MODE !== 'account') { location.replace(P_ACC); return; }
      me = {}; $('aUser').hidden = false; $('uName').textContent = r.card.name; $('uSub').textContent = 'সদস্য নম্বর: ' + r.card.no; loaded.profile = 0; tab('profile');
    }).catch(function () { if (MODE === 'account') status('error', 'সংযোগে সমস্যা। পাতাটি রিফ্রেশ করুন।'); });
  } else if (MODE === 'account') location.replace(P_LOGIN);
  /* ---------- পাসওয়ার্ড দেখান ---------- */
  ['lPass', 'sPass', 'fPass'].forEach(function (id) {
    var inp = $(id); if (!inp) return; var ids = id === 'lPass' ? [id] : [id, id + '2'];
    var l = document.createElement('label'); l.className = 'showpw'; l.innerHTML = '<input type="checkbox"> Show Password';
    l.firstChild.addEventListener('change', function () { var t = this.checked ? 'text' : 'password'; ids.forEach(function (i) { var e = $(i); if (e) e.type = t; }); });
    var host = $(ids[ids.length - 1]).parentNode; host.appendChild(l);
  });
})();
