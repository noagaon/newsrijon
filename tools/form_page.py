import re
# -*- coding: utf-8 -*-
"""১২. সদস্য আবেদন পেইজ (ওয়েব ফরমসহ)"""
from site_lib import *

FEES = [('সাধারণ সদস্য', '৫০'), ('প্রবাসী সদস্য', '১০০'), ('দাতা সদস্য', '১,০০০'), ('জুনিয়র সদস্য', '৫০')]

EDUCATION = ['প্রথম', 'দ্বিতীয়', 'তৃতীয়', 'চতুর্থ', 'পঞ্চম', 'পিইসি', 'ষষ্ঠ', 'সপ্তম', 'অষ্টম', 'জেএসসি', 'নবম', 'এসএসসি',
             'একাদশ', 'এইচএসসি', 'ডিপ্লোমা', 'ডিগ্রি পাস', 'অনার্স', 'মাস্টার্স']
PROFESSIONS = ['ছাত্র', 'বেকার', 'ব্যবসায়ী', 'দোকান/ সুপারশপ কর্মচারী', 'শিক্ষক', 'আইনজীবী', 'আইনজীবীর সহকারী', 'কৃষক',
               'গাড়ি চালক', 'সাংবাদিক', 'বাবুর্চি', 'চিকিৎসক', 'ফার্মাসিস্ট', 'নার্স', 'ফ্রিল্যান্সার', 'শ্রমিক/ লেবার', 'দোকানদার', 'দর্জি',
               'অন্যান্য']
BLOOD = ['এ পজিটিভ (A+)', 'এ নেগেটিভ (A-)', 'বি পজিটিভ (B+)', 'বি নেগেটিভ (B-)', 'এবি পজিটিভ (AB+)', 'এবি নেগেটিভ (AB-)',
         'ও পজিটিভ (O+)', 'ও নেগেটিভ (O-)']
RELIGION = ['ইসলাম', 'হিন্দু', 'বৌদ্ধ', 'খ্রিষ্টান']


def opts(items, placeholder='— নির্বাচন করুন —'):
    return '<option value="">%s</option>' % esc(placeholder) + ''.join('<option>%s</option>' % esc(i) for i in items)


PARA = ['দক্ষিণপাড়া', 'উত্তরপাড়া', 'পূর্বপাড়া', 'পশ্চিমপাড়া', 'মাঝপাড়া', 'গাঙপাড়া']


def pick(prefix, key, label, options, required=True, other_hint='অন্য হলে এখানে লিখুন'):
    """ড্রপডাউন + 'অন্য' নির্বাচন করলে লেখার বক্স"""
    o = ''.join('<option>%s</option>' % esc(x) for x in options)
    req = ' <span class="req">*</span>' if required else ''
    return ('<div class="field"><label for="%(p)s%(k)s">%(l)s%(r)s</label>'
            '<select id="%(p)s%(k)s" name="%(p)s%(k)s"%(rq)s><option value="">— নির্বাচন করুন —</option>%(o)s<option value="__other">অন্য</option></select>'
            '<input id="%(p)s%(k)sOther" name="%(p)s%(k)sOther" type="text" maxlength="80" placeholder="%(h)s" hidden></div>') % {
        'p': prefix, 'k': key, 'l': esc(label), 'r': req, 'rq': ' required' if required else '', 'o': o, 'h': esc(other_hint)}


