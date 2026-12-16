# -*- coding: utf-8 -*-
"""বিজয় দিবস ফটোকার্ড-২: ছবি দিলে ব্যাকগ্রাউন্ড নিজে মুছে ব্যক্তির কাটা ছবি পোস্টারে বসে (সবই ব্রাউজারে)।"""
from site_lib import *


def body():
    return (
        p('একটি ছবি দিন — ছবির ব্যাকগ্রাউন্ড নিজে মুছে গিয়ে আপনি মহান বিজয় দিবসের পোস্টারে বসে যাবেন। ছবি টেনে (আঙুল বা মাউস দিয়ে) ইচ্ছামত সরান; দুই আঙুলে চিমটি বা মাউসের চাকায় বড়-ছোট করুন। তারপর ডাউনলোড করুন। '
          'ছবি শুধু আপনার ব্রাউজারেই থাকে, কোথাও জমা হয় না।', 'lead')
        + '''<div class="card-tool">
<form class="form-card no-print" id="v2Form" onsubmit="return false">
  <h2>ছবি বসান</h2>
  <div class="grid-form">
    <div class="field span2"><label for="v2Photo">আপনার ছবি (সামনে থেকে, পরিষ্কার আলোয় তোলা পূর্ণ বা অর্ধ-শরীরের ছবি ভালো হয়)</label><input id="v2Photo" type="file" accept="image/*"></div>
    <div class="field span2"><label for="v2Scale">ছবির আকার: <span id="v2ScaleVal">100%</span></label><input id="v2Scale" type="range" min="30" max="250" value="100"></div>
    <div class="field"><label for="v2X">ডানে-বামে</label><input id="v2X" type="range" min="-80" max="80" value="0"></div>
    <div class="field"><label for="v2Y">উপরে-নিচে</label><input id="v2Y" type="range" min="-80" max="80" value="0"></div>
  </div>
  <div id="v2Status" class="status" role="status" aria-live="polite">ছবি নির্বাচন করুন। প্রথমবার ব্যাকগ্রাউন্ড মোছার সরঞ্জাম নামাতে ১০–৩০ সেকেন্ড লাগতে পারে।</div>
  <div class="rcpt-tools">
    <button class="btn btn-primary" type="button" id="v2Png" disabled>⬇️ কার্ড ডাউনলোড (ছবি)</button>
    <button class="btn btn-outline" type="button" id="v2Share" disabled>📤 শেয়ার করুন</button>
    <button class="btn btn-outline" type="button" id="v2Copy">📋 ক্যাপশন কপি</button>
  </div>
</form>
<div class="card-preview"><figure class="portrait" style="flex:1 1 320px;max-width:520px"><canvas id="cvVictory2" width="864" height="1152"></canvas><figcaption>বিজয় দিবস ফটোকার্ড-২</figcaption></figure></div>
</div>'''
    )
