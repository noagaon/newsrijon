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
  var tpl = null, photo = null, timer = null;
  var CX = 500, CY = 578, R = 122;      // ছবির গোল ফ্রেম (টেমপ্লেটের মাপে)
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
    var name = ($('vName').value || '').trim() || 'আপনার নাম';
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, TW, TH);
    if (tpl) ctx.drawImage(tpl, 0, 0, TW, TH);
    // ছবির চারপাশের হালকা নীল বৃত্ত
    [[R + 46, 'rgba(120,180,235,.16)'], [R + 28, 'rgba(100,168,232,.26)'], [R + 12, 'rgba(255,255,255,.96)']].forEach(function (c) { ctx.fillStyle = c[1]; ctx.beginPath(); ctx.arc(CX, CY, c[0], 0, 7); ctx.fill(); });
    ctx.save(); ctx.beginPath(); ctx.arc(CX, CY, R, 0, 7); ctx.clip();
    ctx.fillStyle = '#e3eee8'; ctx.fillRect(CX - R, CY - R, 2 * R, 2 * R);
    if (photo) {
      var zoom = parseFloat($('vZoom').value) || 1, px = parseFloat($('vPx').value) / 100, py = parseFloat($('vPy').value) / 100;
      var sc = Math.max(2 * R / photo.width, 2 * R / photo.height) * zoom, w = photo.width * sc, h = photo.height * sc;
      ctx.drawImage(photo, CX - w / 2 + px * R, CY - h / 2 + py * R, w, h);
    } else {
      ctx.fillStyle = '#b4cbbd'; ctx.beginPath(); ctx.arc(CX, CY - R * .2, R * .3, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(CX, CY + R * .62, R * .62, R * .46, 0, 0, 7); ctx.fill();
      text('ছবি দিন', CX, CY + R * .8, 700, 22, '#4f6b5c', S, 'center');
    }
    ctx.restore();
    ctx.strokeStyle = '#137747'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(CX, CY, R + 2, 0, 7); ctx.stroke();
    text(name, NX, NY, 700, 40, '#137747', F, 'center', 430);
    text('সৃজনশীল তরুণ সংঘ', NX, OY, 700, 54, '#111', F, 'center', 505);
  }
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
      if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], title: 'মহান বিজয় দিবসের শুভেচ্ছা' }).catch(function () {});
      else status('error', 'এই ব্রাউজারে সরাসরি শেয়ার সম্ভব নয়; কার্ড ডাউনলোড করে শেয়ার করুন।');
    }, 'image/png');
  });
  Promise.all([load('../assets/img/victory-template-v2.jpg'), fonts()]).then(function (r) { tpl = r[0]; draw(); });
  draw();
})();