def addr_block(prefix, title):
    """স্থায়ী/বর্তমান ঠিকানার ফিল্ডসমূহ"""
    return '''<fieldset class="addr" id="%(p)sBlock">
  <legend>%(t)s</legend>
  <div class="row-2">
    <div class="field"><label for="%(p)sDiv">বিভাগ <span class="req">*</span></label><select id="%(p)sDiv" name="%(p)sDiv" required><option value="">— নির্বাচন করুন —</option></select></div>
    <div class="field"><label for="%(p)sDist">জেলা <span class="req">*</span></label><select id="%(p)sDist" name="%(p)sDist" required disabled><option value="">— আগে বিভাগ নির্বাচন করুন —</option></select></div>
  </div>
  <div class="row-2 addr-loc" id="%(p)sLoc">
    <div class="field loc-upa"><label for="%(p)sUpa">উপজেলা/ সিটি কর্পোরেশন <span class="req">*</span></label><select id="%(p)sUpa" name="%(p)sUpa" required disabled><option value="">— আগে জেলা নির্বাচন করুন —</option></select></div>
    <div class="field loc-union" id="%(p)sUnionWrap" hidden><label for="%(p)sUnion">ইউনিয়ন <span class="req">*</span></label><div class="suffix-wrap"><input id="%(p)sUnion" name="%(p)sUnion" type="text" maxlength="80" placeholder="যেমন: ৬ নং টুকেরবাজার"><span class="suffix">ইউনিয়ন পরিষদ</span></div></div>
    <div class="field loc-ward" id="%(p)sWardWrap" hidden><label for="%(p)sWard">ওয়ার্ড <span class="req">*</span></label><select id="%(p)sWard" name="%(p)sWard"><option value="">— নির্বাচন করুন —</option></select><input id="%(p)sWardText" name="%(p)sWardText" type="text" maxlength="40" placeholder="ওয়ার্ড নম্বর লিখুন" hidden></div>
    <div class="field loc-thana"><label for="%(p)sThana">থানা <span class="req">*</span></label><select id="%(p)sThana" name="%(p)sThana" required disabled><option value="">— আগে জেলা নির্বাচন করুন —</option></select></div>
  </div>
  <div class="row-3">
    %(po)s
    %(vil)s
    %(para)s
  </div>
</fieldset>''' % {'p': prefix, 't': title,
                  'po': pick(prefix, 'PO', 'পোস্ট অফিস', ['টুকেরবাজার, সিলেট-৩১০০']),
                  'vil': pick(prefix, 'Village', 'গ্রাম', ['নোয়াগাঁও']),
                  'para': pick(prefix, 'Para', 'পাড়া', PARA, required=False)}


