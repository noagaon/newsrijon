/* বিজয় দিবসের ফটোকার্ড — সংগঠনের নির্ধারিত ডিজাইনের উপর নাম ও ছবি বসে; সবই ব্রাউজারে আঁকা, কিছুই সার্ভারে যায় না */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var cv = $('cvVictory'); if (!cv) return;
  var K = 2, TW = 681, TH = 985;        // টেমপ্লেটের আকার ও বড় করার মাত্রা
  cv.width = TW * K; cv.height = TH * K;
  var ctx = cv.getContext('2d');
  var F = '"Noto Serif Bengali","Noto Sans Bengali","Hind Siliguri","Kalpurush","Nikosh","SolaimanLipi","Siyam Rupali","Vrinda",serif';
  var S = '"Noto Sans Bengali","Hind Siliguri","Kalpurush","Nikosh","SolaimanLipi","Siyam Rupali","Vrinda",sans-serif';
  var tpl = null, photo = null, qr = null, timer = null;
  var CX = 500, CY = 572;      // ছবির গোল ফ্রেম (টেমপ্লেটের মাপে)
  var NX = 340, NY = 880, OY = 949;     // নাম ও সংগঠনের নামের কেন্দ্র (মাঝে যথেষ্ট ফাঁক)

  function load(src) { return new Promise(function (r) { var i = new Image(); i.onload = function () { r(i); }; i.onerror = function () { r(null); }; i.src = src; }); }
  function status(c, m) { var s = $('vStatus'); s.className = 'status' + (c ? ' ' + c : ''); s.textContent = m || ''; }
  function fonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var t = 'অআকখগঘ০১২৩৪৫৬৭৮৯', l = [];
    ['600', '700', '800'].forEach(function (w) { l.push(document.fonts.load(w + ' 20px "Noto Serif Bengali"', t)); l.push(document.fonts.load(w + ' 20px "Noto Sans Bengali"', t)); });
    return Promise.all(l).catch(function () {});
  }
  function text(t, x, y, w, sz, color, fam, align, maxW) {
    ctx.font = w + ' ' + sz + 'px ' + (fam || F);
    while (maxW && ctx.measureText(t).width > maxW && sz > 12) { sz -= 1; ctx.font = w + ' ' + sz + 'px ' + (fam || F); }
    ctx.fillStyle = color; ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y);
  }
  function draw() {
    var name = ($('vName').value || '').trim();
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, TW, TH);
    if (tpl) ctx.drawImage(tpl, 0, 0, TW, TH);
    // ছবির ফ্রেম: লম্বাটে, গোলাকার কোণার আয়তক্ষেত্র; চারপাশে হালকা নীল স্তর
    var HW = 120, HH = 160, RR = 38;
    function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
    [[46, 'rgba(120,180,235,.16)'], [28, 'rgba(100,168,232,.26)'], [12, 'rgba(255,255,255,.96)']].forEach(function (c) { ctx.fillStyle = c[1]; rr(CX - HW - c[0], CY - HH - c[0], 2 * (HW + c[0]), 2 * (HH + c[0]), RR + c[0]); ctx.fill(); });
    ctx.save(); rr(CX - HW, CY - HH, 2 * HW, 2 * HH, RR); ctx.clip();
    ctx.fillStyle = '#e3eee8'; ctx.fillRect(CX - HW, CY - HH, 2 * HW, 2 * HH);
    if (photo) {
      var zoom = parseFloat($('vZoom').value) || 1, px = parseFloat($('vPx').value) / 100, py = parseFloat($('vPy').value) / 100;
      var sc = Math.max(2 * HW / photo.width, 2 * HH / photo.height) * zoom, w = photo.width * sc, h = photo.height * sc;
      ctx.drawImage(photo, CX - w / 2 + px * HW, CY - h / 2 + py * HH, w, h);
    } else {
      ctx.fillStyle = '#b4cbbd'; ctx.beginPath(); ctx.arc(CX, CY - HH * .15, HW * .32, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(CX, CY + HH * .5, HW * .66, HH * .3, 0, 0, 7); ctx.fill();
      text('ছবি দিন', CX, CY + HH * .72, 700, 22, '#4f6b5c', S, 'center');
    }
    ctx.restore();
    ctx.strokeStyle = '#137747'; ctx.lineWidth = 4; rr(CX - HW - 2, CY - HH - 2, 2 * HW + 4, 2 * HH + 4, RR + 2); ctx.stroke();
    if (name) text(name, NX, NY, 700, 40, '#137747', F, 'center', 430);
    // কিউআর: স্ক্যান করলে সরাসরি এই ফটোকার্ড বানানোর পেজে আসবে
    if (qr) {
      ctx.fillStyle = '#fff'; ctx.fillRect(583, 800, 84, 84); ctx.drawImage(qr, 585, 802, 80, 80);
      text('স্ক্যান করে', 625, 896, 700, 12, '#137747', S, 'center'); text('আপনিও বানান', 625, 911, 700, 12, '#137747', S, 'center');
    }
    text('সৃজনশীল তরুণ সংঘ', NX, OY, 700, 54, '#111', F, 'center', 505);
  }
  // ছবি না থাকলে ফ্রেমে (বিশেষত "ছবি দিন" লেখায়) ট্যাপ করলেই ছবি বাছাই খুলবে
  cv.style.cursor = 'pointer';
  cv.addEventListener('click', function (e) {
    if (photo) return;
    var r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * TW, y = (e.clientY - r.top) / r.height * TH;
    if (Math.abs(x - CX) < 125 && Math.abs(y - CY) < 165) $('vPhoto').click();
  });
  function schedule() { clearTimeout(timer); timer = setTimeout(draw, 80); }

  ['vName', 'vZoom', 'vPx', 'vPy'].forEach(function (id) { $(id).addEventListener('input', schedule); });
  $('vPhoto').addEventListener('change', function () {
    var f = this.files && this.files[0]; if (!f) return;
    if (!/^image\//.test(f.type)) { status('error', 'দয়া করে ছবির ফাইল দিন।'); return; }
    var im = new Image();
    im.onload = function () { photo = im; status('', ''); schedule(); };
    im.onerror = function () { status('error', 'ছবিটি পড়া যায়নি, অন্য ছবি দিন।'); };
    im.src = URL.createObjectURL(f);
  });
  var LINK = 'https://noagaon.github.io/srijonshil2011.com/pages/victory-card.html';
  var CAP = 'মহান বিজয় দিবসের শুভেচ্ছা! 🇧🇩\nআপনিও নিজের ছবি ও নাম দিয়ে ফটোকার্ড বানান: ' + LINK;
  $('vCopy').addEventListener('click', function () {
    function ok() { status('success', 'ক্যাপশন কপি হয়েছে। ফেসবুক পোস্টে পেস্ট করুন — লিংকে ট্যাপ করলেই সবাই সরাসরি কার্ড বানানোর পেজে আসবে।'); }
    function bad() { status('error', 'কপি করা যায়নি। এই লেখাটি নিজে কপি করুন: ' + CAP); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(CAP).then(ok, bad); else bad();
  });
  function fname() { return 'Victory-Day-' + (($('vName').value || 'card').trim().replace(/[^\wঀ-৿]+/g, '-').slice(0, 30) || 'card') + '.png'; }
  $('vPng').addEventListener('click', function () {
    draw(); cv.toBlob(function (b) {
      var a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = fname(); document.body.appendChild(a); a.click();
      setTimeout(function () { a.remove(); URL.revokeObjectURL(u); }, 4000);
    }, 'image/png');
  });
  $('vShare').addEventListener('click', function () {
    draw(); cv.toBlob(function (b) {
      var file = new File([b], fname(), { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], title: 'মহান বিজয় দিবসের শুভেচ্ছা', text: CAP }).catch(function () {});
      else status('error', 'এই ব্রাউজারে সরাসরি শেয়ার সম্ভব নয়; কার্ড ডাউনলোড করে "ক্যাপশন কপি" চেপে পোস্টে পেস্ট করুন।');
    }, 'image/png');
  });
  Promise.all([load('../assets/img/victory-template-v2.jpg'), load('../assets/img/victory-qr.png'), fonts()]).then(function (r) { tpl = r[0]; qr = r[1]; draw(); });
  draw();
})();
