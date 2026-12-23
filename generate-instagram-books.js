#!/usr/bin/env node
/**
 * Instagram book image generator — 1080×1080px square
 * 16 books × 5 variants × 5 colors = 400 images
 * Variants: V1COVER, V2HOOK, V3QUOTE, V4ID, V5COMP
 * Colors:   CREAM, ROSE, SAGE, SLATE, WINE
 */

const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')

const W = 1080
const H = 1080

// ─── Color Palettes ───────────────────────────────────────────────
const PALETTES = {
  CREAM: {
    bg: '#F7F3EE',
    bgAlt: '#EDE8E0',
    fg: '#2C1810',
    fgSoft: '#5C4033',
    accent: '#8B6B4A',
    accentLight: '#D4B896',
    badge: '#2C1810',
    badgeFg: '#F7F3EE',
    serif: 'Georgia, "Times New Roman", serif',
    sans: '"Helvetica Neue", Arial, sans-serif',
  },
  ROSE: {
    bg: '#FDF0F0',
    bgAlt: '#F9E0E0',
    fg: '#2D1515',
    fgSoft: '#7A3535',
    accent: '#C4625C',
    accentLight: '#F0C4C0',
    badge: '#C4625C',
    badgeFg: '#FFFFFF',
    serif: 'Georgia, "Times New Roman", serif',
    sans: '"Helvetica Neue", Arial, sans-serif',
  },
  SAGE: {
    bg: '#F0F4EE',
    bgAlt: '#E0EAE0',
    fg: '#1A2C1A',
    fgSoft: '#3D5C3D',
    accent: '#5A7A5A',
    accentLight: '#B8D4B8',
    badge: '#3D5C3D',
    badgeFg: '#F0F4EE',
    serif: 'Georgia, "Times New Roman", serif',
    sans: '"Helvetica Neue", Arial, sans-serif',
  },
  SLATE: {
    bg: '#F0F2F5',
    bgAlt: '#E0E5EC',
    fg: '#1A2030',
    fgSoft: '#3A4560',
    accent: '#4A6080',
    accentLight: '#B0C0D8',
    badge: '#1A2030',
    badgeFg: '#F0F2F5',
    serif: 'Georgia, "Times New Roman", serif',
    sans: '"Helvetica Neue", Arial, sans-serif',
  },
  WINE: {
    bg: '#F5F0F3',
    bgAlt: '#EDE0E8',
    fg: '#280D20',
    fgSoft: '#5C2850',
    accent: '#8C3A6E',
    accentLight: '#D4A8C4',
    badge: '#8C3A6E',
    badgeFg: '#FFFFFF',
    serif: 'Georgia, "Times New Roman", serif',
    sans: '"Helvetica Neue", Arial, sans-serif',
  },
}

