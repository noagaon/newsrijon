# -*- coding: utf-8 -*-
"""বিজয় দিবস ফটোকার্ড-৩: ব্যাকগ্রাউন্ড না মুছে ছবি একটি ফ্রেমে (গোল/বর্গ/লম্বাটে) বসে; সবই ব্রাউজারে।"""
from site_lib import *


def body():
    return (
        p('একটি ছবি দিন, ফ্রেমের আকৃতি বেছে নিন — ছবি মহান বিজয় দিবসের পোস্টারে বসে যাবে। চাইলে ছবি বড়-ছোট ও সরিয়ে ঠিক করে ডাউনলোড করুন। '
          'ছবি শুধু আপনার ব্রাউজারেই থাকে, কোথাও জমা হয় না।', 'lead')
        + '''<div class="card-tool">
<form class="form-card no-print" id="v3Form" onsubmit="return false">
  <h2>ছবি বসান</h2>
  <div class="grid-form">
    <div class="field span2"><label for="v3Photo">আপনার ছবি</label><input id="v3Photo" type="file" accept="image/*"></div>
    <div class="field span2"><label for="v3Shape">ফ্রেমের আকৃতি</label>
      <select id="v3Shape"><option value="round">⚪ গোল</option><option value="square">⬜ বর্গাকার</option><option value="tall">▯ লম্বাটে চারকোণা</option></select></div>
    <div class="field span2"><label for="v3Zoom">ছবির আকার: <span id="v3ZoomVal">100%</span></label><input id="v3Zoom" type="range" min="100" max="300" value="100"></div>
    <div class="field"><label for="v3Px">ডানে-বামে</label><input id="v3Px" type="range" min="-100" max="100" value="0"></div>
    <div class="field"><label for="v3Py">উপরে-নিচে</label><input id="v3Py" type="range" min="-100" max="100" value="0"></div>
  </div>
  <div id="v3Status" class="status" role="status" aria-live="polite">ছবি নির্বাচন করুন, অথবা কার্ডের "ছবি দিন" লেখায় ট্যাপ করুন।</div>
  <div class="rcpt-tools">
    <button class="btn btn-primary" type="button" id="v3Png">⬇️ কার্ড ডাউনলোড (ছবি)</button>
    <button class="btn btn-outline" type="button" id="v3Share">📤 শেয়ার করুন</button>
    <button class="btn btn-outline" type="button" id="v3Copy">📋 ক্যাপশন কপি</button>
  </div>
</form>
<div class="card-preview"><figure class="portrait" style="flex:1 1 320px;max-width:520px"><canvas id="cvVictory3" width="864" height="1152"></canvas><figcaption>বিজয় দিবস ফটোকার্ড-৩</figcaption></figure></div>
</div>'''
    )
