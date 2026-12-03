/* সদস্য নিবন্ধন ফরমের পিডিএফ তৈরি (কোনো বাইরের লাইব্রেরি ছাড়া)
 * ক্যানভাসে ফরম এঁকে JPEG করে একটি A4 পিডিএফ পেইজে বসানো হয়।
 * ব্যবহার: SrijonPDF.build(data) -> Promise<{ blob, bytes }>
 */
(function () {
  'use strict';

  var W = 794, H = 1123;            // A4 @96dpi
  var SCALE = 2;                    // আউটপুট রেজোলিউশন গুণক
  var FONT = '"Noto Sans Bengali","Hind Siliguri","Kalpurush","Nikosh","SolaimanLipi","Siyam Rupali","Vrinda",sans-serif';
  var INK = '#7030a0';              // আবেদনকারীর ইনপুট করা তথ্য: বেগুনি (ফন্ট স্টাইল আগের মতোই)
  var LABEL = '#000';               // ১–১৬ নং ক্ষেত্রের মূল লেখা ও ডটেড লাইন: কালো
  var NAVY = '#002060', RED = '#ff0000', SIGN = '#1f3864', YFILL = '#fff2cc';
  var FIXF = '"Noto Serif Bengali","Noto Sans Bengali","Hind Siliguri","Kalpurush","Nikosh","SolaimanLipi","Siyam Rupali","Vrinda",serif';   // স্থায়ী লেখার ফন্ট
  var VALF = '"Atma","Noto Sans Bengali","Hind Siliguri","Kalpurush","Nikosh","SolaimanLipi","Siyam Rupali","Vrinda",sans-serif';          // পূরণ করা তথ্যের ফন্ট

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('image load failed: ' + src)); };
      img.src = src;
    });
  }

  function ensureFonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var sample = 'সৃজনশীল তরুণ সংঘ অআকখ ০১২৩৪৫৬৭৮৯';
    return Promise.all([
      document.fonts.load('400 16px "Noto Sans Bengali"', sample),
      document.fonts.load('500 16px "Noto Sans Bengali"', sample),
      document.fonts.load('600 16px "Noto Sans Bengali"', sample),
      document.fonts.load('700 16px "Noto Sans Bengali"', sample),
      document.fonts.load('400 16px "Noto Serif Bengali"', sample),
      document.fonts.load('500 16px "Noto Serif Bengali"', sample),
      document.fonts.load('600 16px "Noto Serif Bengali"', sample),
      document.fonts.load('700 16px "Noto Serif Bengali"', sample),
      document.fonts.load('400 16px "Atma"', sample),
      document.fonts.load('500 16px "Atma"', sample),
      document.fonts.load('600 16px "Atma"', sample),
      document.fonts.load('700 16px "Atma"', sample)
    ]).catch(function () {});
  }

  function font(weight, size) { return weight + ' ' + size + 'px ' + FIXF; }      // স্থায়ী লেখা
  function vfont(weight, size) { return '400 ' + size + 'px ' + VALF; }     // পূরণ করা লেখা সবসময় আনবোল্ড
  function _unused() {}     // পূরণ করা তথ্য

  // টেক্সটকে প্রস্থের মধ্যে ধরাতে ফন্ট ছোট করে
  function fitFont(ctx, text, weight, size, maxW, minSize, isVal) {
    var s = size, mk = isVal ? vfont : font;
    ctx.font = mk(weight, s);
    while (ctx.measureText(text).width > maxW && s > (minSize || 8)) {
      s -= 0.5;
      ctx.font = mk(weight, s);
    }
    return s;
  }

  function dotted(ctx, x1, x2, y, color) {
    ctx.save();
    ctx.strokeStyle = color || LABEL;      // ১–১৬ নং ক্ষেত্রের ডটেড লাইনও লেখার মতো বেগুনি
    ctx.lineWidth = 1.2;
    ctx.setLineDash([1.4, 3.2]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
    ctx.restore();
  }

  // "লেবেল: ........ মান" — মান ডটেড লাইনের উপরে বসে
  function field(ctx, x, y, label, value, xEnd) {
    ctx.fillStyle = LABEL;
    ctx.font = font(600, 14.5);
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(label, x, y);
    var lw = ctx.measureText(label).width;
    var vx = x + lw + 6;
    dotted(ctx, vx, xEnd, y + 3);
    if (value) {
      var maxW = xEnd - vx - 2;
      ctx.fillStyle = INK;
      var s = fitFont(ctx, value, 500, 14.5, maxW, 8.5);
      ctx.font = font(500, s);
      ctx.fillText(value, vx + 2, y - 1);
    }
    return vx;
  }

  function checkbox(ctx, x, y, size, checked) {
    ctx.save();
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(x, y, size, size);
    if (checked) {
      ctx.strokeStyle = '#0a7d2c';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(x + size * .2, y + size * .55);
      ctx.lineTo(x + size * .43, y + size * .78);
      ctx.lineTo(x + size * .85, y + size * .2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawCover(ctx, img, x, y, w, h) {
    var r = Math.max(w / img.width, h / img.height);
    var dw = img.width * r, dh = img.height * r;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }

  // মিশ্র স্টাইলের শব্দ-র‍্যাপ (অঙ্গীকারনামার জন্য); {gap: px} = হাতে লেখার ডটেড ফাঁকা জায়গা
  function drawWrapped(ctx, segments, x, y, maxW, lineH) {
    var tokens = [];
    segments.forEach(function (seg) {
      if (seg.gap) { tokens.push({ gap: seg.gap }); return; }
      seg.text.split(/\s+/).forEach(function (w) { if (w) tokens.push({ t: w, style: seg.style }); });
    });
    var cx = x, cy = y, space = 0;
    tokens.forEach(function (tk) {
      if (tk.gap) {
        if (cx + tk.gap > x + maxW) { cx = x; cy += lineH; }
        dotted(ctx, cx, cx + tk.gap, cy + 3);
        cx += tk.gap + space;
        return;
      }
      var isVal = tk.style === 'value';
      ctx.font = isVal ? vfont(700, 14) : font(500, 13.6 - 96 / 72);   // অঙ্গীকারনামার লেখা ১ পয়েন্ট ছোট
      ctx.fillStyle = isVal ? INK : '#000';
      var w = ctx.measureText(tk.t).width;
      space = ctx.measureText(' ').width + 1;
      if (cx + w > x + maxW) { cx = x; cy += lineH; }
      ctx.fillText(tk.t, cx, cy);
      cx += w + space;
    });
    return cy;
  }

  // লম্বা মান দুই লাইনে ভাঙে; কত লাইন লাগল ফেরত দেয়
  function fieldMulti(ctx, x, y, label, value, xEnd) {
    ctx.font = font(600, 14.5);
    var vx = x + ctx.measureText(label).width + 6, maxW = xEnd - vx - 2;
    ctx.font = font(500, 14.5);
    if (!value || ctx.measureText(value).width <= maxW) { field(ctx, x, y, label, value, xEnd); return 1; }
    var words = value.split(' '), l1 = '', i = 0;
    while (i < words.length) {
      var t = l1 ? l1 + ' ' + words[i] : words[i];
      if (ctx.measureText(t).width > maxW) break;
      l1 = t; i++;
    }
    field(ctx, x, y, label, l1, xEnd);
    field(ctx, x + 22, y + 26, '', words.slice(i).join(' '), xEnd);
    return 2;
  }

  function sigLine(ctx, cx, y, label, color, labelY) {
    dotted(ctx, cx - 105, cx + 105, y);
    ctx.fillStyle = color || '#000';
    ctx.font = font(500, 15);
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, labelY || (y + 21));
    ctx.textAlign = 'left';
  }

  // লেখা হালকা বাঁকা (আর্চ) করে আঁকে: আগে সোজা লেখা অফস্ক্রিন ক্যানভাসে, তারপর ১ px-এর ফালিতে কেটে উপরে-নিচে সরিয়ে বসায়
  // (যুক্তাক্ষর ভাঙে না); bend = মাঝখান প্রান্তের চেয়ে যত px উঁচু
  function archText(ctx, text, cx, baseY, bend) {
    var tw = Math.ceil(ctx.measureText(text).width) + 8;
    var asc = Math.ceil(parseFloat(ctx.font.match(/([\d.]+)px/)[1]) * 1.25), desc = Math.ceil(asc * 0.5);
    var off = document.createElement('canvas');
    var S = SCALE * K;
    off.width = tw * S; off.height = (asc + desc) * S;
    var o = off.getContext('2d');
    o.scale(S, S);
    o.font = ctx.font; o.fillStyle = ctx.fillStyle; o.textBaseline = 'alphabetic';
    o.fillText(text, 4, asc);
    var x0 = cx - tw / 2, half = tw / 2, step = 1 / S;
    for (var i = 0; i < off.width; i++) {
      var xr = (i / S) - half;                         // মাঝখান থেকে দূরত্ব
      var dy = -bend * (1 - (xr * xr) / (half * half));
      ctx.drawImage(off, i, 0, 1, off.height, x0 + i / S, baseY - asc + dy, step + 0.02, asc + desc);
    }
  }

  // ======== নতুন ডিজাইন: প্রদত্ত নমুনা পিডিএফ (A4, ৫৯৫.৩২ × ৮৪১.৯২ pt) অনুযায়ী; সব মাপ pt-এ ========
  var K = 96 / 72;                                // pt → px
  var PW = 595.32, PH = 841.92;
  var G = '#38761d';                              // অঙ্গীকারনামার কড়া সবুজ

  // লেবেল + ডটেড লাইন + মান (মান লাইনের উপরে)
  var GAP = 6.5;                                  // লেবেলের পর এক বর্ণ পরিমাণ ফাঁকা
  function fld(ctx, x, y, label, value, xEnd, size) {
    size = size || 12.4;
    ctx.fillStyle = LABEL;
    ctx.font = font(500, size);
    ctx.fillText(label, x, y);
    var vx = x + ctx.measureText(label).width + 3;
    dotted(ctx, vx, xEnd, y + 2);
    if (value) {
      ctx.fillStyle = INK;
      var fs = fitFont(ctx, value, 500, size, xEnd - vx - GAP - 1.5, 7, true);
      ctx.font = vfont(500, fs);
      ctx.fillText(value, vx + GAP, y - 1);
    }
  }

  // হলদে ঘর (উপরের দুই সারি): লেবেল বাঁয়ে, ঘর নির্দিষ্ট জায়গায়
  function yBox(ctx, lx, ly, label, bx, by, bw, bh, value, vSize, vWeight) {
    ctx.fillStyle = RED;
    ctx.font = font(700, 11.4);
    ctx.fillText(label, lx, ly);
    var lend = lx + ctx.measureText(label).width + 4;     // ঘর লেখার উপর না পড়ে
    if (lend > bx) { bw -= lend - bx; bx = lend; }
    ctx.fillStyle = YFILL;
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#000'; ctx.lineWidth = 0.6;
    ctx.strokeRect(bx, by, bw, bh);
    if (value) {
      ctx.fillStyle = '#000';
      var fs = fitFont(ctx, value, vWeight || 600, vSize || 12.4, bw - 6, 7, true);
      ctx.font = vfont(vWeight || 600, fs);
      if (value === 'X') { ctx.textAlign = 'center'; ctx.fillText(value, bx + bw / 2, by + bh - 4.2); ctx.textAlign = 'left'; }   // "X" বাক্সের মধ্যখানে
      else ctx.fillText(value, bx + 3, by + bh - 4.2);
    }
  }

  // অঙ্গীকারনামা: সারি বেঁধে (ডান-বাম সমান, শেষ সারি বাদে) আঁকে; ফেরত দেয় লাইন সংখ্যা
  function pledgeLayout(ctx, words, x, maxW, size, gapW) {
    ctx.font = font(500, size);
    var sp = ctx.measureText(' ').width + 0.6;
    var lines = [[{ t: 'আমি', w: ctx.measureText('আমি').width }, { gap: gapW }]], cw = lines[0][0].w + 5 + gapW + 5;
    words.forEach(function (wd) {
      var w = ctx.measureText(wd).width, ln = lines[lines.length - 1];
      if (cw + w > maxW && !(ln.length === 2 && ln[1].gap)) { lines.push([]); ln = lines[lines.length - 1]; cw = 0; }
      if (cw + w > maxW) { lines.push([]); ln = lines[lines.length - 1]; cw = 0; }
      ln.push({ t: wd, w: w }); cw += w + sp;
    });
    return { lines: lines, sp: sp };
  }

  function draw(canvas, d, logo, photo) {
    var ctx = canvas.getContext('2d');
    ctx.setTransform(SCALE * K, 0, 0, SCALE * K, 0, 0);   // এখন থেকে সব মাপ pt
    var DN = d.memberType === 'donor';                    // দাতা নিবন্ধন ফরমের আলাদা নকশা
    LABEL = DN ? NAVY : '#000'; RED = DN ? '#731a36' : '#ff0000'; SIGN = DN ? '#781049' : '#1f3864'; G = DN ? '#d54773' : '#38761d'; YFILL = DN ? '#dae3fa' : '#fff2cc';
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, PW, PH);                           // বর্ডারের বাইরের অংশ সবসময় সাদা
    ctx.fillStyle = DN ? '#ffff9b' : ({ general: '#d3eac8', expat: '#cde1f7', junior: '#e3d2f1', donor: '#ffeeaa' }[d.memberType]) || '#fff';   // বর্ডারের ভেতরে হালকা রং: সাধারণ সবুজ, প্রবাসী নীল, জুনিয়র বেগুনি, দাতা হলুদ
    ctx.fillRect(14.8, 14.8, PW - 29.6, PH - 29.6);
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';

    // বর্ডার: বাইরে মোটা, ভেতরে চিকন
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 3.2;
    ctx.strokeRect(14.8, 14.8, PW - 29.6, PH - 29.6);
    ctx.lineWidth = 0.7;
    ctx.strokeRect(18.6, 18.6, PW - 37.2, PH - 37.2);

    // ওয়াটারমার্ক
    if (logo) {
      ctx.save();
      ctx.globalAlpha = 0.11;
      var wmH = 514, wmW = wmH * logo.width / logo.height;     // নিচের কিনারা আগের মতোই ৭৩৯, উপরের দৃশ্যমান মাথা ≈ ২৭৫ (লাল দাগ)
      ctx.drawImage(logo, 299.5 - wmW / 2, 739 - wmH, wmW, wmH);
      ctx.restore();
    }

    var CX = 297.5;
    if (!DN) {
    // হেডার
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000';
    ctx.font = font(500, 12.4);
    ctx.fillText('বিসমিল্লাহির রাহমানির রাহীম', CX, 33);

    var title = 'সৃজনশীল তরুণ সংঘ';
    var ts = fitFont(ctx, title, 700, 62, 372, 30);
    ctx.font = font(700, ts);
    ctx.fillStyle = '#c55a11';
    archText(ctx, title, CX + 2, 83, 5);

    ctx.fillStyle = '#000';
    var en = 'SRIJONSHIL TARUN SANGHA', es = 28;
    ctx.font = 'bold ' + es + 'px "Times New Roman", Times, Georgia, serif';
    var enW0 = ctx.measureText(en).width;
    es = es * 333 / enW0 - 2;                          // নমুনার প্রস্থ থেকে ২ pt ছোট
    ctx.font = 'bold ' + es + 'px "Times New Roman", Times, Georgia, serif';
    var enW = ctx.measureText(en).width;
    ctx.fillText(en, CX, 121);
    ctx.fillRect(CX - enW / 2, 124.4, enW, 1.6);

    var addrLine = 'নোয়াগাঁও, টুকের বাজার, ৩৯ নং ওয়ার্ড, সিলেট সিটি কর্পোরেশন, সিলেট।';
    ctx.font = font(700, 12);
    var as = 12 * enW / ctx.measureText(addrLine).width;      // ইংরেজি নামের ঠিক সমান প্রস্থে (শুরু ও শেষ এক সরলরেখায়)
    ctx.font = font(700, as);
    ctx.fillText(addrLine, CX, 147);

    var slogan = 'সামাজিক উন্নয়ন ও ন্যায়বিচার, তারুণ্যের অঙ্গীকার';
    ctx.font = font(700, 13.4);
    var sw = ctx.measureText(slogan).width + 3;
    ctx.fillStyle = '#00ffff';
    ctx.fillRect(CX - sw / 2, 158, sw, 14.5);
    ctx.fillStyle = '#000';
    ctx.fillText(slogan, CX, 169.5);
    ctx.textAlign = 'left';

    // লোগো
    if (logo) {
      var lw = 131.5, lh = lw * logo.height / logo.width;   // চওড়া ৩.৭০ সেমি; উচ্চতা অনুপাত ঠিক রেখে
      ctx.drawImage(logo, 19.5, 261 - lh, lw, lh);   // নিচের রেখা = ছবির ঘরের নিচের রেখা (261)   // ডানের ছবির ঘরের সমান্তরালে (মাঝ-রেখা একই)
    }

    // ছবির বক্স: উপরের রেখা লোগোর দৃশ্যমান মাথার (মনোগ্রামের চাপের) সমান, নিচের রেখা আগের মতো (261)
    var pTop = logo ? 261 - 0.902 * lw * logo.height / logo.width : 135, pH = 261 - pTop;
    ctx.save();
    roundRect(ctx, 459, pTop, 109, pH, 15);
    ctx.fillStyle = '#dae3f3';
    ctx.fill();
    ctx.clip();
    if (photo) drawCover(ctx, photo, 459, pTop, 109, pH);
    ctx.restore();
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1.2;
    roundRect(ctx, 459, pTop, 109, pH, 15);
    ctx.stroke();

    // শিরোনাম পিল
    ctx.fillStyle = '#e00000';
    roundRect(ctx, 211, 177, 173, 23, 11.5);
    ctx.fill();
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = font(700, 17);
    ctx.textAlign = 'center';
    ctx.fillText('সদস্য নিবন্ধন ফরম', CX, 194.6);
    ctx.textAlign = 'left';

    // উপরের দুই সারি
    var TYPE_BN = { general: '(ক) সাধারণ সদস্য', expat: '(খ) প্রবাসী সদস্য', junior: '(গ) জুনিয়র সদস্য', donor: '(ঘ) দাতা সদস্য' };
    yBox(ctx, 27, 288.3, 'ফরম নম্বর:', 70, 277, 126, 17, d.formNo);
    yBox(ctx, 220, 288.3, 'সদস্য ধরণ:', 268, 277, 141, 17, TYPE_BN[d.memberType] || '', 13.4, 500);
    yBox(ctx, 420, 288.3, 'সদস্য নম্বর:', 467, 277, 105, 17, d.memberNo || '');
    yBox(ctx, 25, 313.3, 'সূত্র/সুপারিশ:', 78, 302, 119, 17, (d.reference === 'none' ? 'X' : d.referenceLabel) || '');
    yBox(ctx, 220, 313.3, 'সূত্র/সুপারিশ প্রমাণক:', 305, 302, 105, 17, (d.reference === 'none' ? 'X' : d.referenceProof) || '');
    yBox(ctx, 422, 313.3, 'নিবন্ধন ফি:', 467, 301, 106, 18, d.feeText || '');

    if (d.discount) {                                   // ছাড় থাকলে ফি ঘরের ঠিক নিচে
      ctx.fillStyle = '#000'; ctx.font = font(600, 8.4); ctx.textAlign = 'right';
      ctx.fillText('২০% ছাড়', 573, 328.2); ctx.textAlign = 'left';
    }
    } else {
    // ===== দাতা নিবন্ধন ফরমের হেডার (নমুনা পিডিএফ অনুযায়ী) =====
    ctx.textAlign = 'center'; ctx.fillStyle = '#000';
    ctx.font = font(500, 12.4);
    ctx.fillText('বিসমিল্লাহির রাহমানির রাহীম', CX, 32);
    ctx.fillStyle = '#ffc000';
    roundRect(ctx, 207, 44, 179, 31, 15.5); ctx.fill();
    ctx.strokeStyle = '#000'; ctx.lineWidth = 1.1; ctx.stroke();
    ctx.fillStyle = '#000'; ctx.font = font(700, 19);
    ctx.fillText('দাতা নিবন্ধন ফরম', CX, 65.5);
    ctx.textAlign = 'left';
    var dTitle = 'সৃজনশীল তরুণ সংঘ';
    var dts = fitFont(ctx, dTitle, 700, 62, 314, 30);
    ctx.font = font(700, dts);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowOffsetX = 1.6; ctx.shadowOffsetY = 1.6; ctx.shadowBlur = 2;
    ctx.fillStyle = '#952398';
    ctx.fillText(dTitle, 35, 124);
    ctx.restore();
    ctx.fillStyle = '#000';
    var dEn = 'SRIJONSHIL TARUN SANGHA', dEs = 28;
    ctx.font = 'bold ' + dEs + 'px "Times New Roman", Times, Georgia, serif';
    dEs = dEs * 302 / ctx.measureText(dEn).width;
    ctx.font = 'bold ' + dEs + 'px "Times New Roman", Times, Georgia, serif';
    var dEnW = ctx.measureText(dEn).width;
    ctx.fillText(dEn, 43, 161);
    ctx.fillRect(43, 164, dEnW, 1.4);
    var dAddr = 'নোয়াগাঁও, টুকের বাজার, ৩৯ নং ওয়ার্ড, সিলেট সিটি কর্পোরেশন, সিলেট।';
    ctx.font = font(700, 12);
    ctx.font = font(700, 12 * 300 / ctx.measureText(dAddr).width);
    ctx.fillText(dAddr, 43, 181);
    var dSl = 'সামাজিক উন্নয়ন ও ন্যায়বিচার, তারুণ্যের অঙ্গীকার';
    ctx.font = font(700, 13.4);
    ctx.fillStyle = '#00ff00';
    ctx.fillRect(43, 192.5, ctx.measureText(dSl).width + 3, 15);
    ctx.fillStyle = '#000';
    ctx.fillText(dSl, 44.5, 204);
    if (logo) { var dlh = 106, dlw = dlh * logo.width / logo.height; ctx.drawImage(logo, 414 - dlw / 2, 96, dlw, dlh); }
    ctx.save();
    roundRect(ctx, 474.5, 96, 88, 106, 8);
    ctx.fillStyle = '#f9d5e9'; ctx.fill(); ctx.clip();
    if (photo) drawCover(ctx, photo, 474.5, 96, 88, 106);
    ctx.restore();
    ctx.strokeStyle = '#000'; ctx.lineWidth = 1.2;
    roundRect(ctx, 474.5, 96, 88, 106, 8); ctx.stroke();
    if (d.vcode && d.formNo && window.SrijonQR) {
      window.SrijonQR.draw(ctx, window.SrijonQR.verifyUrl(d.formNo, d.vcode), 45, 213.5, 66, d._qlogo, 1 / (SCALE * K), 'H', 1);
    }
    yBox(ctx, 118, 240, 'ফরম নম্বর:', 167, 226, 136, 18, d.formNo);
    yBox(ctx, 338, 240, 'ধরণ:', 361, 226, 201, 18, (d.donorKindLabel || 'দাতা সদস্য'), 13.4, 500);
    yBox(ctx, 118, 263, 'সদস্য নম্বর:', 167, 249, 136, 18, d.memberNo || '');
    yBox(ctx, 338, 263, 'নিবন্ধন ফি:', 383, 249, 179, 18, d.feeText || '');
    ctx.strokeStyle = '#e32d91'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(23, 294); ctx.lineTo(572, 294); ctx.stroke();
    }
    // মূল ফিল্ড (বাম কলাম x=25, ডান কলাম x=304.5, তৃতীয় কলাম x=455)
    var L = 25, LE = 288, RX = 304.5, R = 568, T3 = 455;
    var junior = d.memberType === 'junior';
    var p = d.perm || {}, c = d.cur || p;
    var y = DN ? 316 : 338, P1 = 20.4, P2 = 16.6;

    fld(ctx, L, y, '১। নাম (বাংলায়) এনআইডি অনুযায়ী:', d.nameBn, R + 1); y += P1;
    fld(ctx, 39, y, 'নাম (ইংরেজিতে) এনআইডি অনুযায়ী:', d.nameEn, R + 1); y += P1;
    fld(ctx, L, y, '২। পিতা:', d.father, LE);
    fld(ctx, RX, y, '৩। মাতা:', d.mother, R); y += P1;
    // ৪: জুনিয়র সদস্যের এনআইডি না থাকলে জন্মনিবন্ধন সনদ নম্বর
    var idLabel = '৪। জাতীয় পরিচয়পত্র:', idVal = d.nid;
    if (junior && d.birthReg) {
      if (!d.nid) { idLabel = '৪। জন্মনিবন্ধন সনদ নম্বর:'; idVal = d.birthReg; }
      else idVal = d.nid + ' / জ.নি. ' + d.birthReg;
    }
    fld(ctx, L, y, '৪। জন্ম তারিখ:', d.dobText, LE);
    fld(ctx, RX, y, '৫। লিঙ্গ:', d.gender, R); y += P1;
    fld(ctx, L, y, '৬। রক্ত গ্রুপ:', d.blood, LE);
    fld(ctx, RX, y, '৭। ধর্ম:', d.religion, R); y += P1;
    fld(ctx, L, y, '৮। ' + idLabel.replace(/^৪। /, ''), idVal, LE);
    fld(ctx, RX, y, '৯। শিক্ষাগত যোগ্যতা:', d.education, R); y += P1;
    fld(ctx, L, y, '১০। পেশা:', d.profession, LE);
    fld(ctx, RX, y, '১১। ফোন নম্বর:', d.phone, R); y += P1;
    fld(ctx, L, y, '১২। ইমেইল:', d.email, LE);
    fld(ctx, RX, y, '১৩। ওয়াটসঅ্যাপ নম্বর:', d.whatsapp, R); y += P1;

    // ঠিকানা: উপজেলা হলে ইউনিয়ন + ওয়ার্ড লাইন; সিটি কর্পোরেশন হলে সিটি কর্পোরেশন + ওয়ার্ড লাইন
    function addrBlock(y0, title, a) {
      if (a && a.foreign) {                              // প্রবাসী: দেশভিত্তিক ঠিকানা (৩ লাইন)
        var fy = y0;
        fld(ctx, L, fy, title + ' ঠিকানা-', a.line, 440);
        fld(ctx, 448, fy, 'পোস্টকোড-', a.post, R); fy += P2;
        fld(ctx, 46, fy, a.l1 + ':', a.v1, 300);
        fld(ctx, 312, fy, a.l2 + ':', a.v2, R); fy += P2;
        fld(ctx, 46, fy, a.l3 + ':', a.v3, 300);
        fld(ctx, 312, fy, 'দেশ-', a.country, R);
        return fy;
      }
      var yy = y0, city = /সিটি কর্পোরেশন$/.test(a.upa || '');
      // লাইন ১: পাড়া, গ্রাম, ডাক
      var CMX = 1 / 2.54 * 72;                          // ১ সেমি
      fld(ctx, L, yy, title + ' পাড়া-', a.para, 262 - CMX);
      fld(ctx, 270 - CMX, yy, 'গ্রাম-', a.village, 420 - CMX);
      fld(ctx, 428 - CMX, yy, 'ডাক-', a.po, R); yy += P2;
      // লাইন ২: ইউনিয়ন, ওয়ার্ড / সিটি কর্পোরেশন, ওয়ার্ড
      if (city) {
        fld(ctx, 46, yy, 'সিটি কর্পোরেশন:', a.upa, 360);
      } else {
        var un = (a.union || '').trim();
        if (un && !/ইউনিয়ন পরিষদ$/.test(un)) un += ' ইউনিয়ন পরিষদ';
        fld(ctx, 46, yy, 'ইউনিয়ন:', un, 360);
      }
      fld(ctx, 370, yy, 'ওয়ার্ড:', a.ward, R); yy += P2;
      // লাইন ৩: থানা, উপজেলা, জেলা
      if (city) {
        fld(ctx, 46, yy, 'থানা-', a.thana, 300);
        fld(ctx, 312, yy, 'জেলা-', a.dist, R);
      } else {
        fld(ctx, 46, yy, 'থানা-', a.thana, 200);
        fld(ctx, 212, yy, 'উপজেলা:', a.upa, 400);
        fld(ctx, 412, yy, 'জেলা-', a.dist, R);
      }
      return yy;
    }
    y = addrBlock(y, '১৪। স্থায়ী ঠিকানা:', p) + P1;
    y = addrBlock(y, '১৫। বর্তমান ঠিকানা:', c) + P1;
    var cLabel = '১৬। বর্তমান বসবাসরত দেশের নাম:';
    var cVal = d.country ? (d.countryType === 'প্রবাসী' ? 'প্রবাসী (' + d.country + ')' : d.country) : '';
    if (cVal && d._flag) {                                   // দেশের নামের বাঁয়ে পতাকা: প্রবাসী (🏳 দেশ)
      fld(ctx, L, y, cLabel, '', R);
      ctx.font = font(500, 12.4);
      var vx0 = L + ctx.measureText(cLabel).width + 3;
      var pre = d.countryType === 'প্রবাসী' ? 'প্রবাসী (' : '', suf = d.countryType === 'প্রবাসী' ? ')' : '';
      var fh = 11, fw = fh * d._flag.width / d._flag.height;
      var fsz = fitFont(ctx, pre + d.country + suf, 500, 12.4, R - vx0 - GAP - fw - 8, 7, true);
      ctx.font = vfont(500, fsz); ctx.fillStyle = INK;
      var cx0 = vx0 + GAP;
      ctx.fillText(pre, cx0, y - 1); cx0 += ctx.measureText(pre).width + 1;
      ctx.drawImage(d._flag, cx0, y - 10, fw, fh); cx0 += fw + 3;
      ctx.fillText(d.country + suf, cx0, y - 1);
    } else fld(ctx, L, y, cLabel, cVal, R);

    // অঙ্গীকারনামা: বাঁয়ে আড়াআড়ি (নিচ থেকে উপরে পড়া) লেখার পাশের ঘর, ডানে সবুজ লেখা (নমুনা পিডিএফ অনুযায়ী)
    ctx.save(); if (DN) ctx.translate(0, -24);          // দাতা ফরমে অঙ্গীকারনামা উপরে উঠে বড় ঘর
    ctx.strokeStyle = '#000'; ctx.lineWidth = 0.9;
    ctx.strokeRect(21, 627, 553, DN ? 124 : 104);
    ctx.fillStyle = DN ? '#eaabeb' : '#f8cbad';
    roundRect(ctx, 30, 633, 24, DN ? 108 : 92, 8);
    ctx.fill();
    ctx.strokeStyle = '#000'; ctx.lineWidth = 1.1; ctx.stroke();
    ctx.save(); ctx.translate(42.6, DN ? 687 : 679); ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#000'; ctx.textAlign = 'center';
    var vs = 17; ctx.font = font(700, vs);
    while (ctx.measureText('অঙ্গীকারনামা').width > (DN ? 98 : 82) && vs > 9) { vs -= 0.3; ctx.font = font(700, vs); }
    ctx.fillText('অঙ্গীকারনামা', 0, 5.2);
    ctx.restore(); ctx.textAlign = 'left';

    var CM7 = 7 / 2.54 * 72;                        // ৭ সে.মি. ফাঁকা (হাতে নাম লেখার জায়গা)
    var body = 'এই মর্মে স্বেচ্ছায় ও স্বজ্ঞানে স্বীকার করছি যে, আমার দেওয়া উপরোল্লিখিত তথ্যসমূহ সত্য ও নির্ভুল। আমি অঙ্গীকার করছি যে, আমি "সৃজনশীল তরুণ সংঘ" -এর গঠনতন্ত্র ও কার্যকরী কমিটির সকল সিদ্ধান্ত মেনে চলবো, সংগঠন ও গঠনতন্ত্র বহির্ভূত কোন কাজ করবো না। গঠনতন্ত্র ও সংগঠন বিরোধী কোন কাজে লিপ্ত থাকলে বা প্রমাণিত হলে কর্তৃপক্ষ আমার বিরুদ্ধে যে ব্যবস্থা গ্রহণ করবেন তা মেনে নিতে বাধ্য থাকবো, এতে আমার কোন আপত্তি থাকবে না।';
    if (DN) body = body.replace('-এর গঠনতন্ত্র', '-এর একজন দাতা হিসেবে গঠনতন্ত্র');
    var words = body.split(/\s+/);
    var psize = 12.4, lay;
    for (;;) {                                       // ৪ লাইনে না ধরলে লেখা একটু ছোট করে
      lay = pledgeLayout(ctx, words, 64, 504, psize, CM7);
      if (lay.lines.length <= 4 || psize <= 10.2) break;
      psize -= 0.2;
    }
    ctx.font = font(500, psize);
    ctx.fillStyle = G;
    lay.lines.forEach(function (ln, i) {
      var by = 640 + i * (DN ? 19.5 : 16.5), cx = 64, last = i === lay.lines.length - 1;
      var ww = 0, nsp = 0;
      ln.forEach(function (it, j) { if (it.t) { ww += it.w; if (j > 0 && ln[j - 1].t) nsp++; } });
      var gapTot = ln.some(function (it) { return it.gap; }) ? CM7 + 10 : 0;
      var extra = last || nsp === 0 ? 0 : (504 - ww - gapTot - nsp * lay.sp - (ln[0].gap ? 0 : 0)) / nsp;
      ln.forEach(function (it, j) {
        if (it.gap) { dotted(ctx, cx + 5, cx + 5 + it.gap, by + 2, G); cx += it.gap + 10; return; }
        ctx.fillText(it.t, cx, by);
        cx += it.w + (j < ln.length - 1 ? lay.sp + (ln[j + 1].t && ln[j].t ? Math.max(0, extra) : 0) : 0);
      });
    });
    ctx.fillStyle = G;
    ctx.font = font(500, 12.4);
    ctx.textAlign = 'right'; ctx.fillText('আবেদনকারীর স্বাক্ষর–', 373, DN ? 730 : 716); ctx.textAlign = 'left';      // ডটেডের উপর থেকে সরে বাঁয়ে
    dotted(ctx, 378, 546, DN ? 741 : 727, G);
    ctx.restore();

    // সবুজ ঘর: একপাশে যাচাই-কিউআর (আগের মাপেই, ৬৪ পয়েন্ট), অন্যপাশে সদস্য ধরণ (সাধারণ/প্রবাসী…)
    if (!DN) {
    var BX = 207, BY = 205, BW = 181, BH = 68;
    // রং: সাধারণ সবুজ, প্রবাসী নীল, জুনিয়র বেগুনি, দাতা হলুদ
    var TC = { general: ['#2e7031', '#fff'], expat: ['#1f4e9c', '#fff'], junior: ['#6a1b9a', '#fff'], donor: ['#ffc000', '#3b2a00'] }[d.memberType] || ['#2e7031', '#fff'];
    ctx.fillStyle = TC[0];
    roundRect(ctx, BX, BY, BW, BH, 9);
    ctx.fill();
    ctx.strokeStyle = '#000'; ctx.lineWidth = 1.1;
    roundRect(ctx, BX, BY, BW, BH, 9);
    ctx.stroke();
    if (d.vcode && d.formNo && window.SrijonQR) {
      window.SrijonQR.draw(ctx, window.SrijonQR.verifyUrl(d.formNo, d.vcode), BX + 2, BY + 2, 64, d._qlogo, 1 / (SCALE * K), 'H', 0);   // ECC H, লোগোসহ
    }
    var SHORT = { general: 'সাধারণ', expat: 'প্রবাসী', junior: 'জুনিয়র', donor: 'দাতা' };
    var st = SHORT[d.memberType] || '';
    if (st) {
      ctx.fillStyle = TC[1]; ctx.textAlign = 'center';
      var sz = 36;
      ctx.font = font(700, sz);
      while (ctx.measureText(st).width > BW - 64 - 16 && sz > 14) { sz -= 1; ctx.font = font(700, sz); }
      ctx.fillText(st, BX + 68 + (BW - 68) / 2, BY + BH / 2 + sz * 0.33);
      ctx.textAlign = 'left';
    }
    }

    // সদস্যপদ (দাতার ক্ষেত্রে তালিকাভুক্তি) লাভের তারিখের ঘর, সাধারণ সম্পাদক ও সভাপতি
    var DX = DN ? 222 : 231.5, DY = DN ? 736 : 744, DW = DN ? 146 : 130, DH = DN ? 57 : 60;
    if (!DN) { ctx.fillStyle = '#fff'; ctx.fillRect(DX, DY, DW, DH); }
    ctx.strokeStyle = DN ? '#641866' : '#843c0c'; ctx.lineWidth = 1.4;
    ctx.strokeRect(DX, DY, DW, DH);
    dotted(ctx, DX + 6.5, DX + DW - 8, DN ? 764 : 779, '#000');
    ctx.fillStyle = '#000';
    ctx.font = font(500, 13.4);
    ctx.textAlign = 'center';
    ctx.fillText(DN ? 'তালিকাভুক্তি লাভের তারিখ' : 'সদস্যপদ লাভের তারিখ', CX, DN ? 781 : 792);
    dotted(ctx, 42, 191, DN ? 799 : 792, '#000');
    dotted(ctx, 420, 569, DN ? 799 : 792, '#000');
    ctx.fillStyle = SIGN;
    ctx.fillText('সাধারণ সম্পাদক', 116.5, DN ? 814 : 809);
    ctx.fillText('সভাপতি', 494.5, DN ? 814 : 809);

    // ফুটার: ডাউনলোডের সময় (মধ্যখানে, ইংরেজি হরফে)
    ctx.fillStyle = '#000';
    ctx.font = font(500, 9.6);
    ctx.fillText('ডাউনলোডের সময়: ' + (d.timestampEn || d.timestampBn || ''), CX, DN ? 806 : 820.4);
    ctx.textAlign = 'left';
  }

  function canvasToJpeg(canvas) {
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (blob) {
        if (!blob) return reject(new Error('canvas export failed'));
        var fr = new FileReader();
        fr.onload = function () { resolve(new Uint8Array(fr.result)); };
        fr.onerror = reject;
        fr.readAsArrayBuffer(blob);
      }, 'image/jpeg', 0.9);
    });
  }

  // ন্যূনতম পিডিএফ রাইটার: একটি A4 পেইজে একটি JPEG ছবি
  function jpegToPdf(jpeg, w, h, title, pw, ph) {
    pw = pw || 595.28; ph = ph || 841.89;
    var chunks = [], offsets = [], pos = 0;
    function str(s) {
      var a = new Uint8Array(s.length);
      for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) & 255;
      return a;
    }
    function push(x) { var a = typeof x === 'string' ? str(x) : x; chunks.push(a); pos += a.length; }
    function obj(n, body) { offsets[n] = pos; push(n + ' 0 obj\n' + body + '\nendobj\n'); }
    push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    obj(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pw + ' ' + ph + '] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
    offsets[4] = pos;
    push('4 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + w + ' /Height ' + h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpeg.length + ' >>\nstream\n');
    push(jpeg);
    push('\nendstream\nendobj\n');
    var content = 'q\n' + pw + ' 0 0 ' + ph + ' 0 0 cm\n/Im0 Do\nQ\n';
    obj(5, '<< /Length ' + content.length + ' >>\nstream\n' + content + 'endstream');
    obj(6, '<< /Title (' + String(title).replace(/[()\\]/g, '') + ') /Producer (srijonshil website) >>');
    var xref = pos;
    var x = 'xref\n0 7\n0000000000 65535 f \n';
    for (var i = 1; i <= 6; i++) x += ('0000000000' + offsets[i]).slice(-10) + ' 00000 n \n';
    push(x + 'trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    var total = 0; chunks.forEach(function (c) { total += c.length; });
    var out = new Uint8Array(total), o = 0;
    chunks.forEach(function (c) { out.set(c, o); o += c.length; });
    return out;
  }

  /* আমাদের তৈরি পিডিএফে বসানো JPEG ছবিটি বের করে (রসিদ ছবি আকারে ডাউনলোডের জন্য; কোথাও জমা হয় না) */
  function pdfToJpegBlob(bytes) {
    function find(pat, from) {
      outer: for (var i = from; i <= bytes.length - pat.length; i++) { for (var j = 0; j < pat.length; j++) if (bytes[i + j] !== pat.charCodeAt(j)) continue outer; return i; }
      return -1;
    }
    var d = find('/DCTDecode', 0); if (d < 0) return null;
    var st = find('stream\n', d); if (st < 0) return null; st += 7;
    var en = find('\nendstream', st); if (en < 0) return null;
    if (bytes[st] !== 0xFF || bytes[st + 1] !== 0xD8) return null;
    return new Blob([bytes.subarray(st, en)], { type: 'image/jpeg' });
  }

  function build(data, opts) {
    opts = opts || {};
    var logoUrl = opts.logoUrl || new URL('../assets/img/logo.webp', location.href).href;
    var flagCode = (window.SRIJON_FLAGS || {})[data.country];
    return ensureFonts().then(function () {
      return Promise.all([
        loadImage(logoUrl).catch(function () { return null; }),
        data.photoDataUrl ? loadImage(data.photoDataUrl).catch(function () { return null; }) : Promise.resolve(null),
        flagCode ? loadImage(new URL('../assets/flags/' + flagCode + '.png', location.href).href).catch(function () { return null; }) : Promise.resolve(null),
        loadImage(new URL('../assets/img/logo-qr.png', location.href).href).catch(function () { return null; })
      ]);
    }).then(function (imgs) {
      var canvas = document.createElement('canvas');
      canvas.width = W * SCALE;
      canvas.height = H * SCALE;
      data._flag = imgs[2]; data._qlogo = imgs[3];
      draw(canvas, data, imgs[0], imgs[1]);
      return canvasToJpeg(canvas).then(function (jpeg) {
        var bytes = jpegToPdf(jpeg, canvas.width, canvas.height, 'Srijonshil Tarun Sangha - Membership Form');
        return { bytes: bytes, blob: new Blob([bytes], { type: 'application/pdf' }) };
      });
    });
  }

  function toBase64(bytes) {
    var CH = 0x8000, parts = [];
    for (var i = 0; i < bytes.length; i += CH) {
      parts.push(String.fromCharCode.apply(null, bytes.subarray(i, i + CH)));
    }
    return btoa(parts.join(''));
  }

  window.SrijonPDF = { build: build, toBase64: toBase64, canvasToJpeg: canvasToJpeg, jpegToPdf: jpegToPdf, pdfToJpegBlob: pdfToJpegBlob };
})();
