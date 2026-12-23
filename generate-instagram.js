#!/usr/bin/env node
/**
 * Instagram post image generator — 1080×1080px (square) + 1080×1350px (4:5 portrait for lists)
 * 10 visual/copy variants per quiz and per tool.
 * Run: node generate-instagram.js
 *
 * Same palettes and content as generate-pins.js, adapted for Instagram square format.
 */

const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')

// ── PALETTE TOKENS ────────────────────────────────────────────────────────────

const P = {
  A: { bg: '#FAF7F2', text: '#1A1612', accent: '#8B6239', secondary: '#C4A882' },
  B: { bg: '#1C1410', text: '#F5EFE6', accent: '#C4A882', secondary: '#8B6239' },
  C: { bg: '#EEF0E9', text: '#2A2A22', accent: '#7B8C6E', secondary: '#C9B99A' },
  D: { bg: '#FFFFF8', text: '#141414', accent: '#8B6239', secondary: '#141414' },
  E: { bg: '#7B6E9A', text: '#F0EBF8', accent: '#D4C6EC', secondary: '#5A5075' },
  F: { bg: '#3A1420', text: '#F0DED0', accent: '#D4A07A', secondary: '#6B2A3A' },
  G: { bg: '#5A6B52', text: '#EEE8DC', accent: '#C4B890', secondary: '#3D4C35' },
  H: { bg: '#E8A090', text: '#3A1A14', accent: '#3A1A14', secondary: '#C4705A' },
  I: { bg: '#2A0A18', text: '#F0DED0', accent: '#C49060', secondary: '#6B1A28' },
  J: { bg: '#C47535', text: '#FFF5E8', accent: '#FFF5E8', secondary: '#8B4A1A' },
}

const PALETTE_MAP = {
  'shadow-archetype':          'F',
  'shadow-work':               'F',
  'was-it-abuse':              'I',
  'cptsd':                     'I',
  'dissociation':              'I',
  'mother-wound':              'H',
  'emotional-neglect':         'H',
  'low-maintenance':           'H',
  'fawn-response':             'H',
  'father-wound':              'B',
  'anxious-attachment':        'E',
  'attachment-style':          'E',
  'core-wound':                'E',
  'feminine-wealth-archetype': 'E',
  'highly-sensitive':          'C',
  'generational-trauma':       'C',
  'cen':                       'C',
  'decision-filter':           'A',
  'affirmations':              'A',
  'what-version-of-you-is-running': 'G',
  'nervous-system-state':      'J',
  'check-in':                  'J',
  'healing-phase':             'G',
  'waiting-or-healing':        'G',
  'self-confrontation-audit':  'I',
}

function pal(slug) { return P[PALETTE_MAP[slug] || 'A'] }

// ── DATA ──────────────────────────────────────────────────────────────────────

