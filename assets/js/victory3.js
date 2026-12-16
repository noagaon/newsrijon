/* বিজয় দিবস ফটোকার্ড-৩ — ছবি ফ্রেমে বসে (ব্যাকগ্রাউন্ড মোছা লাগে না); সবই ব্রাউজারে, কিছুই সার্ভারে যায় না */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var cv = $('cvVictory3'); if (!cv) return;
  var ctx = cv.getContext('2d'), W = cv.width, H = cv.height, tpl = null, qr = null, photo = null, timer = null;
  var S = '"Noto Sans Bengali","Hind Siliguri","Kalpurush","Nikosh","SolaimanLipi","Siyam Rupali","Vrinda",sans-serif';
  var LINK = 'https://noagaon.github.io/srijonshil2011.com/pages/victory-card-3.html';
  var CAP = 'মহান বিজয় দিবসের শুভেচ্ছা! 🇧🇩\nআপনিও নিজের ছবি দিয়ে ফটোকার্ড বানান: ' + LINK;
  var CX = W * 0.5, CY = H * 0.6;
  var SHAPES = { round: [175, 175], square: [165, 165], tall: [140, 190] };   // অর্ধ-প্রস্থ, অর্ধ-উচ্চতা

  function status(c, m) { var s = $('v3Status'); s.className = 'status' + (c ? ' ' + c : ''); s.textContent = m || ''; }
  function path(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function frame(hw, hh, grow) {
    var shape = $('v3Shape').value, g = grow || 0;
    if (shape === 'round') { ctx.beginPath(); ctx.arc(CX, CY, hw + g, 0, 7); }
    else path(CX - hw - g, CY - hh - g, 2 * (hw + g), 2 * (hh + g), 30 + g);
  }
  function text(t, x, y, sz, align) {
    ctx.font = '700 ' + sz + 'px ' + S; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillText(t, x + 2, y + 2); ctx.fillStyle = '#fff'; ctx.fillText(t, x, y);
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    if (tpl) ctx.drawImage(tpl, 0, 0, W, H);
    var d = SHAPES[$('v3Shape').value], hw = d[0], hh = d[1];
    // ফ্রেমের বাইরের সাদা ও সবুজ বর্ডার, ছায়া
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#fff'; frame(hw, hh, 12); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#137747'; frame(hw, hh, 6); ctx.fill();
    ctx.fillStyle = '#fff'; frame(hw, hh, 2); ctx.fill();
    ctx.save(); frame(hw, hh, 0); ctx.clip();
    ctx.fillStyle = '#dfeae3'; ctx.fillRect(CX - hw, CY - hh, 2 * hw, 2 * hh);
    if (photo) {
      var zoom = Number($('v3Zoom').value) / 100, px = Number($('v3Px').value) / 100, py = Number($('v3Py').value) / 100;
      var sc = Math.max(2 * hw / photo.width, 2 * hh / photo.height) * zoom, w = photo.width * sc, h = photo.height * sc;
      var mx = Math.max(0, (w - 2 * hw) / 2), my = Math.max(0, (h - 2 * hh) / 2);
      ctx.drawImage(photo, CX - w / 2 + px * mx, CY - h / 2 + py * my, w, h);
    } else {
      ctx.fillStyle = '#b4cbbd'; ctx.beginPath(); ctx.arc(CX, CY - hh * .2, hw * .3, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(CX, CY + hh * .62, hw * .62, hh * .36, 0, 0, 7); ctx.fill();
      ctx.font = '700 30px ' + S; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#3f5f4e'; ctx.fillText('📷 ছবি দিন', CX, CY + hh * .72);
    }
    ctx.restore();
    // নিচের সবুজ ব্যান্ড ও লোগো সবসময় উপরে
    if (tpl) ctx.drawImage(tpl, 0, H * 0.89, W, H * 0.11, 0, H * 0.89, W, H * 0.11);
    if (qr) {
      ctx.fillStyle = '#fff'; ctx.fillRect(20, 930, 92, 92); ctx.drawImage(qr, 23, 933, 86, 86);
      ctx.font = '700 17px ' + S; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
      ctx.fillText('স্ক্যান করে', 120, 962); ctx.fillText('আপনিও বানান', 120, 986);
    }
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(draw, 40); }
  ['v3Shape', 'v3Zoom', 'v3Px', 'v3Py'].forEach(function (id) { $(id).addEventListener('input', schedule); });
  $('v3Zoom').addEventListener('input', function () { $('v3ZoomVal').textContent = this.value + '%'; });

  $('v3Photo').addEventListener('change', function () {
    var f = this.files && this.files[0]; if (!f) return;
    if (!/^image\//.test(f.type)) { status('error', 'দয়া করে ছবির ফাইল দিন।'); return; }
    var im = new Image();
    im.onload = function () { photo = im; status('success', 'ছবি যুক্ত হয়েছে! আকৃতি, আকার ও অবস্থান ঠিক করে ডাউনলোড করুন।'); schedule(); };
    im.onerror = function () { status('error', 'ছবিটি পড়া যায়নি, অন্য ছবি দিন।'); };
    im.src = URL.createObjectURL(f);
  });
  // ছবি না থাকলে ফ্রেমে ("ছবি দিন" লেখায়) ট্যাপ করলে ছবি বাছাই খোলে
  cv.style.cursor = 'pointer';
  cv.addEventListener('click', function (e) {
    if (photo) return;
    var r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H, d = SHAPES[$('v3Shape').value];
    if (Math.abs(x - CX) < d[0] + 12 && Math.abs(y - CY) < d[1] + 12) $('v3Photo').click();
  });
  $('v3Copy').addEventListener('click', function () {
    function ok() { status('success', 'ক্যাপশন কপি হয়েছে। ফেসবুক পোস্টে পেস্ট করুন — লিংকে ট্যাপ করলেই সবাই সরাসরি কার্ড বানানোর পেজে আসবে।'); }
    function bad() { status('error', 'কপি করা যায়নি। এই লেখাটি নিজে কপি করুন: ' + CAP); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(CAP).then(ok, bad); else bad();
  });
  function toBlob(cb) { draw(); cv.toBlob(cb, 'image/png'); }
  $('v3Png').addEventListener('click', function () {
    toBlob(function (b) { var a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = 'Victory-Day-Photocard-3.png'; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(u); }, 4000); });
  });
  $('v3Share').addEventListener('click', function () {
    toBlob(function (b) {
      var file = new File([b], 'Victory-Day-Photocard-3.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], title: 'মহান বিজয় দিবসের শুভেচ্ছা', text: CAP }).catch(function () {});
      else status('error', 'এই ব্রাউজারে সরাসরি শেয়ার সম্ভব নয়; কার্ড ডাউনলোড করে "ক্যাপশন কপি" চেপে পোস্টে পেস্ট করুন।');
    });
  });
  var q = new Image(); q.onload = function () { qr = q; draw(); }; q.src = '../assets/img/victory3-qr.png';
  var t = new Image(); t.onload = function () { tpl = t; draw(); }; t.src = '../assets/img/victory3-template.jpg';
  draw();
})();
