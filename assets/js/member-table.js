/* সদস্য তালিকা পেইজ: তিন ধরণের তালিকা শিট থেকে আসা তথ্য দিয়ে আঁকে */
(function () {
  'use strict';
  var BN = '০১২৩৪৫৬৭৮৯';
  function bn(s) { return String(s).replace(/\d/g, function (c) { return BN.charAt(c); }); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function status(s) {
    s = String(s || '').trim(); if (!s) return 'Active ✅';
    if (/inactive|নিষ্ক্রিয়|স্থগিত/i.test(s)) return esc(s) + ' ❌';
    if (/^active|সক্রিয়/i.test(s)) return esc(s) + ' ✅';
    return esc(s);
  }
  var H = ['ক্রম', 'ছবি', 'নাম', 'সদস্য নম্বর', 'সদস্যপদ লাভের তারিখ', 'অবস্থা'];
  function render() {
    var M = window.SRIJON_MEMBERS || {}, any = false;
    [].slice.call(document.querySelectorAll('.member-list')).forEach(function (box) {
      var list = M[box.getAttribute('data-type')] || [];
      var rows = list.length ? list.map(function (m, i) {
        var c = [bn(i + 1), '<span class="mph" data-no="' + esc(m.no) + '" role="img" aria-label="' + esc(m.n) + '-এর ছবি"></span>', esc(m.n), esc(m.no), esc(m.d ? bn(m.d) : '—'), status(m.s)];
        return '<tr>' + c.map(function (v, k) { return '<td data-label="' + H[k] + '">' + v + '</td>'; }).join('') + '</tr>';
      }).join('') : '<tr><td colspan="6" class="empty">এই তালিকায় এখনো কোনো সদস্য নেই।</td></tr>';
      box.innerHTML = '<div class="table-wrap"><table><thead><tr>' + H.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + rows + '</tbody></table></div>';
      any = any || list.length > 0;
    });
    try { document.dispatchEvent(new Event('members:rendered')); } catch (e) {}
  }
  var loaded = false;
  document.addEventListener('members:loaded', function () { loaded = true; render(); });
  function first() { var M = window.SRIJON_MEMBERS || {}; if (!loaded && (M.general || []).concat(M.expat || [], M.junior || []).length) render(); }      // জমা থাকা তালিকা থাকলে আগেই দেখায়
  document.addEventListener('DOMContentLoaded', first);
  if (document.readyState !== 'loading') first();
})();