const quizzes = [
  { slug:'mother-wound', title:'Do You Have the Mother Wound?', nSigns:8, nQ:6, topic:'Mother Wound', short:'mother wound',
    emo:"can't feel like enough no matter what you do", why:'you people-please and can never feel like enough',
    save:"you people-please or struggle to feel loved", symp:"your mother wound is running your relationships",
    id:"If you can't feel like enough — read this.", edu:'What the Mother Wound actually looks like',
    kw:'mother wound quiz signs of mother wound mother wound symptoms mother wound healing',
    signs:["You feel responsible for other people's emotions","You struggle to receive love without earning it","Receiving care makes you uncomfortable","You apologize for taking up space","Your inner voice sounds critical, not kind","You feel like you are never enough","You over-give to feel worthy of connection","You silence your own needs automatically"] },
  { slug:'father-wound', title:'Do You Have the Father Wound?', nSigns:7, nQ:6, topic:'Father Wound', short:'father wound',
    emo:"struggle with authority or being seen", why:'you self-sabotage your success',
    save:"you struggle to feel safe being visible", symp:"your father wound is shaping your ambition",
    id:"If you shrink before success — read this.", edu:'What the Father Wound actually looks like',
    kw:'father wound quiz father wound symptoms father wound healing absent father trauma',
    signs:["You self-sabotage when success feels close","Authority figures trigger anxiety in you","Being seen feels dangerous","You need approval to trust your own choices","You shrink your ambitions without knowing why","Conflict with men feels disproportionately charged","You equate love with unpredictability"] },
  { slug:'was-it-abuse', title:'Was It Abuse?', nSigns:9, nQ:8, topic:'Emotional Abuse', short:'emotional abuse',
    emo:"question whether what happened was real", why:'you keep minimizing what happened to you',
    save:"you question your own experience", symp:"you were in an emotionally abusive relationship without knowing",
    id:"If you're still questioning whether it counts — read this.", edu:'The signs of covert emotional abuse',
    kw:'was it abuse quiz emotional abuse quiz narcissistic abuse test covert abuse signs',
    signs:["You apologize for things that aren't your fault","Your feelings are dismissed as overreactions","You feel responsible for their emotions","You walk on eggshells","You doubt your own memory of events","You feel confused about what happened","Affection comes after punishment","They deny things you clearly remember","You feel worse about yourself since meeting them"] },
  { slug:'shadow-archetype', title:'What Is Your Shadow Archetype?', nSigns:6, nQ:8, topic:'Shadow Archetype', short:'shadow archetype',
    emo:"notice patterns you can't explain", why:'you keep attracting the same situations',
    save:"you're doing shadow work", symp:"your shadow is running your life",
    id:"If your patterns keep repeating — this is why.", edu:'What your shadow archetype reveals about you',
    kw:'shadow archetype quiz shadow work quiz shadow self quiz Jungian shadow quiz',
    signs:["You judge others for traits you secretly share","You feel intense envy you can't explain","Your strongest reactions point to your shadow","You project your fears onto the people closest to you","Certain people trigger a reaction far bigger than the situation","You repeat a pattern you swore you'd never repeat"] },
  { slug:'healing-phase', title:'What Phase of Healing Are You In?', nSigns:6, nQ:6, topic:'Healing Phase', short:'healing',
    emo:"healing feels circular or stuck", why:"your healing feels like it's going in circles",
    save:"healing feels overwhelming right now", symp:"you're applying the wrong tool for your healing phase",
    id:"If healing feels like it's not working — read this.", edu:'The 3 stages of trauma healing — which one are you in?',
    kw:'healing phase quiz trauma healing stages healing journey quiz trauma recovery stages',
    signs:["Your body is calm but your mind still replays the past","You feel you've healed but the patterns keep returning","Triggers still feel as sharp as the original wound","You can describe the wound but can't feel it yet","You feel disconnected from the healing work","Processing feels complete but integration hasn't landed"] },
  { slug:'low-maintenance', title:'Were You Trained to Be Low Maintenance?', nSigns:7, nQ:6, topic:'Low-Maintenance Conditioning', short:'low-maintenance conditioning',
    emo:"feel guilty for having needs", why:'you feel guilty for having needs',
    save:"you were called 'easy' or 'low maintenance'", symp:"you were conditioned to suppress your needs",
    id:"If you feel guilty for needing anything — read this.", edu:'What low-maintenance conditioning actually looks like',
    kw:'low maintenance quiz trained to be low maintenance people pleasing quiz fawn response quiz',
    signs:["You apologize for having needs","You minimize your own discomfort so others won't worry","You feel guilty when you can't help someone","You're told you're 'easy' or 'chill'","You struggle to ask for what you need","You feel like a burden when you're struggling","You became the person who needs nothing"] },
  { slug:'generational-trauma', title:'Do You Carry Generational Trauma?', nSigns:8, nQ:8, topic:'Generational Trauma', short:'generational trauma',
    emo:"sense your family's wounds living in you", why:"you repeat your family's patterns without knowing",
    save:"you're trying to break generational cycles", symp:"generational trauma is shaping your life",
    id:"If you feel like you're carrying more than just yours — read this.", edu:'What generational trauma actually looks like in a person',
    kw:'generational trauma quiz intergenerational trauma do i have generational trauma ancestral trauma',
    signs:["Your family's emotional climate is running your responses","You repeat patterns you watched your parents live","Certain emotions were never allowed in your household","You carry shame that doesn't feel like yours","Your nervous system reacts before you can think","Specific family wounds repeat across generations","Money, worth, and love follow scripts you didn't write","The same relationship pattern appears in multiple family members"] },
  { slug:'waiting-or-healing', title:'Are You Waiting or Healing?', nSigns:6, nQ:6, topic:'Real Healing', short:'real vs performed healing',
    emo:"wonder if you're actually healing or just managing", why:"you feel stuck despite doing the work",
    save:"you've been 'in healing mode' for a while", symp:"you might be waiting instead of healing",
    id:"If you're doing all the things but nothing's shifting — read this.", edu:'The difference between waiting and healing',
    kw:'waiting or healing quiz performing healing am i actually healing spiritual bypassing quiz',
    signs:["You've read all the books but your patterns haven't changed","You journal but never feel lighter","You can explain your wound but still react from it","Your healing has become another thing to perform","You feel productive but not different","You're waiting to feel 'ready' before you actually start"] },
  { slug:'attachment-style', title:'What Is Your Attachment Style?', nSigns:8, nQ:8, topic:'Attachment Style', short:'attachment style',
    emo:"struggle in relationships without knowing why", why:"you push people away or cling too hard",
    save:"relationships confuse or exhaust you", symp:"your attachment style is running your relationships",
    id:"If your relationships keep going the same way — read this.", edu:'What your attachment style reveals about you',
    kw:'attachment style quiz what is my attachment style anxious attachment quiz avoidant attachment quiz',
    signs:["You feel anxious when someone doesn't respond quickly","You push people away when they get too close","You feel smothered by intimacy","You need constant reassurance it's okay","You're hypervigilant to shifts in someone's tone","You choose partners who confirm your wound","You equate unavailability with desire","You don't believe people will stay"] },
  { slug:'core-wound', title:'What Is Your Core Wound?', nSigns:7, nQ:8, topic:'Core Wound', short:'core wound',
    emo:"feel like something is fundamentally wrong with you", why:'you keep triggering in the same ways',
    save:"you notice recurring emotional triggers", symp:"your core wound is driving your reactions",
    id:"If your triggers feel disproportionate — this is why.", edu:'What your core wound actually is',
    kw:'core wound quiz what is my core wound abandonment wound rejection wound unworthiness wound',
    signs:["You feel fundamentally flawed or broken","Small rejections feel catastrophic","You need to earn your place everywhere you go","You feel most at home when things are uncertain","Specific emotions trigger reactions far bigger than the situation","You repeat a storyline across different relationships","You feel responsible for other people's feelings"] },
  { slug:'nervous-system-state', title:'What State Is Your Nervous System In?', nSigns:6, nQ:6, topic:'Nervous System State', short:'nervous system',
    emo:"feel wired, shut down, or on edge", why:"you feel disconnected from your body",
    save:"your nervous system feels dysregulated", symp:"your nervous system is in survival mode",
    id:"If your body feels wrong and you don't know why — read this.", edu:'What nervous system dysregulation actually looks like',
    kw:'nervous system quiz fight or flight quiz freeze response quiz polyvagal quiz',
    signs:["You startle easily or feel on edge all the time","You zone out or feel emotionally flat","You feel exhausted no matter how much you sleep","Your body is tense even when you're 'relaxed'","You cycle between overwhelm and shutdown","Small things feel enormous and hard to manage"] },
  { slug:'highly-sensitive', title:'Are You a Highly Sensitive Person?', nSigns:9, nQ:8, topic:'High Sensitivity', short:'high sensitivity',
    emo:"feel everything more intensely than others", why:"you absorb other people's emotions",
    save:"you've been told you're 'too sensitive'", symp:"you're a highly sensitive person",
    id:"If you've been called too sensitive your whole life — read this.", edu:'What being a highly sensitive person actually means',
    kw:'highly sensitive person quiz HSP quiz am i highly sensitive empath quiz sensory sensitivity quiz',
    signs:["You're affected by others' moods without knowing why","Loud environments drain you quickly","You notice details others miss","You need more downtime than most people","Criticism affects you deeply and lingers","Art, music or beauty moves you to tears","You feel emotions in your body first","You feel other people's pain as your own","You were called 'too sensitive' growing up"] },
  { slug:'emotional-neglect', title:'Were You Emotionally Neglected as a Child?', nSigns:8, nQ:8, topic:'Emotional Neglect', short:'emotional neglect',
    emo:"struggle to identify or express your feelings", why:"you feel empty despite having a good life",
    save:"you can't explain why something feels missing", symp:"childhood emotional neglect is shaping your adult life",
    id:"If you can't name what's wrong but know something is — read this.", edu:'What childhood emotional neglect actually looks like in adults',
    kw:'emotional neglect quiz childhood emotional neglect CEN quiz was i emotionally neglected',
    signs:["You feel emotions are weakness","You can't identify what you're feeling","You feel disconnected from your own needs","You feel empty without knowing why","Receiving care feels uncomfortable or foreign","You're highly self-sufficient but secretly lonely","You feel like a burden when you're struggling","You grew up feeling invisible in your family"] },
  { slug:'anxious-attachment', title:'Do You Have Anxious Attachment?', nSigns:8, nQ:6, topic:'Anxious Attachment', short:'anxious attachment',
    emo:"need constant reassurance in relationships", why:"you panic when someone pulls away",
    save:"you overthink every relationship dynamic", symp:"anxious attachment is running your love life",
    id:"If you're always waiting for them to leave — read this.", edu:'What anxious attachment looks like in real relationships',
    kw:'anxious attachment quiz anxious attachment test do i have anxious attachment relationship anxiety quiz',
    signs:["You replay conversations looking for signs they're pulling away","You feel abandoned by unanswered messages","You need them to tell you it's okay — often","You become a different person in relationships","Intimacy makes you panic-seek closeness","You push for commitment early to feel safer","You choose people who make you work for love","You feel needy and hate yourself for it"] },
  { slug:'dissociation', title:'Are You Dissociating?', nSigns:7, nQ:8, topic:'Dissociation', short:'dissociation',
    emo:"feel disconnected from yourself or reality", why:"you zone out or feel like you're watching yourself",
    save:"you feel detached from your own life", symp:"you're dissociating as a trauma response",
    id:"If you feel like you're not quite in your body — read this.", edu:'What dissociation actually feels like',
    kw:'dissociation quiz am i dissociating dissociation symptoms quiz derealization quiz',
    signs:["You zone out and lose chunks of time","You feel like you're watching yourself from outside","You feel emotionally numb or flat","Reality sometimes feels unreal or dreamlike","You forget how you got somewhere","You respond to stress by going somewhere else in your mind","You feel like a stranger in your own life"] },
  { slug:'cptsd', title:'Do You Have CPTSD?', nSigns:9, nQ:8, topic:'CPTSD', short:'complex trauma',
    emo:"feel stuck in survival mode no matter how safe you are", why:"your past keeps showing up in your present",
    save:"you feel like something broke inside you a long time ago", symp:"you have complex PTSD from childhood trauma",
    id:"If your body still lives in the past — read this.", edu:'The difference between PTSD and CPTSD',
    kw:'CPTSD quiz complex PTSD quiz do i have CPTSD complex trauma CPTSD symptoms developmental trauma',
    signs:["You feel perpetually unsafe even in safe situations","Your reactions feel larger than the situation warrants","Relationships feel like a minefield","You struggle with a stable sense of who you are","Shame feels like a constant background state","You avoid your own emotions","You startle at small things","Your body is in a state of chronic low-level stress","You feel fundamentally different from other people"] },
  { slug:'what-version-of-you-is-running', title:'What Version of You Is Running Right Now?', nSigns:6, nQ:8, topic:'Inner Parts', short:'inner parts',
    emo:"react in ways that surprise even you", why:"you act from a younger, more frightened version of yourself",
    save:"you notice different 'versions' of yourself in different situations", symp:"a younger part of you is making your adult decisions",
    id:"If your reactions feel bigger than the situation — read this.", edu:'What it means when a younger part of you takes over',
    kw:'inner child quiz parts work quiz IFS quiz wounded inner child trauma response quiz',
    signs:["Your reaction is bigger than the situation warrants","You feel young and helpless in certain dynamics","You flip between being a caretaker and completely shutting down","Your body responds before your mind catches up","You can't access the adult part of yourself in conflict","You feel like a different person depending on who you're with"] },
  { slug:'feminine-wealth-archetype', title:'What Is Your Feminine Wealth Archetype?', nSigns:6, nQ:8, topic:'Feminine Wealth Archetype', short:'money archetype',
    emo:"feel blocked around money despite doing the work", why:"money keeps slipping through your hands",
    save:"you have a complicated relationship with money", symp:"your money archetype is running your finances",
    id:"If money feels like it doesn't want to stay — read this.", edu:'What your feminine wealth archetype reveals about your money patterns',
    kw:'feminine wealth archetype quiz money archetype quiz feminine money mindset wealth archetype',
    signs:["Money consistently flows out as fast as it comes in","Charging what you're worth feels impossible","You sabotage financial growth when it feels close","You feel shame around wanting money","Receiving financial support feels uncomfortable","Your relationship with money mirrors your relationship with worth"] },
]

