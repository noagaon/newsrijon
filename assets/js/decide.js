/* ইমেইলের অনুমোদন/বাতিল লিংক: এখানে এক ট্যাপে নিশ্চিত করলে সিদ্ধান্ত সার্ভারে যায় (গুগল অ্যাকাউন্ট লাগে না) */
(function () {
  'use strict';
  var box = document.getElementById('dc'), CF = window.SRIJON_CONFIG || {}, URL_ = CF.APPS_SCRIPT_URL;
  if (!box) return;
  var q = new URLSearchParams(location.search), rid = q.get('rid') || '', v = q.get('v') || '', u = q.get('u') || '', sig = q.get('sig') || '';
  var ok = v === 'approve', don = q.get('t') === 'd', rec = q.get('t') === 'r', what = don ? 'দাতা আবেদন' : rec ? 'চাঁদা রসিদ সংরক্ষণের অনুমতি' : 'অনুমতির অনুরোধ';
  if (rec) URL_ = CF.RECEIPT_URL;
  if (don) URL_ = CF.DONOR_URL;
  function card(cls, h, extra) { box.innerHTML = '<div class="vf-card ' + cls + '"><h2>' + h + '</h2>' + (extra || '') + '</div>'; }
  if (!/^[0-9a-f]{32}$/.test(rid) || (v !== 'approve' && v !== 'reject') || !sig || !URL_) return card('vf-warn', 'লিংকটি সঠিক নয়।');
  card(ok ? 'vf-ok' : 'vf-warn', ok ? what + ' অনুমোদন করবেন?' : what + ' বাতিল করবেন?',
    '<p><button type="button" class="btn btn-round" id="dcGo">' + (ok ? '✔ হ্যাঁ, অনুমোদন দিন' : '✖ হ্যাঁ, বাতিল করুন') + '</button></p>');
  /* কোন ডিভাইস/আইপি থেকে সিদ্ধান্ত দেওয়া হলো তা রেকর্ডের জন্য (আইপি তৃতীয় পক্ষের সেবা থেকে আনা হয়; না পেলে শুধু ডিভাইস যায়) */
  function device() {
    var ua = navigator.userAgent || '', os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iPod/i.test(ua) ? 'iOS' : /Windows/i.test(ua) ? 'Windows' : /Mac OS/i.test(ua) ? 'macOS' : /Linux/i.test(ua) ? 'Linux' : 'অজানা';
    var br = /Edg\//.test(ua) ? 'Edge' : /OPR\/|Opera/.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Browser' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'অজানা ব্রাউজার';
    return os + ' · ' + br + ' · ' + (/Mobi|Android|iPhone/i.test(ua) ? 'মোবাইল' : 'ডেস্কটপ') + ' · ' + screen.width + 'x' + screen.height;
  }
  function ip() {
    function get(u) { var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 2500); return fetch(u, { signal: c.signal }).then(function (r) { return r.json(); }).then(function (j) { clearTimeout(t); return String(j.ip || ''); }); }
    return get('https://api.ipify.org?format=json').catch(function () { return get('https://api64.ipify.org?format=json'); }).catch(function () { return ''; });
  }
  function who() { return ip().then(function (a) { return { ip: a, ua: navigator.userAgent || '', dev: device() }; }); }
  document.getElementById('dcGo').addEventListener('click', function () {
    this.disabled = true; this.textContent = 'অপেক্ষা করুন…';
    who().then(function (w) { return fetch(URL_, { method: 'POST', body: JSON.stringify({ action: 'decide', t: don ? 'd' : '', rid: rid, v: v, u: u, sig: sig, ip: w.ip, ua: w.ua, dev: w.dev }) }); })
      .then(function (r) { return r.json(); })
      .then(function (r) { card(r && r.good ? 'vf-ok' : 'vf-warn', (r && r.msg) || 'সমস্যা হয়েছে, আবার চেষ্টা করুন।'); })
      .catch(function () { card('vf-warn', 'সংযোগে সমস্যা হয়েছে। ইন্টারনেট দেখে লিংকটি আবার খুলুন।'); });
  });
})();
