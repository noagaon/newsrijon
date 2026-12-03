/* দাতা তালিকা: অনুমোদিত দাতাদের নাম, সদস্য নম্বর ও তালিকাভুক্তির তারিখ সার্ভার থেকে এসে নিজে থেকে বসে */
(function () {
  'use strict';
  var box = document.getElementById('donorList'), URL_ = (window.SRIJON_CONFIG || {}).APPS_SCRIPT_URL;
  if (!box || !URL_) return;
  var BN = '০১২৩৪৫৬৭৮৯';
  function bn(s) { return String(s).replace(/\d/g, function (c) { return BN.charAt(c); }); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function date(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? bn(m[3] + '/' + m[2] + '/' + m[1]) : bn(s || ''); }
  function render(items) {
    var H = ['ক্রম', 'নাম', 'সদস্য নম্বর', 'তালিকাভুক্তির তারিখ'], th = H.map(function (h) { return '<th>' + h + '</th>'; }).join('');
    var rows = items.length ? items.map(function (it, i) {
      var c = [bn(i + 1), esc(it.name), esc(it.no), esc(date(it.date))];
      return '<tr>' + c.map(function (v, k) { return '<td data-label="' + H[k] + '">' + v + '</td>'; }).join('') + '</tr>';
    }).join('') : '<tr><td colspan="4" class="empty">এখনো কোনো দাতা তালিকাভুক্ত হননি।</td></tr>';
    box.innerHTML = '<div class="table-wrap"><table><thead><tr>' + th + '</tr></thead><tbody>' + rows + '</tbody></table></div>';
  }
  fetch(URL_, { method: 'POST', body: JSON.stringify({ action: 'donors' }) })
    .then(function (r) { return r.json(); })
    .then(function (r) { if (r && r.ok) render(r.items || []); else throw 0; })
    .catch(function () { box.innerHTML = '<p class="empty">তালিকা এখন লোড করা যায়নি। কিছুক্ষণ পর পেইজটি আবার খুলুন।</p>'; });
})();
