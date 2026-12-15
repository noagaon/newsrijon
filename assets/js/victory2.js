/* বিজয় দিবস ফটোকার্ড-২ — ছবির ব্যাকগ্রাউন্ড মুছে পোস্টারে বসায়; সবই ব্রাউজারে, কিছুই সার্ভারে যায় না */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var cv = $('cvVictory2'); if (!cv) return;
  var ctx = cv.getContext('2d'), tpl = null, cut = null, busy = false;
  var LIB = 'https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.5.5/+esm';

  function status(c, m) { var s = $('v2Status'); s.className = 'status' + (c ? ' ' + c : ''); s.textContent = m || ''; }
  function draw() {
    var W = cv.width, H = cv.height;
    ctx.clearRect(0, 0, W, H);
    if (tpl) ctx.drawImage(tpl, 0, 0, W, H);
    if (cut) {
      var sc = Number($('v2Scale').value) / 100, dw = W * 0.46 * sc, dh = dw * cut.naturalHeight / cut.naturalWidth;
      var x = W * 0.24 + (W * 0.46 - dw) / 2 + Number($('v2X').value) / 100 * W;
      var y = H * 0.89 - dh + Number($('v2Y').value) / 100 * H;
      ctx.drawImage(cut, x, y, dw, dh);
      // নিচের সবুজ ব্যান্ড ও লোগো ছবির উপরে থাকে — টেমপ্লেটের নিচের অংশ আবার আঁকা
      ctx.drawImage(tpl, 0, H * 0.89, W, H * 0.11, 0, H * 0.89, W, H * 0.11);
    }
  }
  $('v2Scale').addEventListener('input', function () { $('v2ScaleVal').textContent = this.value + '%'; draw(); });
  ['v2X', 'v2Y'].forEach(function (id) { $(id).addEventListener('input', draw); });

  $('v2Photo').addEventListener('change', function () {
    var f = this.files && this.files[0]; if (!f || busy) return;
    if (!/^image\//.test(f.type)) { status('error', 'দয়া করে ছবির ফাইল দিন।'); return; }
    busy = true; $('v2Png').disabled = $('v2Share').disabled = true;
    status('', 'ছবির ব্যাকগ্রাউন্ড মুছছি… ধীর নেটওয়ার্কে একটু সময় লাগবে, অপেক্ষা করুন।');
    import(LIB).then(function (m) { return m.removeBackground(f); }).then(function (blob) {
      var im = new Image(), u = URL.createObjectURL(blob);
      im.onload = function () { cut = im; busy = false; draw(); $('v2Png').disabled = $('v2Share').disabled = false; status('success', 'ছবি যুক্ত হয়েছে! আকার ও অবস্থান ঠিক করে ডাউনলোড করুন।'); };
      im.src = u;
    }).catch(function (e) {
      console.error(e); busy = false;
      status('error', 'ব্যাকগ্রাউন্ড মুছতে সমস্যা হয়েছে (ইন্টারনেট সংযোগ বা ছবি দেখুন)। পরিষ্কার আলোয় তোলা অন্য ছবি দিয়ে আবার চেষ্টা করুন।');
    });
  });
  function toBlob(cb) { draw(); cv.toBlob(cb, 'image/png'); }
  $('v2Png').addEventListener('click', function () {
    toBlob(function (b) { var a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = 'Victory-Day-Photocard-2.png'; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(u); }, 4000); });
  });
  $('v2Share').addEventListener('click', function () {
    toBlob(function (b) {
      var file = new File([b], 'Victory-Day-Photocard-2.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], title: 'মহান বিজয় দিবসের শুভেচ্ছা' }).catch(function () {});
      else status('error', 'এই ব্রাউজারে সরাসরি শেয়ার সম্ভব নয়; কার্ড ডাউনলোড করে শেয়ার করুন।');
    });
  });
  var t = new Image(); t.onload = function () { tpl = t; draw(); }; t.src = '../assets/img/victory2-template.jpg'; draw();
})();
