/* সদস্য আবেদন ফরম: ঠিকানার ড্রপডাউন, যাচাই, জমা, পিডিএফ ডাউনলোড ও ড্রাইভে সংরক্ষণ
 * ধাপ ১: তথ্য → Apps Script → শিট (ফরম নম্বর ও সময় সার্ভার দেয়)
 * ধাপ ২: ফরম নম্বরসহ পিডিএফ তৈরি → ডাউনলোড + Apps Script → সদস্য ধরণ অনুযায়ী ড্রাইভ ফোল্ডার
 */
(function () {
  'use strict';

  var CFG = window.SRIJON_CONFIG || {};
  var FEE_NUM = { general: 50, expat: 100, junior: 50, donor: 1000 };
  var REF_DISCOUNT = 0;                                      // সূত্র/সুপারিশে কোনো ছাড় নেই
  var MEMBER_PREFIX = { general: 'STS/GM/00', expat: 'STS/OM/00', junior: 'STS/JM/00' };   // পিডিএফের সদস্য নম্বরের ঘরে (বাকি অংশ পরে হাতে/শিটে)
  var REF_LABEL = { none: 'কোন সূত্র/সুপারিশ নেই', junior: 'জুনিয়র সদস্য ছিলাম', general: 'সাধারণ সদস্য ছিলাম', expat: 'প্রবাসী সদস্য ছিলাম', donor: 'দাতা সদস্য ছিলাম', former: 'পূর্বের সদস্য' };
  function feeAmount(t, ref) {
    if (!FEE_NUM[t]) return 0;
    if (ref === 'former') return 10;                         // পূর্বের সদস্য: ১০ টাকা (পূর্বে পরিশোধিত)
    return Math.round(FEE_NUM[t] * (ref && ref !== 'none' ? 1 - REF_DISCOUNT : 1));
  }
  function feeText(t, ref) { var n = feeAmount(t, ref); return n ? bnNum(n) + ' টাকা' + (ref === 'former' ? ' (পূর্বে পরিশোধিত)' : '') : ''; }
  function bnNum(n) { return bn(String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',')); }
  var TYPE_LABEL = { general: 'সাধারণ সদস্য', expat: 'প্রবাসী সদস্য', junior: 'জুনিয়র সদস্য', donor: 'দাতা সদস্য' };
  var PHOTO_MAX_SIDE = 1280;                                 // সংরক্ষণের জন্য ছবি এর বেশি বড় হলে ছোট করা হয় (আপলোডের সীমা নেই)
  // সিটি কর্পোরেশনের ওয়ার্ড সংখ্যা
  var CITY_WARDS = {
    'ঢাকা দক্ষিণ সিটি কর্পোরেশন': 75, 'ঢাকা উত্তর সিটি কর্পোরেশন': 54, 'গাজীপুর সিটি কর্পোরেশন': 57,
    'সিলেট সিটি কর্পোরেশন': 42, 'চট্টগ্রাম সিটি কর্পোরেশন': 41, 'রংপুর সিটি কর্পোরেশন': 33,
    'ময়মনসিংহ সিটি কর্পোরেশন': 33, 'রাজশাহী সিটি কর্পোরেশন': 30, 'খুলনা সিটি কর্পোরেশন': 30,
    'বরিশাল সিটি কর্পোরেশন': 30, 'নারায়ণগঞ্জ সিটি কর্পোরেশন': 27, 'কুমিল্লা সিটি কর্পোরেশন': 27,
    'বগুড়া সিটি কর্পোরেশন': 21
  };
  var UNION_WARDS = 9;

  var $ = function (id) { return document.getElementById(id); };
  var form = $('applyForm');
  var DONOR = form.getAttribute('data-donor') === '1';   // দাতা নিবন্ধন ফরম: অনুমতি ও সূত্র/সুপারিশ নেই
  if (!form) return;

  var geo = null;
  var photoDataUrl = '';
  var photoThumbUrl = '';
  var busy = false;

  // ---------- ছোট হেল্পার ----------
  var BN = '০১২৩৪৫৬৭৮৯';
  function bn(s) { return String(s).replace(/\d/g, function (d) { return BN[d]; }); }
  function en(s) { return String(s).replace(/[০-৯]/g, function (d) { return BN.indexOf(d); }); }
  function val(id) { var el = $(id); return el ? el.value.trim() : ''; }
  // ড্রপডাউনে 'অন্য' বাছলে পাশের বক্সের লেখা নেয়
  function pickVal(id) {
    var v = val(id);
    return v === '__other' ? val(id + 'Other') : v;
  }
  function wireOther(id) {
    var sel = $(id), other = $(id + 'Other');
    sel.addEventListener('change', function () {
      var on = sel.value === '__other';
      other.hidden = !on;
      if (on) other.focus(); else other.value = '';
    });
  }
  function wardOptions(n) {
    var a = [];
    for (var i = 1; i <= n; i++) a.push(bn(i) + ' নং ওয়ার্ড');
    return a;
  }
  function setStatus(cls, msg) { var s = $('applyStatus'); s.className = 'status' + (cls ? ' ' + cls : ''); s.textContent = msg || ''; }

  function fillSelect(sel, items, placeholder) {
    sel.innerHTML = '';
    var o = document.createElement('option');
    o.value = ''; o.textContent = placeholder;
    sel.appendChild(o);
    items.forEach(function (t) {
      var op = document.createElement('option');
      op.value = t; op.textContent = t;
      sel.appendChild(op);
    });
  }

  // ---------- ঠিকানা ড্রপডাউন ----------
  function wireAddress(p) {
    var div = $(p + 'Div'), dist = $(p + 'Dist'), upa = $(p + 'Upa'), thana = $(p + 'Thana');
    function divObj() { return geo.divisions.filter(function (d) { return d.name === div.value; })[0]; }
    function distObj() { var d = divObj(); return d && d.districts.filter(function (z) { return z.name === dist.value; })[0]; }

    fillSelect(div, geo.divisions.map(function (d) { return d.name; }), '— নির্বাচন করুন —');
    div.addEventListener('change', function () {
      var d = divObj();
      fillSelect(dist, d ? d.districts.map(function (z) { return z.name; }) : [], d ? '— নির্বাচন করুন —' : '— আগে বিভাগ নির্বাচন করুন —');
      dist.disabled = !d;
      dist.dispatchEvent(new Event('change'));
    });
    var uw = $(p + 'UnionWrap'), ww = $(p + 'WardWrap'), ward = $(p + 'Ward'), wardText = $(p + 'WardText');
    function syncUnionWard() {
      var u = upa.value;
      uw.hidden = ww.hidden = true;
      $(p + 'Loc').classList.remove('city');
      wardText.hidden = true; wardText.value = '';
      ward.hidden = false;
      if (!u) return;
      if (/সিটি কর্পোরেশন$/.test(u)) {                       // সিটি কর্পোরেশন: শুধু ওয়ার্ড (সিটি কর্পোরেশনের ঠিক নিচে)
        ww.hidden = false;
        $(p + 'Loc').classList.add('city');
        if (CITY_WARDS[u]) fillSelect(ward, wardOptions(CITY_WARDS[u]), '— নির্বাচন করুন —');
        else { ward.hidden = true; wardText.hidden = false; }
      } else {                                                  // উপজেলা: ইউনিয়ন/পৌরসভা + ওয়ার্ড (১–৯)
        uw.hidden = ww.hidden = false;
        fillSelect(ward, wardOptions(UNION_WARDS), '— নির্বাচন করুন —');
      }
      $(p + 'Union').value = '';
    }
    upa.addEventListener('change', syncUnionWard);
    dist.addEventListener('change', function () {
      var z = distObj();
      fillSelect(upa, z ? z.upazilas : [], z ? '— নির্বাচন করুন —' : '— আগে জেলা নির্বাচন করুন —');
      fillSelect(thana, z ? z.thanas : [], z ? '— নির্বাচন করুন —' : '— আগে জেলা নির্বাচন করুন —');
      upa.disabled = thana.disabled = !z;
      syncUnionWard();
    });
  }

  function loadGeo() {
    return fetch('../data/geo.json').then(function (r) { return r.json(); }).then(function (g) {
      geo = g;
      wireAddress('perm');
      wireAddress('cur');
      fillSelect($('country'), g.countries.filter(function (c) { return c !== 'বাংলাদেশ'; }), '— নির্বাচন করুন —');
      fillSelect($('cfCountry'), g.countries.filter(function (c) { return c !== 'বাংলাদেশ'; }), '— নির্বাচন করুন —');
      ['perm', 'cur'].forEach(function (p) { wireOther(p + 'PO'); wireOther(p + 'Village'); wireOther(p + 'Para'); });
    });
  }

  // ---------- ইন্টারঅ্যাকশন ----------
  function syncNidRules() {
    var t = val('memberType');
    var formerGen = t === 'general' && val('reference') === 'former';      // পূর্বের সদস্য হলে এনআইডি বাধ্যতামূলক নয়
    if ($('nidReq')) $('nidReq').hidden = true;
    form.classList.toggle('opt-all', t === 'general');      // সাধারণ সদস্যের জন্য তারকা (*) চিহ্ন লুকানো
    $('birthRegWrap').hidden = t !== 'junior';
    if (t !== 'junior') $('birthReg').value = '';
    $('nidHelp').textContent = t === 'junior' ? 'এনআইডি অথবা জন্মনিবন্ধন সনদ নম্বর — যেকোনো একটি বাধ্যতামূলক'
      : t === 'general' ? '' : 'ঐচ্ছিক';
  }
  // রেফারেন্স: নিজের সদস্য ধরণের রেফারেন্স বাছাই করা যাবে না
  function syncReference() {
    var t = val('memberType'), sel = $('reference');
    Array.prototype.forEach.call(sel.options, function (o) {
      var off = (o.value !== 'none' && o.value === t) || (o.value === 'former' && t !== 'general' && t !== 'junior');   // "পূর্বের সদস্য" শুধু সাধারণ ও জুনিয়র সদস্যের জন্য
      o.hidden = off; o.disabled = off;
    });
    if ((sel.value !== 'none' && sel.value === t) || (sel.value === 'former' && t !== 'general' && t !== 'junior')) { sel.value = 'none'; $('refProofWrap').hidden = true; $('refProof').value = ''; }
  }
  function syncFee() {
    var t = val('memberType'), r = val('reference');
    $('fee').value = feeText(t, r);
    $('feeNote').hidden = true;
  }
  $('memberType').addEventListener('change', function () { syncReference(); syncFee(); syncNidRules(); syncExpat(); });

  // ---------- প্রবাসী সদস্য: দেশভিত্তিক বর্তমান ঠিকানা ----------
  var DEF_LV = ['রাজ্য/প্রদেশ/অঞ্চল (State/Province/Region)', 'জেলা/কাউন্টি (District/County)', 'শহর/নগর (City/Town)'];
  var GULF = ['প্রদেশ/গভর্নরেট (Governorate/Region)', 'এলাকা/জেলা (Area/District)', 'শহর (City)'];
  var LV = {
    us: ['রাজ্য (State)', 'কাউন্টি (County)', 'শহর (City)'],
    gb: ['দেশ/অঞ্চল (Country/Region)', 'কাউন্টি (County)', 'শহর (City/Town)'],
    ca: ['প্রদেশ/টেরিটরি (Province/Territory)', 'অঞ্চল/কাউন্টি (Region/County)', 'শহর (City)'],
    au: ['রাজ্য/টেরিটরি (State/Territory)', 'অঞ্চল (Region/LGA)', 'শহর/শহরতলি (City/Suburb)'],
    nz: ['অঞ্চল (Region)', 'জেলা (District)', 'শহর (City)'],
    it: ['অঞ্চল (Regione/Region)', 'প্রদেশ (Provincia)', 'কমুনে/শহর (Comune/City)'],
    de: ['অঙ্গরাজ্য (Bundesland/State)', 'জেলা (Landkreis/District)', 'শহর (Stadt/City)'],
    fr: ['অঞ্চল (Région/Region)', 'বিভাগ (Département)', 'কমিউন/শহর (Commune/City)'],
    es: ['স্বায়ত্তশাসিত অঞ্চল (Comunidad/Region)', 'প্রদেশ (Provincia)', 'শহর (Ciudad/City)'],
    pt: ['জেলা (Distrito/District)', 'পৌরসভা (Concelho/Municipality)', 'শহর (Cidade/City)'],
    nl: ['প্রদেশ (Provincie/Province)', 'পৌরসভা (Gemeente/Municipality)', 'শহর (Stad/City)'],
    be: ['অঞ্চল (Region)', 'প্রদেশ (Province)', 'শহর (City)'],
    se: ['কাউন্টি (Län/County)', 'পৌরসভা (Kommun)', 'শহর (City)'],
    no: ['কাউন্টি (Fylke/County)', 'পৌরসভা (Kommune)', 'শহর (City)'],
    dk: ['অঞ্চল (Region)', 'পৌরসভা (Kommune)', 'শহর (City)'],
    fi: ['অঞ্চল (Region)', 'পৌরসভা (Kunta)', 'শহর (City)'],
    gr: ['অঞ্চল (Region)', 'নোমোস/জেলা (Prefecture)', 'শহর (City)'],
    ru: ['অঞ্চল/প্রজাতন্ত্র (Oblast/Republic)', 'জেলা (District)', 'শহর (City)'],
    tr: ['প্রদেশ (İl/Province)', 'জেলা (İlçe/District)', 'শহর/মহল্লা (City/Neighbourhood)'],
    sa: ['অঞ্চল (Region)', 'গভর্নরেট/জেলা (Governorate/District)', 'শহর (City)'],
    ae: ['আমিরাত (Emirate)', 'এলাকা (Area)', 'শহর (City)'],
    qa: GULF, kw: ['গভর্নরেট (Governorate)', 'এলাকা (Area)', 'শহর (City)'], om: GULF, bh: GULF, jo: GULF, lb: GULF, iq: GULF, ir: GULF,
    my: ['রাজ্য (State)', 'জেলা (District)', 'শহর (City)'],
    sg: ['অঞ্চল (Region)', 'এলাকা (District)', 'শহর (City)'],
    jp: ['প্রিফেকচার (Prefecture)', 'শহর/ওয়ার্ড (City/Ward)', 'এলাকা (Town)'],
    kr: ['প্রদেশ/মহানগর (Province/Metropolitan)', 'জেলা (Gu/District)', 'শহর (City)'],
    cn: ['প্রদেশ (Province)', 'শহর (City)', 'জেলা (District)'],
    'in': ['রাজ্য (State)', 'জেলা (District)', 'শহর/গ্রাম (City/Village)'],
    pk: ['প্রদেশ (Province)', 'জেলা (District)', 'শহর (City)'],
    lk: ['প্রদেশ (Province)', 'জেলা (District)', 'শহর (City)'],
    np: ['প্রদেশ (Province)', 'জেলা (District)', 'শহর (City)'],
    id: ['প্রদেশ (Province)', 'রিজেন্সি/সিটি (Regency/City)', 'জেলা (Kecamatan)'],
    th: ['প্রদেশ (Province)', 'জেলা (District)', 'উপজেলা/শহর (Subdistrict/City)'],
    za: ['প্রদেশ (Province)', 'জেলা (District)', 'শহর (City)'],
    ng: ['রাজ্য (State)', 'লোকাল সরকার এলাকা (LGA)', 'শহর (City)'],
    br: ['রাজ্য (Estado/State)', 'পৌরসভা (Município)', 'শহর (Cidade)'],
    mx: ['রাজ্য (Estado/State)', 'পৌরসভা (Municipio)', 'শহর (City)'],
    ar: ['প্রদেশ (Provincia)', 'বিভাগ (Departamento)', 'শহর (City)']
  };
  function isExpat() { return val('memberType') === 'expat'; }
  function cfLevels() {
    var code = (window.SRIJON_FLAGS || {})[val('cfCountry')];
    return LV[code] || DEF_LV;
  }
  function shortLbl(s) { return String(s).split(' (')[0]; }
  function syncCfLabels() {
    var has = !!val('cfCountry'), lv = cfLevels();
    ['cfL1w', 'cfL2w', 'cfL3w', 'cfLinew', 'cfPostw'].forEach(function (id) { $(id).hidden = !has; });
    [1, 2, 3].forEach(function (i) { $('cfL' + i + 'l').innerHTML = lv[i - 1] + ' <small>(ঐচ্ছিক)</small>'; });
    // ১৯ নং ঘরের সাথে মিল রাখা
    $('countryType').value = has ? 'abroad' : ''; $('countryWrap').hidden = !has; $('country').value = val('cfCountry');
  }
  $('cfCountry').addEventListener('change', syncCfLabels);
  function syncExpat() {
    if (DONOR) return;
    var ex = isExpat();
    $('curForeign').hidden = !ex; $('curRadios').hidden = ex; $('countryRow').hidden = ex;
    if (ex) { $('curWrap').hidden = true; syncCfLabels(); }
    else { $('curWrap').hidden = form.addrSame.value !== 'diff'; $('countryType').value = ''; $('countryWrap').hidden = true; $('country').value = ''; }
  }
  function foreignAddr() {
    var lv = cfLevels();
    return { foreign: true, country: val('cfCountry'), line: val('cfLine'), post: val('cfPost'),
      l1: shortLbl(lv[0]), v1: val('cfL1'), l2: shortLbl(lv[1]), v2: val('cfL2'), l3: shortLbl(lv[2]), v3: val('cfL3') };
  }
  function foreignText(a) {
    return [a.line, a.v3 && a.l3 + ': ' + a.v3, a.v2 && a.l2 + ': ' + a.v2, a.v1 && a.l1 + ': ' + a.v1, a.post && 'পোস্টকোড: ' + a.post, a.country].filter(Boolean).join(', ');
  }
  $('reference').addEventListener('change', function () { syncNidRules();
    syncFee();
    var on = val('reference') !== 'none';
    $('refProofWrap').hidden = !on;
    $('refProof').value = ''; $('refProof').hidden = true;
    if (val('reference') === 'former') { $('refProofWrap').hidden = true; $('refProof').value = 'X'; }      // প্রমাণক ঘরে X বসে
    else if (on) fillProofList(val('reference'));
  });
  function fillProofList(type) {
    var sel = $('refProofSel'), list = (window.SRIJON_MEMBERS || {})[type] || [];
    sel.innerHTML = '';
    var o = document.createElement('option'); o.value = ''; o.textContent = '— তালিকা থেকে বাছাই করুন —'; sel.appendChild(o);
    list.forEach(function (m) {
      var op = document.createElement('option'); op.value = m.no; op.textContent = m.n + ' — ' + m.no; sel.appendChild(op);
    });
    var ot = document.createElement('option'); ot.value = '__other'; ot.textContent = 'অন্য (নিজে লিখব)'; sel.appendChild(ot);
  }
  $('refProofSel').addEventListener('change', function () {
    var v = this.value, inp = $('refProof');
    if (v === '__other') { inp.hidden = false; inp.value = ''; inp.focus(); }
    else { inp.hidden = true; inp.value = v; }
  });
  wireOther('religion');
  syncNidRules();

  $('countryType').addEventListener('change', function () {
    var ab = this.value === 'abroad';
    $('countryWrap').hidden = !ab;
    if (!ab) $('country').value = '';
  });

  [['education', 'educationOther'], ['profession', 'professionOther']].forEach(function (pair) {
    var sel = $(pair[0]), other = $(pair[1]);
    sel.addEventListener('change', function () {
      var on = sel.value === '__other';
      other.hidden = !on;
      if (on) other.focus(); else other.value = '';
    });
  });

  Array.prototype.forEach.call(form.querySelectorAll('input[name="addrSame"]'), function (r) {
    r.addEventListener('change', function () {
      if (DONOR) $('permWrap').hidden = form.addrSame.value !== 'diff';
      else $('curWrap').hidden = form.addrSame.value !== 'diff';
    });
  });

  // ছবি: যেকোনো আকারের ছবি নেওয়া হয়; ব্রাউজারেই ছোট (সর্বোচ্চ ১৬০০ পিক্সেল) JPEG ও শিটের জন্য থাম্বনেইল বানানো হয়
  function scaled(img, maxSide, quality) {
    var w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, maxSide / Math.max(w, h));
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    var x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);   // স্বচ্ছ PNG-র জন্য সাদা জমিন
    x.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', quality);
  }
  $('photo').addEventListener('change', function () {
    var input = this, f = input.files && input.files[0];
    var prev = $('photoPreview');
    photoDataUrl = ''; photoThumbUrl = '';
    prev.hidden = true;
    if (!f) return;
    setStatus('', '');
    var url = URL.createObjectURL(f), img = new Image();
    img.onload = function () {
      try {
        photoDataUrl = scaled(img, PHOTO_MAX_SIDE, 0.9);
        photoThumbUrl = scaled(img, 200, 0.75);
        $('photoImg').src = photoThumbUrl;
        $('photoInfo').textContent = f.name + ' (' + bn(Math.round(f.size / 1024)) + ' কেভি)';
        prev.hidden = false;
      } catch (e) { input.value = ''; setStatus('error', 'ছবিটি পড়া যায়নি। অন্য একটি JPG বা PNG ছবি দিন।'); }
      URL.revokeObjectURL(url);
    };
    img.onerror = function () {
      URL.revokeObjectURL(url); input.value = '';
      setStatus('error', 'ছবিটি পড়া যায়নি। অনুগ্রহ করে JPG বা PNG ছবি দিন।');
    };
    img.src = url;
  });

  // ---------- অনুমতি-ব্যবস্থা ----------
  var KEY = 'srijon_access_rid';
  var accessId = '', approved = false, pollTimer = null, capId = '';
  function store(v) {
    try { if (v) localStorage.setItem(KEY, v); else { localStorage.removeItem(KEY); localStorage.removeItem('srijon_access_fill'); } } catch (e) {}
    var rb = $('permitReset'); if (rb) rb.hidden = !v;      // অনুরোধ থাকলেই “বাতিল করে নতুন করুন” বোতাম দেখায়
  }
  function stored() { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } }
  function pStatus(cls, msg) { var s = $('permitStatus'); s.className = 'status' + (cls ? ' ' + cls : ''); s.textContent = msg || ''; }

  // ---------- ভাষার বিধিনিষেধ ----------
  function restrict(id, hintId, re) {
    var el = $(id), hint = hintId ? $(hintId) : null;
    if (!el) return;
    el.addEventListener('input', function () {
      var cleaned = el.value.replace(re, '');
      if (hint) hint.hidden = cleaned === el.value;
      if (cleaned !== el.value) el.value = cleaned;
    });
  }
  restrict('permitName', 'permitNameHint', /[^\u0980-\u09FF\u200c\u200d\s.\-]/g);
  restrict('nameBn', 'nameBnHint', /[^\u0980-\u09FF\u200c\u200d\s.\-]/g);
  restrict('nameEn', 'nameEnHint', /[^A-Za-z\s.\-']/g);
  restrict('permitFather', 'permitFatherHint', /[^\u0980-\u09FF\u200c\u200d\s.\-]/g);
  restrict('father', '', /[^\u0980-\u09FF\u200c\u200d\s.\-]/g);
  restrict('email', 'emailHint', /[^\x21-\x7E]/g);
  // সংখ্যার ঘর: বাংলা বা ইংরেজি যেকোনো ভাষায় লেখা যায়, কোডে ইংরেজি অঙ্কে বদলে যায়
  ['permitPhone', 'phone', 'whatsapp', 'nid', 'birthReg'].forEach(function (id) {
    var el = $(id); if (!el) return;
    el.addEventListener('input', function () { var c = en(el.value); if (c !== el.value) el.value = c; });
  });

  // ---------- নামের সাজেশন (ডাটাবেইজ থেকে; শুধু নাম আসে) ----------
  var dbPick = null, sugTimer = null, sugSeq = 0, sugBox = $('permitSug'), pName = $('permitName');
  function hideSug() { sugBox.hidden = true; sugBox.innerHTML = ''; }
  pName.addEventListener('input', function () {
    if (dbPick && dbPick.n !== pName.value) dbPick = null;
    clearTimeout(sugTimer);
    var q = pName.value.trim();
    if (!q) { hideSug(); return; }
    sugTimer = setTimeout(function () {
      var my = ++sugSeq;
      post({ action: 'suggest', q: q }).then(function (r) {
        if (my !== sugSeq || !r || !r.ok || !r.items || !r.items.length) { if (my === sugSeq) hideSug(); return; }
        sugBox.innerHTML = '';
        r.items.forEach(function (it) {
          var b = document.createElement('button'); b.type = 'button'; b.textContent = it.n;
          b.addEventListener('mousedown', function (e) { e.preventDefault(); });
          b.addEventListener('click', function () {
            pName.value = it.n; dbPick = it; hideSug();
            post({ action: 'pick', k: it.k }).then(function (pr) { if (pr && pr.ok && dbPick === it) { if (pr.father) $('permitFather').value = pr.father; } }).catch(function () {});
            $('permitFather').focus();
          });
          sugBox.appendChild(b);
        });
        sugBox.hidden = false;
      }).catch(function () { if (my === sugSeq) hideSug(); });
    }, 220);
  });
  pName.addEventListener('blur', function () { setTimeout(hideSug, 150); });

  // দাতা ফরম: "নোয়াগাঁও গ্রামের" বাছাই করলে নামের ঘরে ডাটাবেইজ থেকে সাজেশন আসে; "অন্য গ্রাম/মহল্লা/এলাকার" হলে নিজে লিখতে হয়
  var donorPick = null;
  if (DONOR) (function () {
    var nb = $('nameBn'), kind = $('donorKind'), box = document.createElement('div'), seq = 0, tm = null;
    function clearPick() {
      if (!donorPick) return; donorPick = null;
      ['mother', 'dob', 'gender', 'religion'].forEach(function (id) { if (isSrv(id)) unmaskField(id, true); });
    }
    box.className = 'sug'; box.hidden = true; nb.parentNode.classList.add('sug-wrap'); nb.parentNode.appendChild(box);
    nb.setAttribute('autocomplete', 'off');
    function hide() { box.hidden = true; box.innerHTML = ''; }
    nb.addEventListener('input', function () {
      if (donorPick && donorPick.n !== nb.value) clearPick();
      clearTimeout(tm);
      var q = nb.value.trim();
      if (kind.value !== 'noagaon' || !q) { hide(); return; }
      tm = setTimeout(function () {
        var my = ++seq;
        post({ action: 'suggest', q: q }).then(function (r) {
          if (my !== seq || !r || !r.ok || !r.items || !r.items.length) { if (my === seq) hide(); return; }
          box.innerHTML = '';
          r.items.forEach(function (it) {
            var b = document.createElement('button'); b.type = 'button'; b.textContent = it.n;
            b.addEventListener('mousedown', function (e) { e.preventDefault(); });
            b.addEventListener('click', function () {
              nb.value = it.n; hide(); clearPick(); donorPick = it;
              [['mother', 2], ['dob', 4], ['gender', 8], ['religion', 16]].forEach(function (f) {      // ডাটাবেইজে যে তথ্য আছে তা নিজে থেকে বসে (ব্যবহারকারী দেখে না), আগের মতো
                if (it.m & f[1]) {
                  var el = $(f[0]); el.value = ''; el.dataset.srv = '1';
                  if (f[0] === 'religion') el.dispatchEvent(new Event('change'));
                  maskField(f[0], false);
                }
              });
              post({ action: 'pick', k: it.k }).then(function (pr) {
                if (pr && pr.ok && donorPick === it && pr.father) $('father').value = pr.father;
              }).catch(function () {});
              $('father').focus();
            });
            box.appendChild(b);
          });
          box.hidden = false;
        }).catch(function () { if (my === seq) hide(); });
      }, 220);
    });
    nb.addEventListener('blur', function () { setTimeout(hide, 150); });
    kind.addEventListener('change', function () { hide(); if (kind.value !== 'noagaon') clearPick(); });
  })();

  // ---------- অনুমতির তথ্য মূল ফরমে বসানো; ব্যবহারকারী কেবল "তথ্য বসানো হয়েছে" দেখে ----------
  function maskField(id, canUnlock) {
    var el = $(id); if (!el || el.parentNode.classList.contains('mask-box')) return;
    var box = document.createElement('div'); box.className = 'mask-box';
    el.parentNode.insertBefore(box, el); box.appendChild(el);
    el.classList.add('is-masked'); el.readOnly = true; el.tabIndex = -1;
    if (el.tagName === 'SELECT' || el.type === 'date') el.disabled = true;
    var note = document.createElement('div'); note.className = 'mask-note';
    note.innerHTML = '<span>✔ তথ্য বসানো হয়েছে</span>';
    if (canUnlock) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = 'নিজে লিখব';
      b.addEventListener('click', function () { unmaskField(id, true); });
      note.appendChild(b);
    }
    box.appendChild(note);
  }
  function unmaskField(id, clear) {
    var el = $(id), box = el && el.parentNode;
    if (!box || !box.classList.contains('mask-box')) return;
    box.parentNode.insertBefore(el, box); box.remove();
    el.classList.remove('is-masked'); el.readOnly = false; el.disabled = false; el.tabIndex = 0; delete el.dataset.srv;
    if (clear) el.value = '';
    el.focus();
  }
  function isSrv(id) { var el = $(id); return !!(el && el.dataset.srv === '1'); }
  function fillFromPermit(info, save) {
    ['nameBn', 'phone', 'father', 'memberType'].forEach(function (id) { unmaskField(id, false); });
    if (info.mtype) {                                   // অনুমতি অংশের সদস্য ধরণ মূল ফরমে বসে ও লক হয়
      $('permitType').value = info.mtype; $('memberType').value = info.mtype;
      $('memberType').dispatchEvent(new Event('change')); maskField('memberType', false);
    }
    $('nameBn').value = info.name; $('phone').value = info.phone; if (info.father) $('father').value = info.father;
    [['mother', 2], ['dob', 4], ['gender', 8], ['religion', 16]].forEach(function (f) {
      var el = $(f[0]);
      if (info.m & f[1]) {
        el.value = ''; el.dataset.srv = '1';
        if (f[0] === 'religion') el.dispatchEvent(new Event('change'));
        maskField(f[0], false);
      }
      else if (isSrv(f[0])) unmaskField(f[0], true);
    });
    if (!(info.m & 8) && info.gender && !val('gender')) $('gender').value = info.gender;
    if (save) { try { localStorage.setItem('srijon_access_fill', JSON.stringify({ rid: accessId, name: info.name, father: info.father, phone: info.phone, m: info.m, gender: info.gender, religion: info.religion, mtype: info.mtype })); } catch (e) {} }
  }
  function setApproved(on) {
    approved = on;
    $('applySubmit').disabled = !on;
    $('submitHint').hidden = on;
    if (on) $('permitBtn').disabled = true;
    if (on) pStatus('ok-strong', '✔ অনুমোদন পাওয়া গেছে — ফরম পূরণ শেষে এখন “জমা দিন” চাপতে পারেন।');
  }

  function pCapClear() { var s = $('permitStatus'); if (s.classList.contains('error') && /নিরাপত্তা প্রশ্ন আনা/.test(s.textContent)) pStatus('', ''); }
  function loadCaptcha() {
    $('capQ').textContent = '…'; $('capAns').value = ''; capId = '';
    return post({ action: 'captcha' }).then(function (r) {
      if (r && r.ok) { capId = r.cid; $('capQ').textContent = r.q; pCapClear(); }
      else {
        $('capQ').textContent = '?';
        pStatus('error', 'নিরাপত্তা প্রশ্ন আনা যায়নি' + (r && r.error ? ' (সার্ভারের উত্তর: ' + r.error + ')' : '') + '। “নতুন প্রশ্ন” চাপুন; না হলে সংগঠনের প্রশাসককে জানান (ব্যাকএন্ড হালনাগাদ লাগতে পারে)।');
      }
    }).catch(function (e) {
      $('capQ').textContent = '?';
      pStatus('error', 'নিরাপত্তা প্রশ্ন আনা যায়নি (সংযোগ ব্যর্থ)। ইন্টারনেট দেখে “নতুন প্রশ্ন” চাপুন।');
    });
  }

  function stopPoll() { if (pollTimer) { clearTimeout(pollTimer); pollTimer = null; } }
  function poll() {
    stopPoll();
    if (!accessId) return;
    post({ action: 'access_status', rid: accessId }).then(function (r) {
      if (!r || !r.ok) {
        if (r && (r.error === 'not found' || r.error === 'bad id')) { accessId = ''; store(''); pStatus('error', 'অনুরোধটি পাওয়া যায়নি। আবার অনুমতির জন্য পাঠান।'); $('permitBtn').disabled = false; return; }
        throw new Error('status');
      }
      if (r.status === 'approved') { stopPoll(); setApproved(true); return; }
      if (r.status === 'rejected') { stopPoll(); accessId = ''; store(''); setApproved(false); $('permitBtn').disabled = false; pStatus('error', 'দুঃখিত, আপনার অনুরোধ গৃহীত হয়নি। বিস্তারিত জানতে সংগঠনের সাথে যোগাযোগ করুন।'); loadCaptcha(); return; }
      if (r.status === 'expired' || r.status === 'used') { stopPoll(); accessId = ''; store(''); setApproved(false); $('permitBtn').disabled = false; pStatus('error', 'এই অনুমতির মেয়াদ শেষ বা ব্যবহৃত হয়েছে। নতুন করে অনুমতির জন্য পাঠান।'); loadCaptcha(); return; }
      pStatus('info', 'অনুমোদনের অপেক্ষায়… আপনি এই সময়ে নিচের ফরম পূরণ করে রাখতে পারেন। অনুমোদন এলে এখানে জানানো হবে।');
      pollTimer = setTimeout(poll, 6000);
    }).catch(function () { pollTimer = setTimeout(poll, 9000); });
  }

  // আটকে থাকা/পুরনো অনুরোধ বাতিল করে একদম নতুন করে শুরু
  $('permitReset').addEventListener('click', function () {
    if (!window.confirm('বর্তমান অনুরোধ ও অনুমতির তথ্য মুছে নতুন করে শুরু করবেন?')) return;
    stopPoll(); accessId = ''; store('');
    ['memberType', 'nameBn', 'phone', 'father', 'mother', 'dob', 'gender', 'religion'].forEach(function (id) {
      unmaskField(id, true); var el = $(id); if (el) { el.value = ''; if (el.blur) el.blur(); }
    });
    ['permitName', 'permitFather', 'permitPhone'].forEach(function (id) { $(id).value = ''; });
    $('permitType').value = '';
    presetSingle();
    setApproved(false); $('permitBtn').disabled = false; pStatus('', ''); loadCaptcha();
    window.scrollTo({ top: $('permitName').getBoundingClientRect().top + window.pageYOffset - 120, behavior: 'smooth' });
  });

  var PERMIT_ERR = {
    captcha: 'নিরাপত্তা প্রশ্নের উত্তর ঠিক হয়নি। নতুন প্রশ্নের উত্তর দিন।',
    limit_phone: 'এই ফোন নম্বরে আজ অনেকবার অনুরোধ করা হয়েছে। কিছুক্ষণ পর বা কাল চেষ্টা করুন।',
    limit_day: 'আজকের অনুরোধের সীমা শেষ। কাল চেষ্টা করুন বা সংগঠনের সাথে যোগাযোগ করুন।'
  };
  $('capRefresh').addEventListener('click', loadCaptcha);
  $('permitBtn').addEventListener('click', function () {
    var name = val('permitName'), phone = en(val('permitPhone')).replace(/[\s-]/g, '');
    var pfather = val('permitFather'), ptype = val('permitType');
    if (name.length < 2) { pStatus('error', 'আপনার নাম লিখুন।'); $('permitName').focus(); return; }
    if (pfather.length < 2) { pStatus('error', 'পিতার নাম লিখুন।'); $('permitFather').focus(); return; }
    if (phone && !/^\+?\d{7,16}$/.test(phone)) { pStatus('error', 'ফোন নম্বর সঠিক নয়।'); $('permitPhone').focus(); return; }
    if (!ptype) { pStatus('error', 'সদস্য ধরণ নির্বাচন করুন।'); $('permitType').focus(); return; }
    if (!capId || !val('capAns')) { pStatus('error', 'নিরাপত্তা প্রশ্নের উত্তর দিন।'); $('capAns').focus(); return; }
    var btn = $('permitBtn');
    btn.disabled = true; pStatus('info', 'অনুরোধ পাঠানো হচ্ছে…');
    post({ action: 'access_request', name: name, father: pfather, phone: phone, dbRow: dbPick && dbPick.n === name ? dbPick.k : 0, cid: capId, captcha: val('capAns'), website: $('permitWebsite').value }).then(function (r) {
      if (!r || !r.ok) {
        var code = r && r.error;
        pStatus('error', PERMIT_ERR[code] || 'অনুরোধ পাঠানো যায়নি। তথ্য দেখে আবার চেষ্টা করুন।');
        btn.disabled = false; loadCaptcha(); return;
      }
      accessId = r.rid; store(r.rid);
      fillFromPermit({ name: name, father: r.father || pfather, phone: phone, m: r.m || 0, gender: r.gender || '', religion: r.religion || '', mtype: ptype }, true);
      pStatus('info', 'আপনার অনুরোধ পাঠানো হয়েছে। অনুমোদনের অপেক্ষায়… আপনি এই সময়ে নিচের ফরম পূরণ করে রাখতে পারেন।');
      pollTimer = setTimeout(poll, 4000);
    }).catch(function () { pStatus('error', 'ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।'); btn.disabled = false; loadCaptcha(); });
  });

  // ---------- যাচাই ----------
  function fail(id, msg) {
    var el = $(id);
    setStatus('error', msg);
    if (el) { el.focus(); if (el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    return false;
  }

  function validateDonor() {
    if (!val('nameBn')) return fail('nameBn', 'নাম (বাংলায়) লিখুন।');
    if (!/^[\u0980-\u09FF\u200c\u200d\s.\-]+$/.test(val('nameBn'))) return fail('nameBn', 'নাম (বাংলায়) শুধু বাংলা অক্ষরে লিখুন।');
    if (val('nameEn') && !/^[A-Za-z\s.\-']+$/.test(val('nameEn'))) return fail('nameEn', 'নাম (ইংরেজিতে) শুধু ইংরেজি অক্ষরে লিখুন।');
    if (!val('father')) return fail('father', 'পিতার নাম লিখুন।');
    if (val('dob') && new Date(val('dob')) > new Date()) return fail('dob', 'জন্ম তারিখ ভবিষ্যতের হতে পারে না।');
    if (!val('profession')) return fail('profession', 'পেশা নির্বাচন করুন।');
    if (val('profession') === '__other' && !val('professionOther')) return fail('professionOther', 'পেশা লিখুন।');
    var nid = en(val('nid')).replace(/[\s-]/g, '');
    if (nid && !/^(\d{10}|\d{13}|\d{17})$/.test(nid)) return fail('nid', 'এনআইডি নম্বর সঠিক নয় (১০, ১৩ বা ১৭ অঙ্ক)।');
    var phone = en(val('phone')).replace(/[\s-]/g, '');
    if (!phone) return fail('phone', 'ফোন নম্বর লিখুন।');
    if (!/^\+?\d{7,16}$/.test(phone)) return fail('phone', 'ফোন নম্বর সঠিক নয়।');
    var wa = en(val('whatsapp')).replace(/[\s-]/g, '');
    if (wa && !/^\+?\d{7,16}$/.test(wa)) return fail('whatsapp', 'ওয়াটসঅ্যাপ নম্বর সঠিক নয়।');
    if (val('email') && !$('email').checkValidity()) return fail('email', 'ইমেইল ঠিকানা সঠিক নয়।');
    var p = 'cur', t = 'বর্তমান ঠিকানার ';
    if (!val(p + 'Div')) return fail(p + 'Div', t + 'বিভাগ নির্বাচন করুন।');
    if (!val(p + 'Dist')) return fail(p + 'Dist', t + 'জেলা নির্বাচন করুন।');
    if (!val(p + 'Upa')) return fail(p + 'Upa', t + 'উপজেলা/সিটি কর্পোরেশন নির্বাচন করুন।');
    if (!val(p + 'Thana')) return fail(p + 'Thana', t + 'থানা নির্বাচন করুন।');
    if (!$(p + 'UnionWrap').hidden && !val(p + 'Union')) return fail(p + 'Union', t + 'ইউনিয়নের নাম লিখুন।');
    if (!$(p + 'WardWrap').hidden && !pickWard(p)) return fail($(p + 'Ward').hidden ? p + 'WardText' : p + 'Ward', t + 'ওয়ার্ড নির্বাচন করুন।');
    if (!pickVal(p + 'PO')) return fail(val(p + 'PO') === '__other' ? p + 'POOther' : p + 'PO', t + 'পোস্ট অফিস নির্বাচন করুন বা লিখুন।');
    if (!pickVal(p + 'Village')) return fail(val(p + 'Village') === '__other' ? p + 'VillageOther' : p + 'Village', t + 'গ্রাম নির্বাচন করুন বা লিখুন।');
    if (val(p + 'Para') === '__other' && !val(p + 'ParaOther')) return fail(p + 'ParaOther', t + 'পাড়ার নাম লিখুন।');
    if (!$('agree').checked) return fail('agree', 'অঙ্গীকারনামায় টিক চিহ্ন দিন।');
    return true;
  }

  function validateGeneral() {
    if (val('nameBn') && !/^[\u0980-\u09FF\u200c\u200d\s.\-]+$/.test(val('nameBn'))) return fail('nameBn', 'নাম (বাংলায়) শুধু বাংলা অক্ষরে লিখুন।');
    if (val('nameEn') && !/^[A-Za-z\s.\-']+$/.test(val('nameEn'))) return fail('nameEn', 'নাম (ইংরেজিতে) শুধু ইংরেজি অক্ষরে লিখুন।');
    if (val('dob') && new Date(val('dob')) > new Date()) return fail('dob', 'জন্ম তারিখ ভবিষ্যতের হতে পারে না।');
    var nid = en(val('nid')).replace(/[\s-]/g, ''), reg = en(val('birthReg')).replace(/[\s-]/g, '');
    if (nid && !/^(\d{10}|\d{13}|\d{17})$/.test(nid)) return fail('nid', 'এনআইডি নম্বর সঠিক নয় (১০, ১৩ বা ১৭ অঙ্ক)।');
    if (reg && !/^\d{10,20}$/.test(reg)) return fail('birthReg', 'জন্মনিবন্ধন সনদ নম্বর সঠিক নয় (শুধু অঙ্ক)।');
    var phone = en(val('phone')).replace(/[\s-]/g, '');
    if (phone && !/^\+?\d{7,16}$/.test(phone)) return fail('phone', 'ফোন নম্বর সঠিক নয়।');
    var wa = en(val('whatsapp')).replace(/[\s-]/g, '');
    if (wa && !/^\+?\d{7,16}$/.test(wa)) return fail('whatsapp', 'ওয়াটসঅ্যাপ নম্বর সঠিক নয়।');
    if (val('email') && !$('email').checkValidity()) return fail('email', 'ইমেইল ঠিকানা সঠিক নয়।');
    return true;
  }

  function validate() {
    if (DONOR) return validateDonor();
    if (!val('memberType')) return fail('memberType', 'সদস্য ধরণ নির্বাচন করুন।');
    if (val('memberType') === 'general') return validateGeneral();      // সাধারণ সদস্যের কোনো ঘর বাধ্যতামূলক নয়; দিলে শুধু ফরম্যাট যাচাই
    if (!val('nameBn')) return fail('nameBn', 'নাম (বাংলায়) লিখুন।');
    if (!/^[\u0980-\u09FF\u200c\u200d\s.\-]+$/.test(val('nameBn'))) return fail('nameBn', 'নাম (বাংলায়) শুধু বাংলা অক্ষরে লিখুন।');
    if (val('nameEn') && !/^[A-Za-z\s.\-']+$/.test(val('nameEn'))) return fail('nameEn', 'নাম (ইংরেজিতে) শুধু ইংরেজি অক্ষরে লিখুন।');
    if (!isSrv('father') && !val('father')) return fail('father', 'পিতার নাম লিখুন।');
    if (!isSrv('mother') && !val('mother')) return fail('mother', 'মাতার নাম লিখুন।');
    if (!isSrv('dob') && !val('dob')) return fail('dob', 'জন্ম তারিখ নির্বাচন করুন।');
    if (val('dob') && new Date(val('dob')) > new Date()) return fail('dob', 'জন্ম তারিখ ভবিষ্যতের হতে পারে না।');
    if (!isSrv('gender') && !val('gender')) return fail('gender', 'লিঙ্গ নির্বাচন করুন।');
    if (val('education') === '__other' && !val('educationOther')) return fail('educationOther', 'শিক্ষাগত যোগ্যতা লিখুন।');
    if (!val('profession')) return fail('profession', 'পেশা নির্বাচন করুন।');
    if (val('profession') === '__other' && !val('professionOther')) return fail('professionOther', 'পেশা লিখুন।');
    if (!isSrv('religion') && !val('religion')) return fail('religion', 'ধর্ম নির্বাচন করুন।');
    if (val('reference') !== 'none' && !val('refProof')) return fail('refProof', 'সূত্র/সুপারিশ প্রমাণক লিখুন।');
    if (!isSrv('religion') && val('religion') === '__other' && !val('religionOther')) return fail('religionOther', 'ধর্ম লিখুন।');
    var type = val('memberType');
    var nid = en(val('nid')).replace(/[\s-]/g, '');
    var reg = en(val('birthReg')).replace(/[\s-]/g, '');
    if (nid && !/^(\d{10}|\d{13}|\d{17})$/.test(nid)) return fail('nid', 'এনআইডি নম্বর সঠিক নয় (১০, ১৩ বা ১৭ অঙ্ক)।');
    if (reg && !/^\d{10,20}$/.test(reg)) return fail('birthReg', 'জন্মনিবন্ধন সনদ নম্বর সঠিক নয় (শুধু অঙ্ক)।');
    if (type === 'general' && val('reference') !== 'former' && !nid) return fail('nid', 'সাধারণ সদস্যের জন্য এনআইডি নম্বর দেওয়া বাধ্যতামূলক।');
    if (type === 'junior' && !nid && !reg) return fail('nid', 'জুনিয়র সদস্যের জন্য এনআইডি অথবা জন্মনিবন্ধন সনদ নম্বর — যেকোনো একটি দিন।');
    var phone = en(val('phone')).replace(/[\s-]/g, '');
    if (phone && !/^\+?\d{7,16}$/.test(phone)) return fail('phone', 'ফোন নম্বর সঠিক নয়।');
    var wa = en(val('whatsapp')).replace(/[\s-]/g, '');
    if (wa && !/^\+?\d{7,16}$/.test(wa)) return fail('whatsapp', 'ওয়াটসঅ্যাপ নম্বর সঠিক নয়।');
    if (val('email') && !$('email').checkValidity()) return fail('email', 'ইমেইল ঠিকানা সঠিক নয়।');

    var blocks = ['perm'];
    if (form.addrSame.value === 'diff' && !isExpat()) blocks.push('cur');
    for (var i = 0; i < blocks.length; i++) {
      var p = blocks[i], t = p === 'perm' ? 'স্থায়ী ঠিকানার ' : 'বর্তমান ঠিকানার ';
      if (!val(p + 'Div')) return fail(p + 'Div', t + 'বিভাগ নির্বাচন করুন।');
      if (!val(p + 'Dist')) return fail(p + 'Dist', t + 'জেলা নির্বাচন করুন।');
      if (!val(p + 'Upa')) return fail(p + 'Upa', t + 'উপজেলা/সিটি কর্পোরেশন নির্বাচন করুন।');
      if (!val(p + 'Thana')) return fail(p + 'Thana', t + 'থানা নির্বাচন করুন।');
      if (!$(p + 'UnionWrap').hidden && !val(p + 'Union')) return fail(p + 'Union', t + 'ইউনিয়নের নাম লিখুন।');
      if (!$(p + 'WardWrap').hidden && !pickWard(p)) return fail($(p + 'Ward').hidden ? p + 'WardText' : p + 'Ward', t + 'ওয়ার্ড নির্বাচন করুন।');
      if (!pickVal(p + 'PO')) return fail(val(p + 'PO') === '__other' ? p + 'POOther' : p + 'PO', t + 'পোস্ট অফিস নির্বাচন করুন বা লিখুন।');
      if (!pickVal(p + 'Village')) return fail(val(p + 'Village') === '__other' ? p + 'VillageOther' : p + 'Village', t + 'গ্রাম নির্বাচন করুন বা লিখুন।');
      if (val(p + 'Para') === '__other' && !val(p + 'ParaOther')) return fail(p + 'ParaOther', t + 'পাড়ার নাম লিখুন।');
    }
    if (isExpat() && !val('cfCountry')) return fail('cfCountry', 'বর্তমান বসবাসের দেশ নির্বাচন করুন।');
    if (!val('countryType')) return fail('countryType', 'বর্তমান বসবাসরত দেশের নাম নির্বাচন করুন।');
    if (val('countryType') === 'abroad' && !val('country')) return fail('country', 'প্রবাসের দেশ নির্বাচন করুন।');
    if (!photoDataUrl) return fail('photo', 'আপনার ছবি দিন।');
    if (!$('agree').checked) return fail('agree', 'অঙ্গীকারনামায় টিক চিহ্ন দিন।');
    return true;
  }

  // ---------- তথ্য সংগ্রহ ----------
  function pickWard(p) { return $(p + 'Ward').hidden ? val(p + 'WardText') : val(p + 'Ward'); }
  function addr(p) {
    return {
      div: val(p + 'Div'), dist: val(p + 'Dist'), upa: val(p + 'Upa'), thana: val(p + 'Thana'),
      union: $(p + 'UnionWrap').hidden ? '' : val(p + 'Union'),
      ward: $(p + 'WardWrap').hidden ? '' : pickWard(p),
      po: pickVal(p + 'PO'), village: pickVal(p + 'Village'), para: pickVal(p + 'Para')
    };
  }
  function addrText(a) {
    return [a.para && 'পাড়া: ' + a.para, 'গ্রাম: ' + a.village, 'পোস্ট অফিস: ' + a.po,
      a.union && 'ইউনিয়ন: ' + a.union + ' ইউনিয়ন পরিষদ', a.ward && 'ওয়ার্ড: ' + a.ward,
      'থানা: ' + a.thana, a.upa, 'জেলা: ' + a.dist, a.div + ' বিভাগ'].filter(Boolean).join(', ');
  }
  function collectDonor() {
    var cur = addr('cur'), same = form.addrSame.value !== 'diff';
    var perm = same ? cur : addr('perm');
    var dob = val('dob').split('-');
    return {
      memberType: 'donor', memberTypeLabel: TYPE_LABEL.donor, donorKind: val('donorKind'),
      donorKindLabel: val('donorKind') === 'noagaon' ? 'নোয়াগাঁও গ্রামের' : 'অন্য গ্রাম/মহল্লা/এলাকার',
      reference: 'none', referenceLabel: REF_LABEL.none, referenceProof: '', feeText: feeText('donor', 'none'),
      nameBn: val('nameBn'), nameEn: val('nameEn').toUpperCase(), father: val('father'), mother: val('mother'),
      dob: val('dob'), dobText: dob.length === 3 ? bn(dob[2] + '/' + dob[1] + '/' + dob[0]) : '',
      gender: val('gender'), blood: val('blood'),
      education: val('education') === '__other' ? val('educationOther') : val('education'),
      profession: val('profession') === '__other' ? val('professionOther') : val('profession'),
      religion: val('religion') === '__other' ? val('religionOther') : val('religion'),
      nid: en(val('nid')).replace(/[\s-]/g, ''), birthReg: '',
      phone: en(val('phone')).replace(/[\s-]/g, ''), whatsapp: en(val('whatsapp')).replace(/[\s-]/g, ''), email: val('email'),
      perm: perm, addrSame: same, cur: cur, currentText: addrText(cur),
      country: 'বাংলাদেশ', countryType: 'বাংলাদেশ', website: form.website.value, accessId: '',
      dbRow: donorPick && donorPick.n === val('nameBn') && val('donorKind') === 'noagaon' ? donorPick.k : 0
    };
  }
  function collect() {
    if (DONOR) return collectDonor();
    var perm = addr('perm');
    var ex = isExpat(), same = !ex && form.addrSame.value !== 'diff';
    var cur = ex ? foreignAddr() : (same ? perm : addr('cur'));
    var dob = val('dob').split('-');                       // yyyy-mm-dd
    return {
      memberType: val('memberType'),
      memberTypeLabel: TYPE_LABEL[val('memberType')],
      reference: val('reference') || 'none',
      referenceLabel: REF_LABEL[val('reference') || 'none'],
      referenceProof: val('reference') !== 'none' ? val('refProof') : '',
      feeText: feeText(val('memberType'), val('reference')),
      nameBn: val('nameBn'),
      nameEn: val('nameEn').toUpperCase(),
      father: val('father'),
      mother: val('mother'),
      dob: val('dob'),
      dobText: dob.length === 3 ? bn(dob[2] + '/' + dob[1] + '/' + dob[0]) : '',
      gender: val('gender'),
      blood: val('blood'),
      education: val('education') === '__other' ? val('educationOther') : val('education'),
      profession: val('profession') === '__other' ? val('professionOther') : val('profession'),
      religion: val('religion') === '__other' ? val('religionOther') : val('religion'),
      nid: en(val('nid')).replace(/[\s-]/g, ''),
      birthReg: en(val('birthReg')).replace(/[\s-]/g, ''),
      phone: en(val('phone')).replace(/[\s-]/g, ''),
      whatsapp: en(val('whatsapp')).replace(/[\s-]/g, ''),
      email: val('email'),
      perm: perm,
      addrSame: same,
      cur: cur,
      currentText: same ? 'স্থায়ী ঠিকানার অনুরূপ' : (ex ? foreignText(cur) : addrText(cur)),
      country: val('countryType') === 'abroad' ? val('country') : 'বাংলাদেশ',
      countryType: val('countryType') === 'abroad' ? 'প্রবাসী' : 'বাংলাদেশ',
      website: form.website.value,
      accessId: accessId
    };
  }

  // ---------- নেটওয়ার্ক ----------
  function post(payload) {
    var url = DONOR ? CFG.DONOR_URL : CFG.APPS_SCRIPT_URL;      // দাতা সদস্যের জন্য আলাদা স্ক্রিপ্ট
    if (!url) return Promise.reject(new Error('no url'));
    return fetch(url, { method: 'POST', body: JSON.stringify(payload) })
      .then(function (r) { return r.json(); });
  }

  // সার্ভারের সময় ("yyyy-MM-dd HH:mm:ss", ঢাকা) → "16/10/2026, 10:14:58 pm"
  function enStamp(ts) {
    var m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(ts || '');
    var d, mo, y, h, mi, se;
    if (m) { y = m[1]; mo = m[2]; d = m[3]; h = +m[4]; mi = m[5]; se = m[6]; }
    else {
      var n = new Date(); function z(x) { return ('0' + x).slice(-2); }
      y = n.getFullYear(); mo = z(n.getMonth() + 1); d = z(n.getDate()); h = n.getHours(); mi = z(n.getMinutes()); se = z(n.getSeconds());
    }
    var ap = h >= 12 ? 'pm' : 'am', h12 = h % 12 || 12;
    return d + '/' + mo + '/' + y + ', ' + ('0' + h12).slice(-2) + ':' + mi + ':' + se + ' ' + ap;
  }

  function shortBlood(b) { var m = /\(([^)]+)\)/.exec(b || ''); return m ? m[1] : (b || ''); }

  function triggerDownload(url, name) {
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
  }

  // ---------- জমা ----------
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    if (form.website.value) return;                        // হানিপট
    if (!geo) { setStatus('error', 'পেইজ লোড সম্পূর্ণ হয়নি, কিছুক্ষণ পর আবার চেষ্টা করুন।'); return; }
    if (!DONOR && (!approved || !accessId)) { setStatus('error', 'অনুমতি পাওয়ার পর জমা দেওয়া যাবে। উপরে “অনুমতি নিন” অংশ দেখুন।'); return; }
    if (!validate()) return;

    var data = collect();
    var btn = $('applySubmit');
    busy = true; btn.disabled = true;
    setStatus('info', 'আবেদন জমা হচ্ছে… অনুগ্রহ করে অপেক্ষা করুন।');

    var serverInfo;
    post({ action: 'submit', data: data }).then(function (res) {
      if (!res || !res.ok) { var ee = new Error((res && res.error) || 'submit failed'); ee.code = res && res.error; throw ee; }
      serverInfo = res;
      setStatus('info', 'পিডিএফ তৈরি হচ্ছে…');
      var pdfData = {
        formNo: res.formNo, vcode: res.vcode || '', memberNo: MEMBER_PREFIX[data.memberType] || '', feeText: data.feeText, reference: data.reference, discount: false, memberType: data.memberType, referenceLabel: data.referenceLabel, referenceProof: data.referenceProof, countryType: data.countryType,
        nameBn: data.nameBn, nameEn: data.nameEn, father: data.father || (res.prefill && res.prefill.father) || '', mother: data.mother || (res.prefill && res.prefill.mother) || '',
        dobText: data.dobText || (res.prefill && res.prefill.dob ? (function (a) { return bn(a[2] + '/' + a[1] + '/' + a[0]); })(res.prefill.dob.split('-')) : ''), gender: data.gender || (res.prefill && res.prefill.gender) || '', blood: shortBlood(data.blood),
        education: data.education, profession: data.profession, religion: data.religion || (res.prefill && res.prefill.religion) || '',
        nid: data.nid, birthReg: data.birthReg, phone: data.phone, whatsapp: data.whatsapp, email: data.email,
        perm: data.perm, cur: data.cur, currentText: data.currentText, country: data.country,
        photoDataUrl: photoDataUrl, timestampEn: enStamp(res.timestamp)
      };
      pdfData.donorKindLabel = data.donorKindLabel || '';
      return window.SrijonPDF.build(pdfData);
    }).then(function (pdf) {
      var url = URL.createObjectURL(pdf.blob);
      var fname = 'Srijonshil-Application-' + serverInfo.formNo + '.pdf';
      $('successFormNo').textContent = serverInfo.formNo;
      var dl = $('downloadPdf');
      dl.href = url; dl.setAttribute('download', fname);
      form.hidden = true;
      $('permitBox').hidden = true;
      store(''); stopPoll();
      $('applySuccess').hidden = false;
      $('applySuccess').scrollIntoView({ behavior: 'smooth', block: 'start' });
      triggerDownload(url, fname);

      // ড্রাইভে কপি (ব্যর্থ হলে একবার পুনরায় চেষ্টা)
      var payload = { action: 'pdf', formNo: serverInfo.formNo, token: serverInfo.token, memberType: data.memberType, nameEn: data.nameEn, pdf: window.SrijonPDF.toBase64(pdf.bytes) };
      var note = document.createElement('p');
      note.className = 'small muted';
      note.textContent = 'সংগঠনের কাছে পিডিএফ কপি ও ছবি সংরক্ষণ করা হচ্ছে… শেষ না হওয়া পর্যন্ত পেইজটি বন্ধ করবেন না।';
      $('applySuccess').insertBefore(note, $('applySuccess').querySelector('.btn-row'));
      var why = [];
      // সর্বোচ্চ ৩ বার চেষ্টা; "already saved" মানে আগেই সংরক্ষিত — সফল
      function upload(payload, tries) {
        tries = tries || 3;
        return post(payload).then(function (r) {
          if (r && !r.ok && r.error === 'already saved') return true;
          if (!r || !r.ok) throw new Error((r && r.error) || 'empty response');
          return true;
        }).catch(function (e) {
          var m = String(e && e.message || e);
          if (window.console) console.error('upload ' + payload.action + ' failed:', m);
          if (tries > 1) return new Promise(function (ok) { setTimeout(ok, 1500); }).then(function () { return upload(payload, tries - 1); });
          why.push(payload.action + ': ' + m.substring(0, 160));
          return false;
        });
      }
      var guard = function (e) { e.preventDefault(); e.returnValue = ''; return ''; };
      window.addEventListener('beforeunload', guard);       // সংরক্ষণ শেষ হওয়ার আগে পেইজ বন্ধ করলে সতর্কতা
      var photoPayload = photoDataUrl ? { action: 'photo', formNo: serverInfo.formNo, token: serverInfo.token, nameEn: data.nameEn, photo: photoDataUrl.split(',')[1], thumb: photoThumbUrl.split(',')[1] } : null;
      return Promise.all([upload(payload), photoPayload ? upload(photoPayload) : Promise.resolve(true)]).then(function (rs) {
        var okPdf = rs[0], okPhoto = rs[1];
        window.removeEventListener('beforeunload', guard);
        return Promise.resolve().then(function () {
          note.textContent = okPdf && okPhoto ? '✔ পিডিএফ কপি ও ছবি সংগঠনের কাছে সংরক্ষিত হয়েছে।'
            : 'আপনার আবেদন গৃহীত হয়েছে। ' + (okPdf ? '' : 'পিডিএফ কপি ') + (!okPdf && !okPhoto ? 'ও ' : '') + (okPhoto ? '' : 'ছবি ') + 'সংরক্ষণে সমস্যা হয়েছে; আপনার ডাউনলোড করা কপিটি সংগঠনের কার্যালয়ে জমা দিন।';
          if (why.length) {
            var d = document.createElement('p');
            d.className = 'small muted'; d.style.wordBreak = 'break-word';
            d.textContent = 'কারিগরি তথ্য (প্রশাসকের জন্য): ' + why.join(' | ');
            note.parentNode.insertBefore(d, note.nextSibling);
          }
        });
      });
    }).catch(function (err) {
      if (serverInfo) {
        setStatus('error', 'আপনার আবেদন গৃহীত হয়েছে (ফরম নম্বর: ' + serverInfo.formNo + ') কিন্তু পিডিএফ তৈরি করা যায়নি। ফরম নম্বরটি সংরক্ষণ করে সংগঠনের সাথে যোগাযোগ করুন।');
      } else {
        if (err && err.code === 'permission') {
          approved = false; accessId = ''; store(''); setApproved(false); $('permitBtn').disabled = false; loadCaptcha();
          setStatus('error', 'আপনার অনুমতি পাওয়া যায়নি বা মেয়াদ শেষ হয়েছে। উপরে নতুন করে অনুমতি নিন; আপনার পূরণ করা ফরম অক্ষত আছে।');
          pStatus('error', 'অনুমতির মেয়াদ শেষ বা ব্যবহৃত। নতুন করে অনুমতির জন্য পাঠান।');
        } else if (err && err.code === 'limit') {
          setStatus('error', 'এই ফোন নম্বর বা আজকের জন্য জমার সীমা শেষ। কিছুক্ষণ পর আবার চেষ্টা করুন বা সংগঠনের সাথে যোগাযোগ করুন।');
        } else if (err && err.code === 'duplicate') {
          setStatus('error', 'এই সদস্য ধরণে একই এনআইডি/জন্মনিবন্ধন নম্বর দিয়ে ইতোমধ্যে আবেদন করা হয়েছে। অন্য সদস্য ধরণে আবেদন করা যাবে। প্রয়োজনে সংগঠনের সাথে যোগাযোগ করুন।');
        } else setStatus('error', 'দুঃখিত, আবেদন জমা হয়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।' + (err && err.message && /[a-z]/i.test(err.message) ? '' : ' ' + (err.message || '')));
      }
    }).then(function () {
      busy = false; btn.disabled = !(approved || DONOR);
    });
  });

  // সার্ভার "ঘুমিয়ে" থাকলে প্রথম সাজেশন ধীর হয় — পেইজ খোলামাত্র একটি হালকা অনুরোধে আগেই জাগিয়ে রাখা (ফলাফল ব্যবহার হয় না)
  try { post({ action: 'suggest', q: 'ম' }).catch(function () {}); } catch (e) {}
  // শুরু: ক্যাপচা লোড, আগের অনুরোধ থাকলে চালিয়ে যাওয়া
  if (!DONOR) loadCaptcha();
  // দাতা ফরমে সদস্য ধরণের একটিই বিকল্প থাকে — নিজে থেকে বাছাই হয়ে যায়
  function presetSingle() {
    ['permitType', 'memberType'].forEach(function (id) {
      var el = $(id), o = el && [].filter.call(el.options, function (x) { return x.value; });
      if (o && o.length === 1 && el.options.length === 1) { el.value = o[0].value; if (id === 'memberType') el.dispatchEvent(new Event('change')); }
    });
  }
  presetSingle();
  if (DONOR) { $('applySubmit').disabled = false; $('submitHint').hidden = false; }
  else {
  accessId = stored(); store(accessId);
  try {
    var sv = JSON.parse(localStorage.getItem('srijon_access_fill') || 'null');
    if (sv && sv.rid && sv.rid === accessId) fillFromPermit(sv, false);
  } catch (e) {}
  if (accessId) { $('permitBtn').disabled = true; pStatus('info', 'আপনার আগের অনুরোধের অবস্থা দেখা হচ্ছে…'); poll(); }
  }

  loadGeo().catch(function () {
    setStatus('error', 'ঠিকানার তালিকা লোড করা যায়নি। পেইজটি রিফ্রেশ করুন।');
  });
})();
