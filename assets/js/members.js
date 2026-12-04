/* সদস্য তালিকা: "সদস্য আবেদন" শিটে সদস্য নম্বর বসানো সদস্যদের নাম/নম্বর/তারিখ সার্ভার থেকে আসে।
   window.SRIJON_MEMBERS = { general:[{n,no,d,s}], expat:[…], junior:[…] } — একই অবজেক্টে ভরা হয়, তাই আগে থেকে ধরে রাখা রেফারেন্সও হালনাগাদ হয়।
   আগের ভিজিটের তালিকা ব্রাউজারে জমা থাকে (প্রথমে সেটাই দেখায়), তারপর নতুন তালিকা এনে বদলায়। */
(function () {
  'use strict';
  var KEY = 'srijon_members_v2', M = window.SRIJON_MEMBERS = window.SRIJON_MEMBERS || { general: [], expat: [], junior: [] };
  function fill(items) {
    Object.keys(M).forEach(function (k) { M[k].length = 0; });
    (items || []).forEach(function (it) { if (M[it.t]) M[it.t].push({ n: it.n, no: it.no, d: it.d, s: it.s }); });
  }
  try { var c = JSON.parse(localStorage.getItem(KEY) || 'null'); if (c && c.items) fill(c.items); } catch (e) {}
  function done() { try { document.dispatchEvent(new Event('members:loaded')); } catch (e) {} }
  function go() {
    var u = (window.SRIJON_CONFIG || {}).ACCOUNT_URL; if (!u) return;
    fetch(u, { method: 'POST', body: JSON.stringify({ action: 'members' }) }).then(function (r) { return r.json(); }).then(function (r) {
      if (r && r.ok) { fill(r.items); try { localStorage.setItem(KEY, JSON.stringify({ items: r.items })); } catch (e) {} done(); }
    }).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
