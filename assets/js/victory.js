/* বিজয় দিবসের ফটোকার্ড — নাম ও ছবি দিয়ে ব্রাউজারেই ক্যানভাসে আঁকা; কিছুই সার্ভারে যায় না */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var cv = $('cvVictory'); if (!cv) return;
  var W = cv.width, H = cv.height, ctx = cv.getContext('2d');
  var F = '"Noto Serif Bengali","Noto Sans Bengali","Hind Siliguri","Kalpurush","Nikosh","SolaimanLipi","Siyam Rupali","Vrinda",serif';
  var S = '"Noto Sans Bengali","Hind Siliguri","Kalpurush","Nikosh","SolaimanLipi","Siyam Rupali","Vrinda",sans-serif';
  var RED = '#d62828', GREEN = '#0a6b3a', DG = '#0b3d24';
  var logo = null, photo = null, timer = null;

  function load(src) { return new Promise(function (r) { var i = new Image(); i.onload = function () { r(i); }; i.onerror = function () { r(null); }; i.src = src; }); }
  function status(c, m) { var s = $('vStatus'); s.className = 'status' + (c ? ' ' + c : ''); s.textContent = m || ''; }
  function fonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var t = 'অআকখগঘ০১২৩৪৫৬৭৮৯', l = [];
    ['500', '700', '800'].forEach(function (w) { l.push(document.fonts.load(w + ' 20px "Noto Serif Bengali"', t)); l.push(document.fonts.load(w + ' 20px "Noto Sans Bengali"', t)); });
    return Promise.all(l).catch(function () {});
  }
  function text(t, x, y, w, sz, color, fam, align, maxW) {
    ctx.font = w + ' ' + sz + 'px ' + (fam || F);
    while (maxW && ctx.measureText(t).width > maxW && sz > 16) { sz -= 1; ctx.font = w + ' ' + sz + 'px ' + (fam || F); }
    ctx.fillStyle = color; ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle'; ctx.fillText(t, x, y);
  }
  function leaf(x, y, len, ang, c1, c2) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    var g = ctx.createLinearGradient(0, 0, len, 0); g.addColorStop(0, c1); g.addColorStop(1, c2);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * .45, -len * .32, len, 0); ctx.quadraticCurveTo(len * .45, len * .32, 0, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(len * .05, 0); ctx.lineTo(len * .9, 0); ctx.stroke(); ctx.restore();
  }
  function corner(x, y, flip) {      // কোণার পাতা
    var s = flip ? -1 : 1;
    [[0, 0, 300, .35], [0, 0, 260, .85], [10, 30, 230, 1.25], [40, 0, 220, .05], [0, 80, 200, 1.5]].forEach(function (a, i) {
      var ang = a[3]; if (flip) ang = Math.PI - ang;
      leaf(x + s * a[0], y + a[1], a[2], ang, i % 2 ? '#8bd17c' : '#3f9e4a', i % 2 ? '#d9f2cf' : '#9bdc86');
    });
  }
  function drawPhoto(cx, cy, r) {
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
    ctx.fillStyle = '#e8f1ec'; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r);
    if (photo) {
      var zoom = parseFloat($('vZoom').value) || 1, px = parseFloat($('vPx').value) / 100, py = parseFloat($('vPy').value) / 100;
      var sc = Math.max(2 * r / photo.width, 2 * r / photo.height) * zoom, w = photo.width * sc, h = photo.height * sc;
      ctx.drawImage(photo, cx - w / 2 + px * r, cy - h / 2 + py * r, w, h);
    } else {
      ctx.fillStyle = '#b8cfc3'; ctx.beginPath(); ctx.arc(cx, cy - r * .18, r * .3, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx, cy + r * .62, r * .62, r * .48, 0, 0, 7); ctx.fill();
      text('ছবি দিন', cx, cy + r * .78, 700, 44, '#5d7a6b', S, 'center');
    }
    ctx.restore();
  }

  function draw() {
    var name = ($('vName').value || '').trim() || 'আপনার নাম';
    ctx.clearRect(0, 0, W, H);
    var bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#eef8f2'); bg.addColorStop(.5, '#ffffff'); bg.addColorStop(1, '#f1faf4');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    [[W * .85, 640, 330, 'rgba(120,190,240,.16)'], [W * .1, 1180, 300, 'rgba(120,200,150,.14)']].forEach(function (c) {
      var g = ctx.createRadialGradient(c[0], c[1], 10, c[0], c[1], c[2]); g.addColorStop(0, c[3]); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    });
    corner(0, 0, false); corner(W, 0, true);
    text('বিসমিল্লাহির রাহমানির রাহীম', W / 2, 56, 600, 32, '#333', F, 'center', 700);

    // শ্রদ্ধার অংশ: লাল সূর্য ও সবুজ প্রান্তর
    ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(520, 200, 46, 0, 7); ctx.fill();
    var hill = ctx.createLinearGradient(0, 230, 0, 470); hill.addColorStop(0, '#7cc576'); hill.addColorStop(1, '#2f8f4e');
    ctx.fillStyle = hill; ctx.beginPath(); ctx.moveTo(360, 470); ctx.quadraticCurveTo(480, 250, 640, 300); ctx.quadraticCurveTo(760, 330, 800, 470); ctx.closePath(); ctx.fill();
    [[450, 380, 26], [520, 350, 30], [600, 385, 24], [690, 400, 22], [560, 420, 20]].forEach(function (t) { ctx.fillStyle = '#1f7a40'; ctx.beginPath(); ctx.arc(t[0], t[1], t[2], 0, 7); ctx.fill(); ctx.fillStyle = '#6b4a2b'; ctx.fillRect(t[0] - 3, t[1] + t[2] - 4, 6, 18); });
    if (logo) { var lh = 240, lw = lh * logo.width / logo.height; ctx.drawImage(logo, 800 + (250 - lw) / 2, 250, lw, lh); }
    [['১৯৭১ সালের', RED], ['মহান মুক্তিযুদ্ধে', '#1f3f9a'], ['সকল শহীদদের প্রতি', GREEN], ['আমাদের বিনম্র শ্রদ্ধা', '#7a2a8a']].forEach(function (l, i) {
      text(l[0], 190, 300 + i * 54, 800, 40, l[1], F, 'center', 330);
    });

    // শিরোনাম
    text('১৬', 60, 640, 800, 250, RED, F, 'left');
    text('ডিসেম্বর', 330, 560, 700, 72, DG, F, 'left', 300);
    text('মহান', 330, 660, 800, 100, GREEN, F, 'left', 260);
    text('বিজয় দিবস', 60, 840, 800, 150, RED, F, 'left', 490);

    // ছবি ও রিং
    var cx = 840, cy = 900, r = 205;
    [[r + 95, 'rgba(100,170,230,.18)'], [r + 55, 'rgba(100,170,230,.28)'], [r + 22, 'rgba(255,255,255,.95)']].forEach(function (c) { ctx.fillStyle = c[1]; ctx.beginPath(); ctx.arc(cx, cy, c[0], 0, 7); ctx.fill(); });
    drawPhoto(cx, cy, r);
    ctx.strokeStyle = GREEN; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(cx, cy, r + 4, 0, 7); ctx.stroke();

    text('উপলক্ষে আপনাদের সবাইকে জানাই', 60, 1060, 600, 42, '#222', S, 'left', 520);
    text('মহান বিজয় দিবসের', 60, 1120, 700, 48, '#222', F, 'left', 520);
    text('শুভেচ্ছা ও অভিনন্দন', W / 2, 1260, 800, 130, RED, F, 'center', 960);

    // নিচের সবুজ রেখা, নাম ও সংগঠন
    ctx.strokeStyle = '#4caf50'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(120, 1360); ctx.quadraticCurveTo(W / 2, 1310, W - 120, 1360); ctx.stroke();
    text(name, W / 2, 1405, 800, 76, GREEN, F, 'center', 900);
    text('সৃজনশীল তরুণ সংঘ', W / 2, 1488, 800, 104, '#111', F, 'center', 980);
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(draw, 80); }

  ['vName', 'vZoom', 'vPx', 'vPy'].forEach(function (id) { $(id).addEventListener('input', schedule); });
  $('vPhoto').addEventListener('change', function () {
    var f = this.files && this.files[0]; if (!f) return;
    if (!/^image\//.test(f.type)) { status('error', 'দয়া করে ছবির ফাইল দিন।'); return; }
    var im = new Image(), u = URL.createObjectURL(f);
    im.onload = function () { photo = im; status('', ''); schedule(); };
    im.onerror = function () { status('error', 'ছবিটি পড়া যায়নি, অন্য ছবি দিন।'); };
    im.src = u;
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
  Promise.all([load('../assets/img/logo.webp'), fonts()]).then(function (r) { logo = r[0]; draw(); });
  draw();
})();