def membership_body(donor=False):
    fee_cards = ''.join('<div class="fee"><span>%s</span><strong>%s টাকা</strong></div>' % (esc(a), esc(b)) for a, b in FEES if (a == 'দাতা সদস্য') == donor)
    tips = ul([
        'সংগঠনের লক্ষ্য, উদ্দেশ্য ও নীতিমালা ভালোভাবে জানুন।',
        'নিজের আগ্রহ, দক্ষতা ও সময়ের সঙ্গে সামঞ্জস্য রেখে দায়িত্ব নেওয়ার মানসিকতা তৈরি করুন।',
        'আবেদনপত্রে সঠিক ও প্রয়োজনীয় তথ্য প্রদান করুন।',
        'সদস্য হওয়ার পর নিয়মিত অংশগ্রহণ ও দায়িত্বশীলতার মাধ্যমে নিজের ভূমিকা পালন করুন।',
        'মতের ভিন্নতাকে সম্মান করে দলগতভাবে কাজ করার মানসিকতা রাখুন।'])
    intro = (
        '<h2 class="sub-title">অংশগ্রহণ থেকে পরিবর্তনের পথে</h2>'
        + p('একটি সংগঠনের শক্তি শুধু তার নিয়ম-কাঠামো বা কার্যক্রমে নয়; বরং তার সবচেয়ে বড় শক্তি হলো তার সদস্যরা। একজন সদস্য হওয়া মানে শুধু একটি তালিকায় নিজের নাম যুক্ত করা নয়—এটি একটি মূল্যবোধ, দায়িত্ব ও ইতিবাচক পরিবর্তনের সঙ্গে নিজেকে যুক্ত করার অঙ্গীকার।', 'lead')
        + p('আপনি যদি মনে করেন, আপনার সময়, মেধা, অভিজ্ঞতা ও সামর্থ্য কোনো ভালো কাজে অবদান রাখতে পারে, তাহলে সদস্য হওয়ার আবেদন হতে পারে সেই পথচলার প্রথম ধাপ।')
        + card('সদস্য হওয়ার আগে কিছু বিষয় মনে রাখা জরুরি—', tips, icon='📝')
        + p('আপনার অংশগ্রহণ হয়তো আজ ছোট মনে হতে পারে, কিন্তু সম্মিলিতভাবে সেই ছোট ছোট অবদানই গড়ে তুলতে পারে একটি শক্তিশালী, মানবিক ও কার্যকর সংগঠন।')
        + '<div class="callout">' + p('তাই শুধু সদস্য হওয়ার জন্য নয়—একটি সুন্দর উদ্দেশ্যের অংশ হওয়ার জন্য আবেদন করুন। আপনার সততা, সময় ও সামর্থ্যই হোক আগামীর ইতিবাচক পরিবর্তনের শক্তি।') + '</div>'
        + '<h2 class="sub-title" id="apply">আবেদন ফরম</h2>'
        + p('সদস্য হতে নির্ধারিত আবেদন ফরম পূরণ করুন।')
        + '<h3>সদস্যপদের আবেদন ফি</h3><div class="fees">%s</div>' % fee_cards
    )

    permit = '''
<section class="permit" id="permitBox" aria-labelledby="permitTitle">
  <h2 id="permitTitle">অনুমতি নিন</h2>
  <p class="small">আবেদন জমা দিতে সংগঠনের অনুমতি লাগে। নাম ও ফোন নম্বর দিয়ে অনুমতির অনুরোধ পাঠান। অনুমতির অপেক্ষায় না থেকে নিচের ফরমটি এখনই পূরণ করে রাখতে পারেন; অনুমতি পেলে "জমা দিন" বাটন চালু হবে।</p>
  <div class="field sug-wrap"><label for="permitName">১। নাম (বাংলায়) এনআইডি অনুযায়ী: <span class="req">*</span> <small class="inl">(নাম বাংলা ভাষা ব্যতীত অন্য কোন ভাষা ব্যবহার করা যাবে না)</small></label><input id="permitName" type="text" maxlength="100" autocomplete="off" lang="bn"><div class="sug" id="permitSug" role="listbox" hidden></div><small class="hint-warn" id="permitNameHint" hidden>বাংলায় লিখুন</small></div>
  <div class="row-2">
    <div class="field"><label for="permitFather">২। পিতার নাম: <span class="req">*</span></label><input id="permitFather" type="text" maxlength="100" autocomplete="off" lang="bn"><small class="hint-warn" id="permitFatherHint" hidden>বাংলায় লিখুন</small></div>
    <div class="field"><label for="permitPhone">৩। ফোন নম্বর: <span class="req">*</span></label><input id="permitPhone" type="tel" inputmode="tel" maxlength="20" autocomplete="tel"><small>বাংলা বা ইংরেজি, যেকোনো ভাষায় লিখতে পারবেন</small></div>
  </div>
  <div class="field"><label for="permitType">৪। সদস্য ধরণ: <span class="req">*</span></label>
    <select id="permitType">@@PERMIT_OPTS@@</select>
    <small>এটি মূল ফরমে নিজে থেকে বসে যাবে</small></div>
  <div class="field cap-row"><label for="capAns">নিরাপত্তা প্রশ্ন: <strong id="capQ">…</strong> = ? <span class="req">*</span></label>
    <div class="cap-line"><input id="capAns" type="text" inputmode="numeric" maxlength="4" autocomplete="off"><button type="button" class="linklike" id="capRefresh">নতুন প্রশ্ন</button></div></div>
  <input type="text" id="permitWebsite" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
  <div class="permit-act"><button type="button" class="btn btn-round" id="permitBtn">অনুমতির জন্য পাঠান</button> <button type="button" class="btn btn-outline btn-round" id="permitReset" hidden>অনুরোধ বাতিল করে নতুন করুন</button></div>
  <div id="permitStatus" class="status" role="status" aria-live="polite"></div>
</section>
'''

    form = '''
<form id="applyForm" class="form-card apply" novalidate autocomplete="on">
  <div class="form-head">
    <img src="../assets/img/logo-small.webp" width="64" height="74" alt="">
    <div>
      <p class="bismillah">বিসমিল্লাহির রাহমানির রাহীম</p>
      <h2>সৃজনশীল তরুণ সংঘ</h2>
      <p class="en">SRIJONSHIL TARUN SANGHA</p>
      <p class="small">নোয়াগাঁও, টুকের বাজার, ৩৯ নং ওয়ার্ড, সিলেট সিটি কর্পোরেশন, সিলেট।</p>
      <p class="small"><strong>স্থাপিত: ২০১১ ই.</strong></p>
    </div>
  </div>
  <div class="pill">সদস্য নিবন্ধন ফরম</div>

  <p class="warn" role="note">সতর্কতা: অনুগ্রহ করে ছবির ব্যাকগ্রাউন্ড একক কালারে রাখবেন।</p>

  <div class="row-2">
    <div class="field"><label for="formNo">ফরম নম্বর</label><input id="formNo" type="text" readonly value="স্বয়ংক্রিয়" aria-describedby="formNoHelp"><small id="formNoHelp">জমা দেওয়ার সময় স্বয়ংক্রিয়ভাবে তৈরি হবে</small></div>
    <div class="field"><label for="memberNo">সদস্য নম্বর</label><input id="memberNo" type="text" readonly placeholder="অফিস কর্তৃক পূরণীয়" tabindex="-1"></div>
  </div>

  <div class="row-3">
    <div class="field"><label for="memberType">১। সদস্য ধরণ <span class="req">*</span></label>
      <select id="memberType" name="memberType" required>
@@TYPE_OPTS@@
      </select></div>
    <div class="field"><label for="reference">সূত্র/সুপারিশ <span class="req">*</span></label>
      <select id="reference" name="reference" required>
        <option value="none">কোন সূত্র/সুপারিশ নেই</option>
        <option value="junior">জুনিয়র সদস্য ছিলাম</option>
        <option value="general">সাধারণ সদস্য ছিলাম</option>
        <option value="expat">প্রবাসী সদস্য ছিলাম</option>
        <option value="donor">দাতা সদস্য ছিলাম</option>
        <option value="former">পূর্বের সদস্য</option>
      </select></div>
    <div class="field" id="refProofWrap" hidden><label for="refProof">সূত্র/সুপারিশ প্রমাণক <span class="req">*</span></label><select id="refProofSel"><option value="">— তালিকা থেকে বাছাই করুন —</option></select><input id="refProof" name="refProof" type="text" maxlength="120" placeholder="সদস্যের নাম ও সদস্য নম্বর লিখুন" hidden><small>"সদস্য তালিকা" থেকে আপনার আগের সদস্যপদ বাছাই করুন; তালিকায় না থাকলে "অন্য" বেছে নিজ হাতে লিখুন</small></div>
    <div class="field"><label for="fee">২। নিবন্ধন ফি</label><input id="fee" type="text" readonly placeholder="সদস্য ধরণ নির্বাচন করুন"><small id="feeNote" hidden>সূত্র/সুপারিশের জন্য ২০%% ছাড় প্রযোজ্য</small></div>
  </div>

  <div class="field"><label for="nameBn">৩। নাম (বাংলায়) এনআইডি অনুযায়ী <span class="req">*</span></label><input id="nameBn" name="nameBn" type="text" maxlength="100" required autocomplete="off" lang="bn"><small class="hint-warn" id="nameBnHint" hidden>শুধু বাংলা অক্ষর লিখুন।</small></div>
  <div class="field"><label for="nameEn">৪। নাম (ইংরেজিতে) এনআইডি অনুযায়ী <span class="req">*</span></label><input id="nameEn" name="nameEn" type="text" maxlength="100" required style="text-transform:uppercase" lang="en"><small class="hint-warn" id="nameEnHint" hidden>শুধু ইংরেজি অক্ষর লিখুন।</small></div>
  <div class="row-2">
    <div class="field"><label for="father">৫। পিতার নাম <span class="req">*</span></label><input id="father" name="father" type="text" maxlength="100" required></div>
    <div class="field"><label for="mother">৬। মাতার নাম <span class="req">*</span></label><input id="mother" name="mother" type="text" maxlength="100" required></div>
  </div>
  <div class="row-3">
    <div class="field"><label for="dob">৭। জন্ম তারিখ <span class="req">*</span></label><input id="dob" name="dob" type="date" required></div>
    <div class="field"><label for="gender">৮। লিঙ্গ <span class="req">*</span></label><select id="gender" name="gender" required>%(gender)s</select></div>
    <div class="field"><label for="religion">৯। ধর্ম <span class="req">*</span></label><select id="religion" name="religion" required>%(rel)s<option value="__other">অন্য</option></select>
      <input id="religionOther" name="religionOther" type="text" maxlength="40" placeholder="অন্য হলে এখানে লিখুন" hidden></div>
  </div>
  <div class="row-2">
    <div class="field"><label for="blood">১০। রক্ত গ্রুপ</label><select id="blood" name="blood">%(blood)s</select></div>
    <div class="field"><label for="education">১১। শিক্ষাগত যোগ্যতা (সর্বশেষ পাশকৃত শ্রেণি) <span class="req">*</span></label>
      <select id="education" name="education" required>%(edu)s<option value="__other">অন্য</option></select>
      <input id="educationOther" name="educationOther" type="text" maxlength="80" placeholder="অন্য হলে এখানে লিখুন" hidden></div>
  </div>
  <div class="row-2">
    <div class="field"><label for="profession">১২। পেশা <span class="req">*</span></label>
      <select id="profession" name="profession" required>%(prof)s<option value="__other">অন্য</option></select>
      <input id="professionOther" name="professionOther" type="text" maxlength="80" placeholder="অন্য হলে এখানে লিখুন" hidden></div>
    <div class="field"><label for="nid">১৩। জাতীয় পরিচয় পত্র (এনআইডি) নম্বর <span class="req" id="nidReq">*</span></label><input id="nid" name="nid" type="text" inputmode="numeric" maxlength="20"><small id="nidHelp">সাধারণ সদস্যের জন্য বাধ্যতামূলক</small></div>
  </div>
  <div class="field" id="birthRegWrap" hidden><label for="birthReg">জন্মনিবন্ধন সনদ নম্বর</label><input id="birthReg" name="birthReg" type="text" inputmode="numeric" maxlength="25"><small>জুনিয়র সদস্যের জন্য এনআইডি অথবা জন্মনিবন্ধন সনদ নম্বর — যেকোনো একটি দেওয়া বাধ্যতামূলক</small></div>
  <div class="row-3">
    <div class="field"><label for="phone">১৪। ফোন নম্বর</label><input id="phone" name="phone" type="tel" inputmode="tel" maxlength="20" autocomplete="tel"></div>
    <div class="field"><label for="whatsapp">১৫। ওয়াটসঅ্যাপ নম্বর</label><input id="whatsapp" name="whatsapp" type="tel" inputmode="tel" maxlength="20"></div>
    <div class="field"><label for="email">১৬। ইমেইল ঠিকানা</label><input id="email" name="email" type="email" maxlength="120" autocomplete="email" inputmode="email"><small>ইমেইল শুধু ইংরেজি ভাষায় লিখুন</small><small class="hint-warn" id="emailHint" hidden>ইংরেজিতে লিখুন</small></div>
  </div>

  <h3 class="addr-title">১৭। স্থায়ী ঠিকানা</h3>
  %(perm)s

  <h3 class="addr-title">১৮। বর্তমান ঠিকানা</h3>
  <div id="curForeign" hidden>
    <p class="small muted">প্রবাসী সদস্য — বর্তমান বসবাসের দেশ বাছাই করুন। দেশ অনুযায়ী নিচের ঘরগুলোর নাম বদলে যাবে; যেগুলো আপনার দেশে প্রযোজ্য নয় সেগুলো ফাঁকা রাখতে পারেন।</p>
    <div class="row-2">
      <div class="field"><label for="cfCountry">বর্তমান বসবাসের দেশ <span class="req">*</span></label><select id="cfCountry"><option value="">— নির্বাচন করুন —</option></select></div>
      <div class="field" id="cfL1w" hidden><label for="cfL1" id="cfL1l">রাজ্য/প্রদেশ <small>(ঐচ্ছিক)</small></label><input id="cfL1" type="text" maxlength="80"></div>
    </div>
    <div class="row-2">
      <div class="field" id="cfL2w" hidden><label for="cfL2" id="cfL2l">জেলা/কাউন্টি <small>(ঐচ্ছিক)</small></label><input id="cfL2" type="text" maxlength="80"></div>
      <div class="field" id="cfL3w" hidden><label for="cfL3" id="cfL3l">শহর/নগর <small>(ঐচ্ছিক)</small></label><input id="cfL3" type="text" maxlength="80"></div>
    </div>
    <div class="row-2">
      <div class="field" id="cfLinew" hidden><label for="cfLine">এলাকা/রাস্তা/বাসার ঠিকানা <small>(ঐচ্ছিক)</small></label><input id="cfLine" type="text" maxlength="120"></div>
      <div class="field" id="cfPostw" hidden><label for="cfPost">ডাকঘর/পোস্টকোড/জিপ <small>(ঐচ্ছিক)</small></label><input id="cfPost" type="text" maxlength="30"></div>
    </div>
  </div>
  <div class="radio-row" id="curRadios" role="radiogroup" aria-label="বর্তমান ঠিকানা">
    <label class="radio"><input type="radio" name="addrSame" value="same" checked> স্থায়ী ও বর্তমান ঠিকানা একই</label>
    <label class="radio"><input type="radio" name="addrSame" value="diff"> বর্তমান ঠিকানা ভিন্ন</label>
  </div>
  <div id="curWrap" hidden>%(cur)s</div>

  <div class="row-2" id="countryRow">
    <div class="field"><label for="countryType">১৯। বর্তমান বসবাসরত দেশের নাম <span class="req">*</span></label><select id="countryType" name="countryType" required><option value="">— নির্বাচন করুন —</option><option value="bd">বাংলাদেশ</option><option value="abroad">প্রবাসী</option></select></div>
    <div class="field" id="countryWrap" hidden><label for="country">প্রবাসের দেশ <span class="req">*</span></label><select id="country" name="country"><option value="">— নির্বাচন করুন —</option></select></div>
  </div>

  <div class="field"><label for="photo">২০। ছবি দিন <span class="req">*</span> <small>(JPG/PNG)</small></label>
    <input id="photo" name="photo" type="file" accept="image/*" required>
    <div class="photo-preview" id="photoPreview" hidden><img alt="আপনার ছবির প্রিভিউ" id="photoImg"><span id="photoInfo"></span></div></div>

  <div class="pledge">
    <h3>অঙ্গীকারনামা</h3>
    <p>আমি <span class="pledge-blank" aria-hidden="true"></span> এই মর্মে স্বেচ্ছায় ও স্বজ্ঞানে স্বীকার করছি যে, আমার দেওয়া উপরোল্লিখিত তথ্যসমূহ সত্য ও নির্ভুল। আমি অঙ্গীকার করছি যে, আমি "সৃজনশীল তরুণ সংঘ" -এর গঠনতন্ত্র ও কার্যকরী কমিটির সকল সিদ্ধান্ত মেনে চলবো, সংগঠন ও গঠনতন্ত্র বহির্ভূত কোন কাজ করবো না। গঠনতন্ত্র ও সংগঠন বিরোধী কোন কাজে লিপ্ত থাকলে বা প্রমাণিত হলে কর্তৃপক্ষ আমার বিরুদ্ধে যে ব্যবস্থা গ্রহণ করবেন তা মেনে নিতে বাধ্য থাকবো, এতে আমার কোন আপত্তি থাকবে না।</p>
    <label class="check"><input type="checkbox" id="agree" name="agree" required> আমি উপরের অঙ্গীকারনামার সাথে একমত <span class="req">*</span></label>
  </div>

  <input type="text" name="website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
  <div id="applyStatus" class="status" role="status" aria-live="polite"></div>
  <button class="btn btn-primary btn-lg" type="submit" id="applySubmit" disabled>জমা দিন</button>
  <p class="small muted" id="submitHint">অনুমতি পাওয়ার পর “জমা দিন” বাটন চালু হবে।</p>
  <p class="small muted">জমা দিলে আপনার আবেদনের একটি পিডিএফ কপি তৈরি হয়ে আপনার ডিভাইসে ডাউনলোড হবে এবং সংগঠনের কাছে সংরক্ষিত হবে।</p>
</form>

<section class="success" id="applySuccess" hidden>
  <div class="success-ico" aria-hidden="true">✅</div>
  <h2>আপনার আবেদন সফলভাবে জমা হয়েছে</h2>
  <p>ফরম নম্বর: <strong id="successFormNo"></strong></p>
  <p>আপনার আবেদন ফরমের পিডিএফ কপি স্বয়ংক্রিয়ভাবে ডাউনলোড না হলে নিচের বাটনে চাপ দিন। ফরমটি প্রিন্ট করে স্বাক্ষর করে সংগঠনের কার্যালয়ে জমা দিন।</p>
  <p>সদস্যপদে আবেদন করার জন্য আপনাকে অসংখ্য ধন্যবাদ। পরবর্তী আপডেট পেতে আমাদের সাথেই থাকুন।</p>
  <div class="btn-row"><a class="btn btn-primary" id="downloadPdf" href="#" download>পিডিএফ ডাউনলোড করুন</a><a class="btn btn-outline" href="../index.html">হোম পেইজে ফিরুন</a></div>
</section>
''' % {
        'gender': opts(['পুরুষ', 'মহিলা']),
        'blood': opts(BLOOD),
        'edu': opts(EDUCATION),
        'prof': opts(PROFESSIONS),
        'rel': opts(RELIGION),
        'perm': addr_block('perm', 'স্থায়ী ঠিকানা'),
        'cur': addr_block('cur', 'বর্তমান ঠিকানা'),
    }
    ph = '<option value="">— নির্বাচন করুন —</option>'
    if donor:      # দাতা ফরম: শুধু দাতা সদস্য
        pop = to = '<option value="donor" selected>দাতা সদস্য</option>'
    else:
        pop = ph + '<option value="general">(ক) সাধারণ সদস্য</option><option value="expat">(খ) প্রবাসী সদস্য</option><option value="junior">(গ) জুনিয়র সদস্য</option>'
        to = ph + '\n        <option value="general">(ক) সাধারণ সদস্য</option>\n        <option value="expat">(খ) প্রবাসী সদস্য</option>\n        <option value="junior">(গ) জুনিয়র সদস্য</option>\n'
    permit = permit.replace('@@PERMIT_OPTS@@', pop)
    form = form.replace('@@TYPE_OPTS@@', to)
    if donor:
        return '<div id="formArea">' + donor_form(permit, form) + '</div>'

    return intro + '<div id="formArea">' + permit + form + '</div>'