const tools = [
  { slug:'shadow-work', title:'Shadow Work Prompt Generator', topic:'Shadow Work', short:'shadow work', nQ:5, time:'Weekly Practice',
    why:'shadow work feels too abstract to do alone', save:"you do shadow work",
    id:'If your patterns keep repeating — this is the work.', edu:'What shadow work actually is — and how to do it',
    kw:'shadow work prompts free shadow work tool shadow work exercises shadow work generator' },
  { slug:'self-confrontation-audit', title:'The Self-Confrontation Audit', topic:'Self-Confrontation Audit', short:'self-confrontation', nQ:12, time:'10 Minutes',
    why:"you might be performing healing instead of doing it", save:"you're not sure if you're actually healing",
    id:'If your healing feels like a performance — this is the check.', edu:'The difference between performing healing and healing',
    kw:'self confrontation audit performing healing am i actually healing spiritual bypassing' },
  { slug:'healing-phase', title:'Healing Phase Finder', topic:'Healing Phase', short:'healing phase', nQ:6, time:'3 Minutes',
    why:"your healing feels circular or stuck", save:"healing feels overwhelming",
    id:'If healing feels circular — this will show you where you are.', edu:'The 3 phases of healing and how to move through them',
    kw:'healing phase quiz healing stages trauma recovery phases healing journey' },
  { slug:'affirmations', title:'Daily Affirmation Generator', topic:'Daily Affirmations', short:'affirmations', nQ:3, time:'Daily Practice',
    why:"affirmations feel fake or don't work for you", save:"you use affirmations",
    id:'If affirmations feel hollow — these are different.', edu:'Why most affirmations fail — and what works instead',
    kw:'affirmations generator daily affirmations healing affirmations trauma affirmations nervous system' },
  { slug:'check-in', title:'Daily Nervous System Check-In', topic:'Nervous System Check-In', short:'nervous system check-in', nQ:5, time:'5 Minutes',
    why:"you lose touch with your body throughout the day", save:"you track your nervous system",
    id:'If you go numb during the day — this brings you back.', edu:'What a daily nervous system check-in does for healing',
    kw:'nervous system check-in somatic check-in daily body scan trauma nervous system regulation' },
  { slug:'decision-filter', title:'The Trauma-Informed Decision Filter', topic:'Decision Filter', short:'decision filter', nQ:8, time:'10 Minutes',
    why:"you make decisions from fear or old conditioning", save:"you overthink decisions",
    id:'If your decisions feel driven by fear — this will show you.', edu:'How to tell if you are deciding from your wound or your wisdom',
    kw:'decision filter trauma decision making fear-based decisions people pleasing decisions' },
]

