/* বিজয় দিবস ফটোকার্ড-২ — ছবির ব্যাকগ্রাউন্ড মুছে পোস্টারে বসায়; সবই ব্রাউজারে, কিছুই সার্ভারে যায় না */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var cv = $('cvVictory2'); if (!cv) return;
  var ctx = cv.getContext('2d'), tpl = null, cut = null, qr = null, busy = false;
  var S = '"Noto Sans Bengali","Hind Siliguri","Kalpurush","Nikosh","SolaimanLipi","Siyam Rupali","Vrinda",sans-serif';
  var LINK = 'https://noagaon.github.io/srijonshil2011.com/pages/victory-card-2.html';
  var CAP = 'মহান বিজয় দিবসের শুভেচ্ছা! 🇧🇩\nআপনিও নিজের ছবি দিয়ে ফটোকার্ড বানান: ' + LINK;
  var LIB = 'https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.5.5/+esm';

  function status(c, m) { var s = $('v2Status'); s.className = 'status' + (c ? ' ' + c : ''); s.textContent = m || ''; }
  function draw() {
    var W = cv.width, H = cv.height;
    ctx.clearRect(0, 0, W, H);
    if (tpl) ctx.drawImage(tpl, 0, 0, W, H);
    if (!cut) {
      // ছবি না থাকলে "ছবি দিন" — এতে ট্যাপ করলেই ছবি বাছাই খুলবে
      ctx.save(); ctx.globalAlpha = .55; ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(W * .47, H * .56, W * .07, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(W * .47, H * .56 + W * .19, W * .15, W * .1, 0, Math.PI, 0); ctx.fill(); ctx.restore();
      ctx.font = '700 ' + Math.round(W * .05) + 'px ' + S; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillText(busy ? 'অপেক্ষা করুন…' : '📷 ছবি দিন', W * .47 + 2, H * .72 + 2);
      ctx.fillStyle = '#fff'; ctx.fillText(busy ? 'অপেক্ষা করুন…' : '📷 ছবি দিন', W * .47, H * .72);
    }
    if (cut) {
      var sc = Number($('v2Scale').value) / 100, dw = W * 0.46 * sc, dh = dw * cut.naturalHeight / cut.naturalWidth;
      var x = W * 0.24 + (W * 0.46 - dw) / 2 + Number($('v2X').value) / 100 * W;
      var y = H * 0.89 - dh + Number($('v2Y').value) / 100 * H;
      ctx.drawImage(cut, x, y, dw, dh);
      // নিচের সবুজ ব্যান্ড ও লোগো ছবির উপরে থাকে — টেমপ্লেটের নিচের অংশ আবার আঁকা
      ctx.drawImage(tpl, 0, H * 0.89, W, H * 0.11, 0, H * 0.89, W, H * 0.11);
    }
    // কিউআর: স্ক্যান করলে সরাসরি এই কার্ড বানানোর পেজে আসবে
    if (qr) {
      ctx.fillStyle = '#fff'; ctx.fillRect(20, 930, 92, 92); ctx.drawImage(qr, 23, 933, 86, 86);
      ctx.font = '700 17px ' + S; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
      ctx.fillText('স্ক্যান করে', 120, 962); ctx.fillText('আপনিও বানান', 120, 986);
    }
  }
  $('v2Scale').addEventListener('input', function () { $('v2ScaleVal').textContent = this.value + '%'; draw(); });
  ['v2X', 'v2Y'].forEach(function (id) { $(id).addEventListener('input', draw); });

  $('v2Photo').addEventListener('change', function () {
    var f = this.files && this.files[0]; if (!f || busy) return;
    if (!/^image\//.test(f.type)) { status('error', 'দয়া করে ছবির ফাইল দিন।'); return; }
    busy = true; draw(); $('v2Png').disabled = $('v2Share').disabled = true;
    status('', 'ছবির ব্যাকগ্রাউন্ড মুছছি… ধীর নেটওয়ার্কে একটু সময় লাগবে, অপেক্ষা করুন।');
    import(LIB).then(function (m) { return m.removeBackground(f); }).then(function (blob) {
      var im = new Image(), u = URL.createObjectURL(blob);
      im.onload = function () { cut = im; busy = false; cv.style.cursor = 'grab'; cv.style.touchAction = 'none'; draw(); $('v2Png').disabled = $('v2Share').disabled = false; status('success', 'ছবি যুক্ত হয়েছে! আকার ও অবস্থান ঠিক করে ডাউনলোড করুন।'); };
      im.src = u;
    }).catch(function (e) {
      console.error(e); busy = false; draw();
      status('error', 'ব্যাকগ্রাউন্ড মুছতে সমস্যা হয়েছে (ইন্টারনেট সংযোগ বা ছবি দেখুন)। পরিষ্কার আলোয় তোলা অন্য ছবি দিয়ে আবার চেষ্টা করুন।');
    });
  });
  // "ছবি দিন" লেখায় ট্যাপ/ক্লিক করলে ছবি বাছাই
  cv.style.cursor = 'pointer'; cv.style.touchAction = 'pan-y';
  cv.addEventListener('click', function (e) {
    if (cut || busy) return;
    var r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    if (x > .2 && x < .74 && y > .35 && y < .89) $('v2Photo').click();
  });
  $('v2Copy').addEventListener('click', function () {
    function ok() { status('success', 'ক্যাপশন কপি হয়েছে। ফেসবুক পোস্টে পেস্ট করুন — লিংকে ট্যাপ করলেই সবাই সরাসরি কার্ড বানানোর পেজে আসবে।'); }
    function bad() { status('error', 'কপি করা যায়নি। এই লেখাটি নিজে কপি করুন: ' + CAP); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(CAP).then(ok, bad); else bad();
  });
  // ছবি আঙুল বা মাউস দিয়ে টেনে ইচ্ছামত সরানো; মাউসের চাকা/দুই আঙুলে চিমটিতে বড়-ছোট
  var pts = {}, drag = null, pinch = null;
  function clamp(el, v) { return Math.max(Number(el.min), Math.min(Number(el.max), v)); }
  function dist() { var a = Object.keys(pts).map(function (k) { return pts[k]; }); return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); }
  cv.addEventListener('pointerdown', function (e) {
    if (!cut) return;
    pts[e.pointerId] = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId);
    if (Object.keys(pts).length === 2) { pinch = { d: dist(), s: Number($('v2Scale').value) }; drag = null; }
    else drag = { x: e.clientX, y: e.clientY, vx: Number($('v2X').value), vy: Number($('v2Y').value) };
    e.preventDefault();
  });
  cv.addEventListener('pointermove', function (e) {
    if (!pts[e.pointerId]) return; pts[e.pointerId] = { x: e.clientX, y: e.clientY };
    var r = cv.getBoundingClientRect();
    if (pinch && Object.keys(pts).length === 2) {
      var v = clamp($('v2Scale'), pinch.s * dist() / pinch.d); $('v2Scale').value = v; $('v2ScaleVal').textContent = Math.round(v) + '%'; draw();
    } else if (drag) {
      $('v2X').value = clamp($('v2X'), drag.vx + (e.clientX - drag.x) / r.width * 100);
      $('v2Y').value = clamp($('v2Y'), drag.vy + (e.clientY - drag.y) / r.height * 100); draw();
    }
  });
  function up(e) { delete pts[e.pointerId]; pinch = null; var k = Object.keys(pts); drag = k.length ? { x: pts[k[0]].x, y: pts[k[0]].y, vx: Number($('v2X').value), vy: Number($('v2Y').value) } : null; }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', function (e) {
    if (!cut) return; e.preventDefault();
    var v = clamp($('v2Scale'), Number($('v2Scale').value) * (e.deltaY < 0 ? 1.05 : 0.95)); $('v2Scale').value = v; $('v2ScaleVal').textContent = Math.round(v) + '%'; draw();
  }, { passive: false });
  function toBlob(cb) { draw(); cv.toBlob(cb, 'image/png'); }
  $('v2Png').addEventListener('click', function () {
    toBlob(function (b) { var a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = 'Victory-Day-Photocard-2.png'; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(u); }, 4000); });
  });
  $('v2Share').addEventListener('click', function () {
    toBlob(function (b) {
      var file = new File([b], 'Victory-Day-Photocard-2.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], title: 'মহান বিজয় দিবসের শুভেচ্ছা', text: CAP }).catch(function () {});
      else status('error', 'এই ব্রাউজারে সরাসরি শেয়ার সম্ভব নয়; কার্ড ডাউনলোড করে "ক্যাপশন কপি" চেপে পোস্টে পেস্ট করুন।');
    });
  });
  var q = new Image(); q.onload = function () { qr = q; draw(); }; q.src = '../assets/img/victory2-qr.png';
  var t = new Image(); t.onload = function () { tpl = t; draw(); }; t.src = '../assets/img/victory2-template.jpg'; draw();
})();