REQ = re.compile(r' ?<span class="req"[^>]*>\*</span>')


def donor_form(permit, form):
    """দাতা নিবন্ধন ফরম: অনুমতি নেই, সূত্র/সুপারিশ নেই, বর্তমান ঠিকানা আগে, শুধু ৫টি বাধ্যতামূলক (লাল *)"""
    permit = permit.replace('<section class="permit"', '<section class="permit" hidden', 1)   # JS-এর জন্য DOM থাকে, কিন্তু দেখা যায় না
    f = form
    f = f.replace('<div class="pill">সদস্য নিবন্ধন ফরম</div>', '<div class="pill">দাতা নিবন্ধন ফরম</div>', 1)
    f = f.replace('<form id="applyForm"', '<form id="applyForm" data-donor="1"', 1)
    # সদস্য ধরণ লুকানো (দাতা), তার জায়গায় "ধরণ" ড্রপডাউন; সূত্র/সুপারিশ লুকানো
    f = re.sub(r'<div class="field"><label for="memberType">.*?</select></div>',
               '<div class="field"><label for="donorKind">ধরণ</label><select id="donorKind" name="donorKind">'
               '<option value="noagaon">নোয়াগাঁও গ্রামের</option><option value="other">অন্য গ্রাম/মহল্লা/এলাকার</option></select>'
               '<div hidden><select id="memberType" name="memberType"><option value="donor" selected>দাতা সদস্য</option></select></div></div>', f, count=1, flags=re.S)
    f = re.sub(r'<div class="field"><label for="reference">.*?</select></div>',
               '<div hidden><select id="reference" name="reference"><option value="none" selected>কোন সূত্র/সুপারিশ নেই</option></select></div>', f, count=1, flags=re.S)
    f = f.replace('<div class="field" id="refProofWrap" hidden>', '<div class="field" id="refProofWrap" hidden style="display:none">', 1)
    # নম্বর বাদ, তারকা বাদ
    f = re.sub(r'(<label[^>]*>)[০-৯]+। ', r'\1', f)
    f = REQ.sub('', f)
    # বর্তমান ঠিকানা আগে (সবসময় দৃশ্যমান), তারপর স্থায়ী ঠিকানা (ঐচ্ছিক)
    i = f.index('<h3 class="addr-title">'); j = f.index('<div class="row-2" id="countryRow">')
    cur = REQ.sub('', addr_block('cur', 'বর্তমান ঠিকানা'))
    perm = REQ.sub('', addr_block('perm', 'স্থায়ী ঠিকানা'))
    forgn = f[f.index('<div id="curForeign" hidden>'):f.index('<div class="radio-row" id="curRadios"')]
    mid = ('<h3 class="addr-title">বর্তমান ঠিকানা <span class="req">*</span></h3>\n' + forgn +
           '<div id="curWrap">' + cur + '</div>\n'
           '<h3 class="addr-title">স্থায়ী ঠিকানা</h3>\n'
           '<div class="radio-row" id="curRadios" role="radiogroup" aria-label="স্থায়ী ঠিকানা">'
           '<label class="radio"><input type="radio" name="addrSame" value="same" checked> স্থায়ী ঠিকানা বর্তমান ঠিকানার অনুরূপ</label>'
           '<label class="radio"><input type="radio" name="addrSame" value="diff"> স্থায়ী ঠিকানা ভিন্ন</label></div>\n'
           '<div id="permWrap" hidden>' + perm + '</div>\n\n  ')
    f = f[:i] + mid + f[j:]
    for fid in ('nameBn', 'father', 'profession', 'phone'):
        f = re.sub(r'(<label for="%s">[^<]*)(</label>)' % fid, r'\1 <span class="req">*</span>\2', f, count=1)
    f = f.replace('অনুমতি পাওয়ার পর “জমা দিন” বাটন চালু হবে।', '')
    f = f.replace('জমা দিন</button>', 'জমা দিন</button>', 1)
    f = f.replace('এই মর্মে', 'এই মর্মে', 1)
    return permit + f


FORM_SCRIPTS = '''<script src="../config.js"></script>
<script src="../assets/js/members.js"></script>
<script src="../assets/js/flags.js"></script>
<script src="../assets/js/qr.js"></script>
<script src="../assets/js/pdf-form.js" defer></script>
<script src="../assets/js/apply.js" defer></script>'''