// ── VARIANT BUILDERS ──────────────────────────────────────────────────────────

function qv(q) {
  const u = `nikitadatar.com/quiz/${q.slug}/`
  return [
    { key:'diagnostic', list:false, title:q.title, sub:`Free · ${q.nQ} questions · instant results`, badge:'FREE QUIZ', cta:'Take the free quiz →' },
    { key:'symptom-list', list:true, title:`${q.nSigns} Signs of the ${q.topic}`, sub:'Free quiz — find out in 3 minutes', badge:'FREE QUIZ', cta:'Take the quiz →', signs:(q.signs||[]).slice(0,5) },
    { key:'bold', list:false, title:q.id, sub:`Free ${q.topic} assessment`, badge:'FREE QUIZ', cta:'Find out →' },
    { key:'outcome', list:false, title:`Find out if you have the ${q.topic}`, sub:`${q.nQ} questions · instant results`, badge:'FREE QUIZ', cta:'Take the quiz →' },
    { key:'why', list:false, title:`Why ${q.why}`, sub:`The ${q.topic} explains it`, badge:'FREE QUIZ', cta:'Find out →' },
    { key:'free-resource', list:false, title:`FREE Quiz: ${q.topic} Assessment`, sub:`${q.nQ} questions · nikitadatar.com`, badge:'FREE QUIZ', cta:"Start now — it's free →" },
    { key:'quote', list:false, title:`"If you ${q.emo}, this quiz is for you."`, sub:'— nikitadatar.com', badge:'FREE QUIZ', cta:'Take the quiz →' },
    { key:'before-after', list:false, title:`Before I understood the ${q.topic}... everything felt like my fault.`, sub:'Take the free quiz', badge:'FREE QUIZ', cta:'Take the quiz →' },
    { key:'educational', list:false, title:q.edu, sub:`Free ${q.topic} quiz`, badge:'FREE QUIZ', cta:'Learn + take quiz →' },
    { key:'save', list:false, title:`Save this if ${q.save}`, sub:`Free ${q.topic} quiz`, badge:'SAVE THIS', cta:'Take the quiz →' },
  ]
}

