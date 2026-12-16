# -*- coding: utf-8 -*-
"""বিজয় দিবসের ফটোকার্ড: সদস্য নাম লিখে ও ছবি দিয়ে নিজেই কার্ড বানিয়ে ডাউনলোড করতে পারেন (সব ব্রাউজারেই, সার্ভারে কিছু যায় না)।"""
from site_lib import *


def body():
    return (
        p('মহান বিজয় দিবস উপলক্ষে নিজের নাম লিখে ও ছবি দিয়ে সংগঠনের পক্ষ থেকে শুভেচ্ছা-ফটোকার্ড বানিয়ে ডাউনলোড করুন এবং বন্ধুদের সাথে শেয়ার করুন। '
          'ছবি ও নাম শুধু আপনার ব্রাউজারেই থাকে, কোথাও জমা হয় না।', 'lead')
        + '''<div class="card-tool">
<form class="form-card no-print" id="vForm" onsubmit="return false">
  <h2>কার্ডের তথ্য</h2>
  <div class="grid-form">
    <div class="field span2"><label for="vName">সদস্যের নাম</label><input id="vName" type="text" maxlength="60" autocomplete="off" placeholder="যেমন: জুনেদ আহমদ"></div>
    <div class="field span2"><label for="vPhoto">আপনার ছবি</label><input id="vPhoto" type="file" accept="image/*"></div>
    <div class="field"><label for="vZoom">ছবি বড়-ছোট</label><input id="vZoom" type="range" min="0.4" max="3" step="0.05" value="1"></div>
    <div class="field"><label for="vPx">ছবি ডানে-বামে</label><input id="vPx" type="range" min="-100" max="100" step="1" value="0"></div>
    <div class="field"><label for="vPy">ছবি উপরে-নিচে</label><input id="vPy" type="range" min="-100" max="100" step="1" value="0"></div>
  </div>
  <div id="vStatus" class="status" role="status" aria-live="polite"></div>
  <div class="rcpt-tools">
    <button class="btn btn-primary" type="button" id="vPng">⬇️ কার্ড ডাউনলোড (ছবি)</button>
    <button class="btn btn-outline" type="button" id="vShare">📤 শেয়ার করুন</button>
    <button class="btn btn-outline" type="button" id="vCopy">📋 ক্যাপশন কপি</button>
  </div>
</form>
<div class="card-preview"><figure class="portrait" style="flex:1 1 320px;max-width:520px"><canvas id="cvVictory" width="1362" height="1970"></canvas><figcaption>বিজয় দিবসের ফটোকার্ড</figcaption></figure></div>
</div>'''
    )