// ─── Book Data ────────────────────────────────────────────────────
const BOOKS = [
  {
    slug: 'anxiety-rewired',
    title: 'Anxiety Rewired',
    subtitle: 'A Quick Start Guide to Calming Your Nervous System in 2 to 3 Hours',
    series: 'The Threshold Series',
    hook: 'Your anxiety is not a thinking problem. It is a nervous system problem.',
    quote: 'You cannot think your way out of a nervous system response. You have to move through it.',
    identity: 'For the woman who has tried every mindset shift and still wakes at 3am, heart racing, waiting for calm that never quite arrives.',
    comp: 'Before: managing anxiety in your mind. After: resetting it in your body — in under three hours.',
  },
  {
    slug: 'born-to-break-the-cycle',
    title: 'Born to Break the Cycle',
    subtitle: 'Heal Generational Trauma, End Inherited Patterns, and Stop the Cycle Before You Pass It On',
    series: 'The Reclamation Series',
    hook: 'You did not inherit these patterns by accident. You inherited them by proximity.',
    quote: 'You are not broken. You are the first person in your lineage paying close enough attention to notice.',
    identity: 'For the woman who feels the weight of what her parents carried — and is determined to be the last one who carries it.',
    comp: 'Before: repeating what was done to you. After: understanding it well enough to stop.',
  },
  {
    slug: 'healing-emotionally-unavailable-father',
    title: 'Healing the Wound of the Emotionally Unavailable Father',
    subtitle: 'How His Presence and His Absence Shaped You',
    series: 'Standalone',
    hook: 'He was there. He was at the school plays. He paid the bills. And still, something was missing.',
    quote: 'You learned this before you had language for it: love arrives as a response to performance.',
    identity: 'For the woman whose father was present in the room and absent in every other way that mattered.',
    comp: 'Before: confusing love with approval. After: understanding where the confusion began — and how to heal it.',
  },
  {
    slug: 'healing-father-wound-journal',
    title: 'Healing the Father Wound: A 90-Day Journal',
    subtitle: 'For Adult Daughters of Emotionally Absent Fathers',
    series: 'Wound Anatomy Journals',
    hook: 'Most books tell you what happened. This journal begins where those books stop.',
    quote: 'The wound does not heal through understanding alone. It heals through meeting the daughter who carried it.',
    identity: 'For the woman who has read all the books on the father wound and is finally ready to do the work.',
    comp: 'Before: knowing the wound intellectually. After: tracing it through your actual adult life, three pages at a time.',
  },
  {
    slug: 'healing-hyper-independence',
    title: 'Healing the Hyper-Independence Wound',
    subtitle: 'The Wound Beneath the Strength',
    series: 'Standalone',
    hook: 'You handle everything. And you cannot explain why you are still this tired.',
    quote: 'The not-asking became a reflex. The reflex became a personality. The personality became a life.',
    identity: 'For the woman who has never needed anyone — and is beginning to wonder what that actually cost her.',
    comp: 'Before: thinking your independence is a strength. After: seeing it as a wound in disguise.',
  },
  {
    slug: 'healing-the-people-pleaser-wound',
    title: 'Healing the People-Pleaser Wound',
    subtitle: 'A Somatic Guide to the Fawn Response, Nervous System Regulation, and the Return to the Authentic Self',
    series: 'The Reclamation Series',
    hook: 'People pleasing is not your personality. It is a survival response.',
    quote: 'Your nervous system learned accommodation was the price of belonging. No amount of willpower changes what your body still believes.',
    identity: 'For the woman who has spent her whole life making sure everyone else is comfortable — while silently disappearing.',
    comp: 'Before: calling it kindness. After: recognizing it as a nervous system pattern — and learning to change it somatically.',
  },
  {
    slug: 'shadow-work-complete',
    title: 'Shadow Work: The Complete Guide',
    subtitle: 'The Science, Soul, and Practice of Meeting Your Darkness',
    series: 'Standalone',
    hook: 'Shadow work is not about becoming darker. It is about becoming whole.',
    quote: 'What you exile in yourself does not disappear. It goes underground and runs your life from there.',
    identity: 'For the woman who is done managing her shadow and is ready to integrate it.',
    comp: 'Before: suppressing what you cannot accept in yourself. After: understanding it, meeting it, and integrating it.',
  },
  {
    slug: 'the-almost-relationship',
    title: 'The Almost Relationship',
    subtitle: 'Why Situationships Reveal More About Your Attachment Wound Than Your Love Life',
    series: 'Standalone',
    hook: 'You are in a relationship. Except that you are not.',
    quote: 'The situationship is not bad timing. It is not about them. It is the attachment wound in its most modern form.',
    identity: 'For the woman who keeps almost having the thing she wants — and is finally asking why she stays in the almost.',
    comp: 'Before: calling it a confusing situationship. After: seeing it as your nervous system running a very old pattern.',
  },
  {
    slug: 'the-anatomy-of-the-father-wound',
    title: 'The Anatomy of the Father Wound',
    subtitle: 'The Neuroscience, Biology, Psychology, and Cultural Inheritance of the Father Wound',
    series: 'The Wound Anatomy Series',
    hook: 'The wound left by your father did not stay in your childhood. It rewired your biology.',
    quote: 'What is not metabolized in one generation is passed on to the next — through the nervous system, the epigenome, and the story we tell ourselves about love.',
    identity: 'For the woman who has spent years trying to understand her relationship with her father — and is ready for the most complete account that exists.',
    comp: 'Before: a wound you could name but not explain. After: a full biological, psychological, and cultural account of what happened.',
  },
  {
    slug: 'the-life-that-is-already-yours',
    title: 'The Life That Is Already Yours',
    subtitle: 'The Neuroscience, Psychology, and Hidden Cost of Not Choosing Yourself',
    series: 'The Wound Anatomy Series',
    hook: 'You have read the books. You understand the patterns. You are still not living the life that feels like yours.',
    quote: 'The unlived life is not a failure of motivation. It is a failure of nervous system safety — and that is something you can actually change.',
    identity: 'For the woman who has done the work, knows the theory, and is still waiting to actually arrive in her own life.',
    comp: 'Before: understanding why you hold yourself back. After: a 692-page complete account of how to stop.',
  },
  {
    slug: 'the-waiting-is-the-wound',
    title: 'The Waiting Is the Wound',
    subtitle: 'Why You Love Too Hard, Wait Too Long, and Fear Every Goodbye Before It Happens',
    series: 'The Reclamation Series',
    hook: 'You feel every goodbye before it happens. You have always been bracing for loss in the middle of being loved.',
    quote: 'You love before it is safe to love. The body learned this before the mind had words for it.',
    identity: 'For the woman who has been waiting for the other shoe to drop for so long she can no longer feel the floor.',
    comp: 'Before: calling it love. After: understanding why your nervous system never received the message that it was safe to arrive.',
  },
  {
    slug: 'two-and-a-half',
    title: 'Two and a Half: The Gold in the Dark',
    subtitle: 'On the Self You Were, the Self You Became, and the One Still Waiting to Be Found',
    series: 'Standalone',
    hook: 'You are three selves. The one you were before the world got to you. The one you became to survive. And the one still waiting.',
    quote: 'Wholeness is not about becoming someone new. It is about meeting the person who was there before the editing began.',
    identity: 'For the woman who has always had the feeling that she is performing a version of herself — and is ready to find the original.',
    comp: 'Before: living as the adaptive self. After: discovering the self who was always there, waiting to be found.',
  },
  {
    slug: 'was-it-abuse',
    title: 'Was It Abuse?',
    subtitle: 'A Guide to Invisible Domestic Violence, Coercive Control, and Naming the Childhood Trauma You Didn\'t Realize You Had',
    series: 'The Reclamation Series',
    hook: 'When harm is subtle, it becomes easier to doubt yourself than to name it.',
    quote: 'Abuse does not always leave visible marks. The ones it leaves inside are the hardest to name — and the most important.',
    identity: 'For the woman who keeps saying "it wasn\'t that bad" — and somewhere inside knows that is exactly the problem.',
    comp: 'Before: uncertainty, self-doubt, the question that never quiets. After: clear frameworks for naming what happened.',
  },
  {
    slug: 'you-are-not-hard-to-love',
    title: 'You Are Not Hard to Love',
    subtitle: 'The Neuroscience and Body Memory of Anxious Attachment',
    series: 'Standalone',
    hook: 'You know what anxious attachment is. You have journaled about it. You are still checking your phone.',
    quote: 'You are not hard to love. You have never been hard to love. You are carrying a body that learned early that love was conditional.',
    identity: 'For the woman who understands her anxious attachment intellectually and is exhausted by the gap between knowing and changing.',
    comp: 'Before: knowing the pattern. After: sitting with the body that runs it — and finally beginning to change it.',
  },
  {
    slug: 'you-are-the-love-you-seek',
    title: 'You Are the Love You Seek',
    subtitle: '365 Days of Self-Love, Healing, and Becoming',
    series: 'The 365 Days Series — Book I',
    hook: 'Three hundred and sixty-five confrontations with the self you have been waiting to meet.',
    quote: 'You cannot receive from others what you have not yet learned to give yourself. This is not a cliché. It is a fact of nervous system architecture.',
    identity: 'For the woman who is tired of looking for the love she needs outside herself — and is finally ready to find it within.',
    comp: 'Before: a year of waiting for the love you deserve. After: a structured 365-day practice of becoming it.',
  },
  {
    slug: 'you-were-not-born-this-quiet',
    title: 'You Were Not Born This Quiet',
    subtitle: 'Stop People-Pleasing, Understand Self-Abandonment and the Fawning Response, and Find Your Way Back to Yourself',
    series: 'The Reclamation Series',
    hook: 'You were the easy one. You have been her for so long you no longer remember who you were before the editing began.',
    quote: 'You were not born this quiet. You were trained to be.',
    identity: 'For the woman who has been easy, agreeable, and accommodating for so long that she has forgotten there was ever another option.',
    comp: 'Before: the edited self. After: the slow, real way back to who you were before you learned to disappear.',
  },
]