function tv(t) {
  const u = `nikitadatar.com/tools/${t.slug}/`
  const nSign = Math.min(t.nQ, 5)
  return [
    { key:'diagnostic', list:false, title:`What does your ${t.short} need right now?`, sub:'Free interactive tool', badge:'FREE TOOL', cta:'Use the tool →' },
    { key:'symptom-list', list:true, title:`${t.nQ} Questions That Reveal Your ${t.topic}`, sub:`Free tool · ${t.time}`, badge:'FREE TOOL', cta:'Start now →', signs:Array.from({length:nSign},(_,i)=>`Question ${i+1} of ${t.nQ} — ${t.time.toLowerCase()}`) },
    { key:'bold', list:false, title:t.id, sub:`Free ${t.topic} tool`, badge:'FREE TOOL', cta:'Use the tool →' },
    { key:'outcome', list:false, title:`Know exactly what your ${t.short} needs right now`, sub:`Free ${t.time.toLowerCase()} tool`, badge:'FREE TOOL', cta:'Use the tool →' },
    { key:'why', list:false, title:`Why ${t.why}`, sub:'This tool will tell you', badge:'FREE TOOL', cta:'Find out →' },
    { key:'free-resource', list:false, title:`FREE Tool: ${t.title}`, sub:`${t.time} · instant result`, badge:'FREE TOOL', cta:'Use it free →' },
    { key:'quote', list:false, title:`"${t.id}"`, sub:'— nikitadatar.com', badge:'FREE TOOL', cta:'Use the tool →' },
    { key:'before-after', list:false, title:`Before I had this tool, ${t.why} every time.`, sub:`Free ${t.topic} tool`, badge:'FREE TOOL', cta:'Try it free →' },
    { key:'educational', list:false, title:t.edu, sub:'Use the free tool', badge:'FREE TOOL', cta:'Learn + use →' },
    { key:'save', list:false, title:`Save this if ${t.save}`, sub:`Free ${t.topic} tool`, badge:'SAVE THIS', cta:'Use the tool →' },
  ]
}

// ── RENDER ────────────────────────────────────────────────────────────────────