// ─── HTML Renderers ───────────────────────────────────────────────

function renderV1Cover(book, palette) {
  const p = PALETTES[palette]
  const shortTitle = book.title.length > 35
    ? book.title.split(':')[0].trim()
    : book.title
  const shortSub = book.subtitle.length > 70
    ? book.subtitle.substring(0, 67) + '…'
    : book.subtitle

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
* { margin:0; padding:0; box-sizing:border-box; }
body {
  width:${W}px; height:${H}px; overflow:hidden;
  background:${p.bg};
  font-family:${p.sans};
  display:flex; flex-direction:column;
  position:relative;
}
.top-band {
  background:${p.fg};
  height:8px;
}
.content {
  flex:1;
  display:flex; flex-direction:column;
  justify-content:center; align-items:center;
  padding:60px 72px;
  text-align:center;
  position:relative;
}
.series-label {
  font-family:${p.sans};
  font-size:14px;
  font-weight:600;
  letter-spacing:3px;
  text-transform:uppercase;
  color:${p.accent};
  margin-bottom:40px;
}
.title {
  font-family:${p.serif};
  font-size:${shortTitle.length > 25 ? '58px' : '68px'};
  font-weight:normal;
  font-style:italic;
  color:${p.fg};
  line-height:1.15;
  margin-bottom:28px;
}
.divider {
  width:60px;
  height:2px;
  background:${p.accent};
  margin:0 auto 28px;
}
.subtitle {
  font-family:${p.sans};
  font-size:17px;
  color:${p.fgSoft};
  line-height:1.6;
  max-width:620px;
  margin:0 auto 50px;
  font-weight:400;
}
.badge {
  display:inline-block;
  background:${p.badge};
  color:${p.badgeFg};
  font-family:${p.sans};
  font-size:12px;
  font-weight:700;
  letter-spacing:2.5px;
  text-transform:uppercase;
  padding:10px 24px;
}
.author {
  position:absolute;
  bottom:40px;
  left:0; right:0;
  text-align:center;
  font-family:${p.sans};
  font-size:14px;
  font-weight:600;
  letter-spacing:2px;
  text-transform:uppercase;
  color:${p.accent};
}
.corner-accent {
  position:absolute;
  top:40px; left:40px;
  width:40px; height:40px;
  border-top:2px solid ${p.accentLight};
  border-left:2px solid ${p.accentLight};
}
.corner-accent-br {
  position:absolute;
  bottom:80px; right:40px;
  width:40px; height:40px;
  border-bottom:2px solid ${p.accentLight};
  border-right:2px solid ${p.accentLight};
}
.bottom-band {
  background:${p.fg};
  height:4px;
}
</style>
</head><body>
<div class="top-band"></div>
<div class="content">
  <div class="corner-accent"></div>
  <div class="corner-accent-br"></div>
  <div class="series-label">${book.series}</div>
  <div class="title">${shortTitle}</div>
  <div class="divider"></div>
  <div class="subtitle">${shortSub}</div>
  <div class="badge">Available Now</div>
  <div class="author">Nikita Datar</div>
</div>
<div class="bottom-band"></div>
</body></html>`
}

function renderV2Hook(book, palette) {
  const p = PALETTES[palette]
  const words = book.hook.split(' ')
  const mid = Math.floor(words.length / 2)
  const line1 = words.slice(0, mid).join(' ')
  const line2 = words.slice(mid).join(' ')

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
* { margin:0; padding:0; box-sizing:border-box; }
body {
  width:${W}px; height:${H}px; overflow:hidden;
  background:${p.fg};
  font-family:${p.sans};
  display:flex; flex-direction:column;
  position:relative;
}
.bg-texture {
  position:absolute; inset:0;
  background: radial-gradient(ellipse at 30% 70%, ${p.accentLight}18 0%, transparent 60%),
              radial-gradient(ellipse at 70% 30%, ${p.accent}20 0%, transparent 50%);
}
.content {
  flex:1;
  display:flex; flex-direction:column;
  justify-content:center; align-items:flex-start;
  padding:72px;
  position:relative;
  z-index:1;
}
.eyebrow {
  font-family:${p.sans};
  font-size:12px;
  font-weight:700;
  letter-spacing:3px;
  text-transform:uppercase;
  color:${p.accentLight};
  margin-bottom:48px;
  opacity:0.9;
}
.hook-text {
  font-family:${p.serif};
  font-size:${book.hook.length > 60 ? '52px' : '60px'};
  font-style:italic;
  color:${p.badgeFg};
  line-height:1.2;
  margin-bottom:52px;
}
.line-accent {
  width:50px;
  height:3px;
  background:${p.accentLight};
  margin-bottom:36px;
}
.book-title {
  font-family:${p.sans};
  font-size:16px;
  font-weight:600;
  letter-spacing:1.5px;
  text-transform:uppercase;
  color:${p.accentLight};
  opacity:0.85;
  margin-bottom:8px;
}
.author-name {
  font-family:${p.sans};
  font-size:14px;
  color:${p.badgeFg};
  opacity:0.5;
  font-weight:400;
  letter-spacing:1px;
}
.corner-mark {
  position:absolute;
  top:40px; right:40px;
  width:30px; height:30px;
  border-top:1px solid ${p.accentLight};
  border-right:1px solid ${p.accentLight};
  opacity:0.4;
}
</style>
</head><body>
<div class="bg-texture"></div>
<div class="content">
  <div class="corner-mark"></div>
  <div class="eyebrow">New Book</div>
  <div class="hook-text">${book.hook}</div>
  <div class="line-accent"></div>
  <div class="book-title">${book.title}</div>
  <div class="author-name">Nikita Datar</div>
</div>
</body></html>`
}