function e(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;') }

// W = 1080, H = 1080 (square) or 1350 (list portrait)
const W = 1080

function renderList(v, p) {
  const H = 1350
  const { title, sub, badge, cta, signs } = v
  const items = (signs||[]).slice(0,5).map((s,i)=>`<div class="item"><span class="num">${i+1}</span><span class="txt">${e(s)}</span></div>`).join('')
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{width:${W}px;height:${H}px;background:#FFFFF8;display:flex;flex-direction:column;padding:64px;font-family:'Arial Black',Arial,sans-serif;overflow:hidden}
    .badge{align-self:flex-start;font-size:17px;letter-spacing:.1em;color:#8B6239;border:2px solid #8B6239;padding:8px 18px;margin-bottom:32px}
    .headline{font-size:52px;font-weight:900;color:#141414;line-height:1.08;text-transform:uppercase;margin-bottom:12px;letter-spacing:-.01em}
    .sub{font-family:Georgia,serif;font-size:20px;color:#5a5048;font-style:italic;font-weight:400;margin-bottom:32px}
    .list{flex:1;display:flex;flex-direction:column;gap:14px;margin-bottom:32px}
    .item{display:flex;align-items:flex-start;gap:16px;padding:14px 18px;background:#fff;border-left:4px solid #8B6239}
    .num{font-size:22px;font-weight:900;color:#8B6239;min-width:30px;line-height:1.1}
    .txt{font-family:Georgia,serif;font-size:19px;color:#1A1612;line-height:1.3;font-weight:400}
    .cta{font-size:18px;color:#FFFFF8;background:#141414;padding:16px 36px;letter-spacing:.08em;text-transform:uppercase;align-self:flex-start}
    .url{position:absolute;bottom:36px;right:56px;font-family:Arial,sans-serif;font-size:16px;color:#141414;opacity:.22;letter-spacing:.08em}
  </style></head><body>
  <div class="badge">${e(badge)}</div>
  <div class="headline">${e(title)}</div>
  <div class="sub">${e(sub)}</div>
  <div class="list">${items}</div>
  <div class="cta">${e(cta)}</div>
  <div class="url">nikitadatar.com</div>
  </body></html>`
}

function renderStd(v, idx, p) {
  const H = W // 1080×1080 square
  const { title, sub, badge, cta } = v
  const t = e(title), s = e(sub), c = e(cta), b = e(badge)
  const tpls = [
    // T0 Warm editorial serif
    `<!DOCTYPE html><html><head><meta charset="utf-8"><style>*{margin:0;padding:0;box-sizing:border-box}body{width:${W}px;height:${H}px;background:${p.bg};display:flex;flex-direction:column;justify-content:center;align-items:center;padding:72px 64px;font-family:Georgia,serif;overflow:hidden}.badge{position:absolute;top:40px;left:50px;font-family:'Arial Black',Arial,sans-serif;font-size:17px;letter-spacing:.12em;color:${p.accent};border:2px solid ${p.accent};padding:8px 18px}.rule{width:48px;height:2px;background:${p.accent};margin:0 auto 36px}.headline{font-size:56px;font-weight:700;color:${p.text};line-height:1.1;text-align:center;margin-bottom:30px}.sub{font-size:22px;color:${p.accent};text-align:center;font-style:italic;margin-bottom:44px}.cta{font-family:'Arial Black',Arial,sans-serif;font-size:19px;color:${p.bg};background:${p.text};padding:15px 38px;letter-spacing:.07em}.url{position:absolute;bottom:38px;right:50px;font-family:Arial,sans-serif;font-size:16px;color:${p.accent};opacity:.5;letter-spacing:.08em}.border{position:absolute;top:30px;left:30px;right:30px;bottom:30px;border:1px solid ${p.accent};opacity:.18;pointer-events:none}</style></head><body><div class="border"></div><div class="badge">${b}</div><div class="rule"></div><div class="headline">${t}</div><div class="sub">${s}</div><div class="cta">${c}</div><div class="url">nikitadatar.com</div></body></html>`,
    // T1 Dark full-bleed
    `<!DOCTYPE html><html><head><meta charset="utf-8"><style>*{margin:0;padding:0;box-sizing:border-box}body{width:${W}px;height:${H}px;background:${p.bg};display:flex;flex-direction:column;justify-content:center;align-items:center;padding:72px 60px;font-family:Georgia,serif;overflow:hidden}.badge{position:absolute;top:40px;left:50px;font-family:'Arial Black',Arial,sans-serif;font-size:17px;letter-spacing:.12em;color:${p.text};border:1px solid rgba(255,255,255,.25);padding:8px 18px}.headline{font-size:62px;font-weight:700;color:${p.text};line-height:1.08;text-align:center;margin-bottom:38px}.sub{font-size:23px;color:${p.accent};text-align:center;letter-spacing:.04em;margin-bottom:48px;font-style:italic}.cta{font-family:'Arial Black',Arial,sans-serif;font-size:19px;color:${p.bg};background:${p.text};padding:16px 40px;letter-spacing:.06em}.url{position:absolute;bottom:38px;right:50px;font-family:Arial,sans-serif;font-size:16px;color:${p.text};opacity:.25;letter-spacing:.08em}</style></head><body><div class="badge">${b}</div><div class="headline">${t}</div><div class="sub">${s}</div><div class="cta">${c}</div><div class="url">nikitadatar.com</div></body></html>`,
    // T2 White panel
    `<!DOCTYPE html><html><head><meta charset="utf-8"><style>*{margin:0;padding:0;box-sizing:border-box}body{width:${W}px;height:${H}px;background:${p.bg};display:flex;flex-direction:column;justify-content:center;align-items:center;padding:64px;font-family:'Arial Black',Arial,sans-serif;overflow:hidden}.badge{position:absolute;top:40px;left:50px;font-size:17px;letter-spacing:.12em;color:${p.accent};border:2px solid ${p.accent};padding:8px 18px;background:#fff}.panel{background:#fff;padding:56px 50px;display:flex;flex-direction:column;align-items:center;width:100%;box-shadow:0 8px 40px rgba(0,0,0,.09)}.headline{font-size:52px;font-weight:900;color:#1A1612;line-height:1.05;text-align:center;text-transform:uppercase;margin-bottom:28px;letter-spacing:-.01em}.sub{font-family:Georgia,serif;font-size:21px;color:#5a5048;text-align:center;font-style:italic;margin-bottom:36px;font-weight:400}.cta{font-size:18px;color:#fff;background:#1A1612;padding:15px 38px;letter-spacing:.08em;text-transform:uppercase}.url{position:absolute;bottom:38px;right:50px;font-family:Arial,sans-serif;font-size:16px;color:#9a8e82;letter-spacing:.08em}</style></head><body><div class="badge">${b}</div><div class="panel"><div class="headline">${t}</div><div class="sub">${s}</div><div class="cta">${c}</div></div><div class="url">nikitadatar.com</div></body></html>`,
    // T3 Bold caps bottom-bar CTA
    `<!DOCTYPE html><html><head><meta charset="utf-8"><style>*{margin:0;padding:0;box-sizing:border-box}body{width:${W}px;height:${H}px;background:${p.accent};display:flex;flex-direction:column;justify-content:center;align-items:center;padding:64px 56px;font-family:'Arial Black',Arial,sans-serif;overflow:hidden}.badge{position:absolute;top:40px;left:50px;font-size:17px;letter-spacing:.12em;color:${p.text};background:rgba(255,255,255,.85);padding:8px 18px}.headline{font-size:62px;font-weight:900;color:${p.bg};line-height:1.0;text-align:center;text-transform:uppercase;margin-bottom:30px;letter-spacing:-.02em}.sub{font-family:Georgia,serif;font-size:23px;color:${p.bg};text-align:center;font-style:italic;margin-bottom:50px;opacity:.85}.cta-bar{position:absolute;bottom:0;left:0;right:0;background:${p.bg};padding:28px;text-align:center;font-size:20px;color:${p.accent};letter-spacing:.1em;text-transform:uppercase}.url{position:absolute;bottom:80px;right:50px;font-family:Arial,sans-serif;font-size:16px;color:${p.bg};opacity:.35;letter-spacing:.08em}</style></head><body><div class="badge">${b}</div><div class="headline">${t}</div><div class="sub">${s}</div><div class="url">nikitadatar.com</div><div class="cta-bar">SAVE THIS FOR LATER</div></body></html>`,
    // T4 Dusty sage soft editorial
    `<!DOCTYPE html><html><head><meta charset="utf-8"><style>*{margin:0;padding:0;box-sizing:border-box}body{width:${W}px;height:${H}px;background:${p.bg};display:flex;flex-direction:column;justify-content:center;align-items:center;padding:72px 62px;font-family:Georgia,serif;overflow:hidden}.badge{position:absolute;top:40px;left:50px;font-family:'Arial Black',Arial,sans-serif;font-size:17px;letter-spacing:.12em;color:${p.accent};border:1px solid ${p.accent};padding:8px 18px}.eyebrow{font-family:Arial,sans-serif;font-size:16px;letter-spacing:.14em;text-transform:uppercase;color:${p.accent};margin-bottom:22px;opacity:.7}.headline{font-size:54px;font-weight:700;color:${p.text};line-height:1.12;text-align:center;margin-bottom:34px}.sub{font-size:22px;color:${p.accent};text-align:center;font-style:italic;margin-bottom:44px;opacity:.8}.cta{font-family:Arial,sans-serif;font-size:18px;color:${p.accent};letter-spacing:.1em;text-transform:uppercase;border-bottom:2px solid ${p.accent};padding-bottom:4px}.url{position:absolute;bottom:38px;right:50px;font-family:Arial,sans-serif;font-size:16px;color:${p.text};opacity:.25;letter-spacing:.08em}</style></head><body><div class="badge">${b}</div><div class="eyebrow">nikitadatar.com</div><div class="headline">${t}</div><div class="sub">${s}</div><div class="cta">${c}</div><div class="url">nikitadatar.com</div></body></html>`,
    // T5 High contrast B&W
    `<!DOCTYPE html><html><head><meta charset="utf-8"><style>*{margin:0;padding:0;box-sizing:border-box}body{width:${W}px;height:${H}px;background:#FFFFF8;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:72px 58px;font-family:'Arial Black',Arial,sans-serif;overflow:hidden}.badge{position:absolute;top:40px;left:50px;font-size:17px;letter-spacing:.1em;color:#141414;border:3px solid #141414;padding:8px 18px}.headline{font-size:62px;font-weight:900;color:#141414;line-height:1.03;text-align:center;text-transform:uppercase;margin-bottom:30px;letter-spacing:-.02em}.sub{font-family:Georgia,serif;font-size:23px;color:#5a5048;text-align:center;font-style:italic;font-weight:400;margin-bottom:46px}.cta{font-size:19px;color:#FFFFF8;background:#141414;padding:16px 40px;letter-spacing:.08em;text-transform:uppercase}.url{position:absolute;bottom:38px;right:50px;font-family:Arial,sans-serif;font-size:16px;color:#141414;opacity:.22;letter-spacing:.08em}</style></head><body><div class="badge">${b}</div><div class="headline">${t}</div><div class="sub">${s}</div><div class="cta">${c}</div><div class="url">nikitadatar.com</div></body></html>`,
    // T6 Warm split (adapted for square — left accent bar)
    `<!DOCTYPE html><html><head><meta charset="utf-8"><style>*{margin:0;padding:0;box-sizing:border-box}body{width:${W}px;height:${H}px;display:flex;font-family:'Arial Black',Arial,sans-serif;overflow:hidden}.left{width:14px;background:${p.accent}}.right{flex:1;background:${p.bg};display:flex;flex-direction:column;justify-content:center;padding:72px 60px 72px 56px}.badge{font-size:17px;letter-spacing:.12em;color:${p.accent};border:2px solid ${p.accent};padding:8px 18px;display:inline-block;margin-bottom:30px;align-self:flex-start}.headline{font-size:52px;font-weight:900;color:${p.text === '#F5EFE6' || p.text === '#F0DED0' || p.text === '#F0EBF8' || p.text === '#EEE8DC' || p.text === '#FFF5E8' ? '#1A1612' : p.text};line-height:1.06;text-transform:uppercase;margin-bottom:28px;letter-spacing:-.02em}.sub{font-family:Georgia,serif;font-size:21px;color:${p.accent};font-style:italic;font-weight:400;margin-bottom:40px}.cta{font-size:18px;color:#fff;background:#1A1612;padding:15px 32px;letter-spacing:.08em;text-transform:uppercase;align-self:flex-start}.url{position:absolute;bottom:30px;right:44px;font-family:Arial,sans-serif;font-size:15px;color:#c4bab0;letter-spacing:.08em}</style></head><body><div class="left"></div><div class="right"><div class="badge">${b}</div><div class="headline">${t}</div><div class="sub">${s}</div><div class="cta">${c}</div></div><div class="url">nikitadatar.com</div></body></html>`,
    // T7 Italic serif quote
    `<!DOCTYPE html><html><head><meta charset="utf-8"><style>*{margin:0;padding:0;box-sizing:border-box}body{width:${W}px;height:${H}px;background:${p.bg};display:flex;flex-direction:column;justify-content:center;align-items:center;padding:72px 70px;font-family:Georgia,serif;overflow:hidden}.badge{position:absolute;top:40px;left:50px;font-family:'Arial Black',Arial,sans-serif;font-size:17px;letter-spacing:.1em;color:${p.accent};border:1px solid ${p.accent};padding:8px 18px}.openq{font-size:120px;color:${p.accent};opacity:.15;position:absolute;top:60px;left:40px;line-height:1}.headline{font-size:50px;font-style:italic;color:${p.text};line-height:1.18;text-align:center;margin-bottom:38px;font-weight:400}.rule{width:50px;height:2px;background:${p.accent};margin:0 auto 30px}.cta{font-family:'Arial Black',Arial,sans-serif;font-size:18px;color:${p.accent};letter-spacing:.08em;text-transform:uppercase}.url{position:absolute;bottom:38px;right:50px;font-family:Arial,sans-serif;font-size:16px;color:${p.text};opacity:.25;letter-spacing:.08em}</style></head><body><div class="openq">"</div><div class="badge">${b}</div><div class="headline">${t}</div><div class="rule"></div><div class="cta">${c}</div><div class="url">nikitadatar.com</div></body></html>`,
    // T8 Before/after label
    `<!DOCTYPE html><html><head><meta charset="utf-8"><style>*{margin:0;padding:0;box-sizing:border-box}body{width:${W}px;height:${H}px;background:${p.bg};display:flex;flex-direction:column;justify-content:center;align-items:center;padding:72px 60px;font-family:'Arial Black',Arial,sans-serif;overflow:hidden}.badge{position:absolute;top:40px;left:50px;font-size:17px;letter-spacing:.1em;color:${p.text};border:1px solid ${p.text === '#1A1612'?'rgba(26,22,18,.3)':'rgba(245,239,230,.3)'};padding:8px 18px}.label{font-size:15px;letter-spacing:.18em;color:${p.accent};text-transform:uppercase;margin-bottom:14px}.headline{font-size:56px;font-weight:900;color:${p.text};line-height:1.08;text-align:center;text-transform:uppercase;margin-bottom:32px;letter-spacing:-.01em}.sub{font-family:Georgia,serif;font-size:22px;color:${p.accent};text-align:center;font-style:italic;font-weight:400;margin-bottom:44px}.cta{font-size:19px;color:${p.bg};background:${p.text};padding:16px 40px;letter-spacing:.07em;text-transform:uppercase}.url{position:absolute;bottom:38px;right:50px;font-family:Arial,sans-serif;font-size:16px;color:${p.text};opacity:.22;letter-spacing:.08em}</style></head><body><div class="badge">${b}</div><div class="label">Free Assessment</div><div class="headline">${t}</div><div class="sub">${s}</div><div class="cta">${c}</div><div class="url">nikitadatar.com</div></body></html>`,
    // T9 Save this accent color
    `<!DOCTYPE html><html><head><meta charset="utf-8"><style>*{margin:0;padding:0;box-sizing:border-box}body{width:${W}px;height:${H}px;background:${p.secondary||p.accent};display:flex;flex-direction:column;justify-content:center;align-items:center;padding:72px 60px;font-family:Georgia,serif;overflow:hidden}.badge{position:absolute;top:40px;left:50px;font-family:'Arial Black',Arial,sans-serif;font-size:17px;letter-spacing:.1em;color:#1A1612;background:rgba(255,255,255,.8);padding:8px 18px}.headline{font-size:58px;font-weight:700;color:#1A1612;line-height:1.1;text-align:center;margin-bottom:36px}.sub{font-size:22px;color:#1A1612;text-align:center;font-style:italic;margin-bottom:46px;opacity:.75}.cta{font-family:'Arial Black',Arial,sans-serif;font-size:18px;color:#fff;background:#1A1612;padding:15px 40px;letter-spacing:.07em;text-transform:uppercase}.url{position:absolute;bottom:38px;right:50px;font-family:Arial,sans-serif;font-size:16px;color:#1A1612;opacity:.3;letter-spacing:.08em}</style></head><body><div class="badge">${b}</div><div class="headline">${t}</div><div class="sub">${s}</div><div class="cta">${c}</div><div class="url">nikitadatar.com</div></body></html>`,
  ]
  return tpls[idx % tpls.length]
}

function render(variant, idx, slug) {
  const p = pal(slug)
  if (variant.list) return renderList(variant, p)
  return renderStd(variant, idx, p)
}

function dims(variant) {
  return variant.list ? { w: W, h: 1350 } : { w: W, h: W }
}

// ── GENERATOR ─────────────────────────────────────────────────────────────────

async function main() {
  const browser = await chromium.launch({ executablePath:'/opt/pw-browsers/chromium', args:['--no-sandbox','--disable-setuid-sandbox'] })
  const page = await browser.newPage()
  let total = 0, errors = 0

  async function snap(html, outPath, w, h) {
    try {
      await page.setViewportSize({ width: w, height: h })
      await page.setContent(html, { waitUntil:'domcontentloaded' })
      await page.screenshot({ path: outPath, type:'png', clip:{ x:0, y:0, width:w, height:h } })
      total++
      if (total % 30 === 0) process.stdout.write(`  ${total} images...\n`)
    } catch(err) {
      errors++
      console.error(`  ERROR ${path.basename(outPath)}: ${err.message}`)
    }
  }

  const outDir = path.join(__dirname, 'images', 'instagram-posts')
  fs.mkdirSync(outDir, { recursive:true })

  console.log(`Generating ${quizzes.length * 10} quiz posts...`)
  for (const q of quizzes) {
    for (let i = 0; i < 10; i++) {
      const v = qv(q)[i]
      const html = render(v, i, q.slug)
      const { w, h } = dims(v)
      await snap(html, path.join(outDir, `${q.slug}-v${i+1}.png`), w, h)
    }
  }

  console.log(`Generating ${tools.length * 10} tool posts...`)
  for (const t of tools) {
    for (let i = 0; i < 10; i++) {
      const v = tv(t)[i]
      const html = render(v, i, t.slug)
      const { w, h } = dims(v)
      await snap(html, path.join(outDir, `${t.slug}-v${i+1}.png`), w, h)
    }
  }

  await browser.close()
  console.log(`\nDone. ${total} images generated, ${errors} errors.`)
  if (errors > 0) process.exit(1)
}

main().catch(e => { console.error(e); process.exit(1) })