function renderV3Quote(book, palette) {
  const p = PALETTES[palette]
  const isLong = book.quote.length > 120

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
* { margin:0; padding:0; box-sizing:border-box; }
body {
  width:${W}px; height:${H}px; overflow:hidden;
  background:${p.bgAlt};
  font-family:${p.sans};
  display:flex; flex-direction:column;
  align-items:center; justify-content:center;
  position:relative;
}
.frame {
  position:absolute;
  inset:32px;
  border:1px solid ${p.accentLight};
}
.frame-inner {
  position:absolute;
  inset:40px;
  border:1px solid ${p.accentLight};
  opacity:0.5;
}
.content {
  display:flex; flex-direction:column;
  align-items:center; justify-content:center;
  padding:90px;
  text-align:center;
  position:relative;
  z-index:1;
}
.open-quote {
  font-family:${p.serif};
  font-size:120px;
  color:${p.accent};
  line-height:0.6;
  margin-bottom:28px;
  opacity:0.5;
}
.quote-text {
  font-family:${p.serif};
  font-size:${isLong ? '30px' : '36px'};
  font-style:italic;
  color:${p.fg};
  line-height:1.55;
  margin-bottom:40px;
  max-width:820px;
}
.attribution {
  display:flex; align-items:center; gap:16px;
}
.attr-line {
  width:32px; height:1px; background:${p.accent};
}
.attr-text {
  font-family:${p.sans};
  font-size:13px;
  font-weight:600;
  letter-spacing:2px;
  text-transform:uppercase;
  color:${p.accent};
}
</style>
</head><body>
<div class="frame"></div>
<div class="frame-inner"></div>
<div class="content">
  <div class="open-quote">"</div>
  <div class="quote-text">${book.quote}</div>
  <div class="attribution">
    <div class="attr-line"></div>
    <div class="attr-text">${book.title.split(':')[0].trim()}</div>
    <div class="attr-line"></div>
  </div>
</div>
</body></html>`
}

function renderV4ID(book, palette) {
  const p = PALETTES[palette]

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
* { margin:0; padding:0; box-sizing:border-box; }
body {
  width:${W}px; height:${H}px; overflow:hidden;
  background:${p.bg};
  font-family:${p.sans};
  display:flex; flex-direction:column;
  position:relative;
}
.top-stripe {
  background:${p.accent};
  height:6px;
}
.content {
  flex:1;
  display:flex; flex-direction:column;
  justify-content:center;
  padding:72px 72px 60px;
  position:relative;
}
.label {
  font-family:${p.sans};
  font-size:11px;
  font-weight:700;
  letter-spacing:4px;
  text-transform:uppercase;
  color:${p.accent};
  margin-bottom:40px;
}
.for-text {
  font-family:${p.serif};
  font-size:${book.identity.length > 100 ? '33px' : '38px'};
  color:${p.fg};
  line-height:1.5;
  font-style:italic;
  max-width:850px;
  margin-bottom:52px;
}
.separator {
  display:flex; align-items:center; gap:20px;
  margin-bottom:36px;
}
.sep-line { flex:1; height:1px; background:${p.accentLight}; }
.sep-diamond {
  width:8px; height:8px;
  background:${p.accent};
  transform:rotate(45deg);
}
.book-info {
  display:flex; flex-direction:column; gap:6px;
}
.book-name {
  font-family:${p.sans};
  font-size:17px;
  font-weight:700;
  color:${p.fg};
  letter-spacing:0.5px;
}
.book-byline {
  font-family:${p.sans};
  font-size:13px;
  color:${p.fgSoft};
  letter-spacing:1.5px;
  text-transform:uppercase;
}
.corner-ornament {
  position:absolute;
  bottom:40px; right:40px;
  font-family:${p.serif};
  font-size:80px;
  color:${p.accentLight};
  line-height:1;
  opacity:0.6;
  font-style:italic;
}
</style>
</head><body>
<div class="top-stripe"></div>
<div class="content">
  <div class="label">This Book Is For You If —</div>
  <div class="for-text">${book.identity}</div>
  <div class="separator">
    <div class="sep-line"></div>
    <div class="sep-diamond"></div>
    <div class="sep-line"></div>
  </div>
  <div class="book-info">
    <div class="book-name">${book.title.split(':')[0].trim()}</div>
    <div class="book-byline">Nikita Datar · ${book.series}</div>
  </div>
  <div class="corner-ornament">✦</div>
</div>
</body></html>`
}

function renderV5Comp(book, palette) {
  const p = PALETTES[palette]
  const compParts = book.comp.split('. After: ')
  const before = compParts[0].replace('Before: ', '')
  const after = compParts[1] || ''

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
* { margin:0; padding:0; box-sizing:border-box; }
body {
  width:${W}px; height:${H}px; overflow:hidden;
  background:${p.bg};
  font-family:${p.sans};
  display:flex; flex-direction:column;
  position:relative;
}
.top-bar {
  background:${p.fg};
  height:5px;
}
.content {
  flex:1;
  display:grid;
  grid-template-rows:1fr auto 1fr;
  position:relative;
}
.before-panel {
  display:flex; flex-direction:column;
  justify-content:flex-end;
  padding:52px 72px 32px;
  background:${p.bgAlt};
}
.after-panel {
  display:flex; flex-direction:column;
  justify-content:flex-start;
  padding:32px 72px 52px;
  background:${p.bg};
}
.panel-label {
  font-family:${p.sans};
  font-size:11px;
  font-weight:700;
  letter-spacing:3.5px;
  text-transform:uppercase;
  margin-bottom:14px;
}
.before-label { color:${p.fgSoft}; }
.after-label { color:${p.accent}; }
.panel-text {
  font-family:${p.serif};
  font-size:${Math.max(before.length, (after || '').length) > 70 ? '26px' : '30px'};
  line-height:1.5;
}
.before-text { color:${p.fgSoft}; font-style:italic; }
.after-text { color:${p.fg}; font-style:italic; font-weight:normal; }
.divider-row {
  display:flex; align-items:center; justify-content:center;
  gap:0;
  position:relative;
  z-index:2;
}
.div-left {
  flex:1; height:1px;
  background:linear-gradient(to right, transparent, ${p.accentLight});
}
.div-badge {
  background:${p.badge};
  color:${p.badgeFg};
  font-family:${p.sans};
  font-size:12px;
  font-weight:700;
  letter-spacing:2px;
  text-transform:uppercase;
  padding:10px 24px;
  white-space:nowrap;
}
.div-right {
  flex:1; height:1px;
  background:linear-gradient(to left, transparent, ${p.accentLight});
}
.book-footer {
  position:absolute;
  bottom:28px; right:40px;
  font-family:${p.sans};
  font-size:12px;
  font-weight:600;
  letter-spacing:1.5px;
  text-transform:uppercase;
  color:${p.accent};
  opacity:0.8;
}
</style>
</head><body>
<div class="top-bar"></div>
<div class="content">
  <div class="before-panel">
    <div class="panel-label before-label">Before</div>
    <div class="panel-text before-text">${before}</div>
  </div>
  <div class="divider-row">
    <div class="div-left"></div>
    <div class="div-badge">${book.title.split(':')[0].trim()}</div>
    <div class="div-right"></div>
  </div>
  <div class="after-panel">
    <div class="panel-label after-label">After</div>
    <div class="panel-text after-text">${after}</div>
  </div>
  <div class="book-footer">Nikita Datar</div>
</div>
</body></html>`
}

// ─── Main ─────────────────────────────────────────────────────────

async function main() {
  const outDir = path.join(__dirname, 'images', 'instagram-books')
  fs.mkdirSync(outDir, { recursive: true })

  const browser = await chromium.launch({
    executablePath: '/opt/pw-browsers/chromium',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  })

  const variants = ['V1COVER', 'V2HOOK', 'V3QUOTE', 'V4ID', 'V5COMP']
  const colors = ['CREAM', 'ROSE', 'SAGE', 'SLATE', 'WINE']
  const renders = { V1COVER: renderV1Cover, V2HOOK: renderV2Hook, V3QUOTE: renderV3Quote, V4ID: renderV4ID, V5COMP: renderV5Comp }

  let total = 0
  let errors = 0

  for (const book of BOOKS) {
    for (const variant of variants) {
      for (const color of colors) {
        const filename = `insta_book_${book.slug}_${variant}_${color}.jpg`
        const outPath = path.join(outDir, filename)

        if (fs.existsSync(outPath)) {
          total++
          continue
        }

        try {
          const html = renders[variant](book, color)
          const page = await browser.newPage()
          await page.setViewportSize({ width: W, height: H })
          await page.setContent(html, { waitUntil: 'networkidle' })
          await page.screenshot({ path: outPath, type: 'jpeg', quality: 92 })
          await page.close()
          total++

          if (total % 50 === 0) {
            console.log(`  ${total} images generated...`)
          }
        } catch (err) {
          errors++
          console.error(`ERROR ${filename}: ${err.message}`)
        }
      }
    }
  }

  await browser.close()
  console.log(`\nDone. ${total} images, ${errors} errors.`)
  console.log(`Output: ${outDir}`)
}

main().catch(err => { console.error(err); process.exit(1) })
