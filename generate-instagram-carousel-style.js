#!/usr/bin/env node
/**
 * Instagram images in carousel style — 1080×1080px
 * Matches the exact style of @nikitadatar_ Instagram carousel posts:
 *   - Warm cream (#F2EDE4) or dark (#1A1210) background
 *   - Inner border frame (32px inset)
 *   - Top category label (small spaced caps, terracotta)
 *   - Large serif text, centered (Cormorant Garamond, bold)
 *   - "NIKITA DATAR" attribution at bottom
 *
 * Outputs:
 *   images/instagram-carousel/quotes/   — quote images (32 books × 3 quotes × 2 colors = 192)
 *   images/instagram-carousel/books/    — book content images (16 books × 4 variants × 2 colors = 128)
 *                                         NO cover slides — only hook/quote/identity/comp
 *
 * Total: 320 images
 */

const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')

const W = 1080
const H = 1080

const LIGHT = {
  id: 'LIGHT',
  bg: '#F2EDE4',
  text: '#1A1612',
  textSoft: '#4A3828',
  border: 'rgba(26, 22, 18, 0.13)',
  accent: '#8B6239',
  gold: '#C4A07A',
}

const DARK = {
  id: 'DARK',
  bg: '#1A1210',
  text: '#F0E8DC',
  textSoft: '#C8B89A',
  border: 'rgba(240, 232, 220, 0.14)',
  accent: '#C4A07A',
  gold: '#C4A07A',
}

const PALETTES = [LIGHT, DARK]

// ── Font size based on text length ──────────────────────────────────
function fontSize(text) {
  const len = text.length
  if (len < 70)  return '62px'
  if (len < 110) return '52px'
  if (len < 160) return '44px'
  if (len < 220) return '38px'
  return '32px'
}

// ── Line height based on font size ──────────────────────────────────
function lineHeight(text) {
  const len = text.length
  if (len < 110) return '1.28'
  return '1.35'
}

// ── Core slide HTML ─────────────────────────────────────────────────
function slide(p, topLabel, mainText, bottomLabel) {
  const fs_ = fontSize(mainText)
  const lh_ = lineHeight(mainText)
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&family=Cormorant+SC:wght@400;500;600&display=swap');
* { margin:0; padding:0; box-sizing:border-box; }
body {
  width:${W}px; height:${H}px; overflow:hidden;
  background:${p.bg};
  position:relative;
  display:flex; flex-direction:column;
  align-items:center; justify-content:center;
}
.frame {
  position:absolute;
  inset:32px;
  border:1px solid ${p.border};
  pointer-events:none;
}
.top-label {
  position:absolute;
  top:60px; left:0; right:0;
  text-align:center;
  font-family:'Cormorant SC', serif;
  font-size:12px;
  letter-spacing:0.20em;
  color:${p.accent};
  text-transform:uppercase;
}
.content {
  padding:0 80px;
  text-align:center;
  max-width:960px;
}
.main-text {
  font-family:'Cormorant Garamond', serif;
  font-size:${fs_};
  font-weight:600;
  line-height:${lh_};
  color:${p.text};
  letter-spacing:-0.01em;
}
.bottom-label {
  position:absolute;
  bottom:58px; left:0; right:0;
  text-align:center;
  font-family:'Cormorant SC', serif;
  font-size:12px;
  letter-spacing:0.22em;
  color:${p.accent};
  text-transform:uppercase;
}
</style>
</head>
<body>
  <div class="frame"></div>
  <div class="top-label">${topLabel}</div>
  <div class="content">
    <div class="main-text">${mainText}</div>
  </div>
  <div class="bottom-label">${bottomLabel || 'NIKITA DATAR'}</div>
</body>
</html>`
}

// ── Numbered item slide (for hooks with before/after) ───────────────
function numberedSlide(p, topLabel, number, mainText) {
  const fs_ = fontSize(mainText)
  const lh_ = lineHeight(mainText)
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&family=Cormorant+SC:wght@400;500;600&display=swap');
* { margin:0; padding:0; box-sizing:border-box; }
body {
  width:${W}px; height:${H}px; overflow:hidden;
  background:${p.bg};
  position:relative;
  display:flex; flex-direction:column;
  align-items:center; justify-content:center;
}
.frame {
  position:absolute;
  inset:32px;
  border:1px solid ${p.border};
}
.top-label {
  position:absolute;
  top:60px; left:0; right:0;
  text-align:center;
  font-family:'Cormorant SC', serif;
  font-size:12px;
  letter-spacing:0.20em;
  color:${p.accent};
  text-transform:uppercase;
}
.content {
  display:flex; flex-direction:column;
  align-items:center;
  padding:0 80px;
  text-align:center;
  max-width:960px;
}
.number {
  font-family:'Cormorant Garamond', serif;
  font-size:120px;
  font-weight:600;
  line-height:1;
  color:${p.gold};
  margin-bottom:12px;
  letter-spacing:-0.02em;
}
.main-text {
  font-family:'Cormorant Garamond', serif;
  font-size:${fs_};
  font-weight:600;
  line-height:${lh_};
  color:${p.text};
  letter-spacing:-0.01em;
}
.bottom-label {
  position:absolute;
  bottom:58px; left:0; right:0;
  text-align:center;
  font-family:'Cormorant SC', serif;
  font-size:12px;
  letter-spacing:0.22em;
  color:${p.accent};
  text-transform:uppercase;
}
</style>
</head>
<body>
  <div class="frame"></div>
  <div class="top-label">${topLabel}</div>
  <div class="content">
    <div class="number">${number}</div>
    <div class="main-text">${mainText}</div>
  </div>
  <div class="bottom-label">NIKITA DATAR</div>
</body>
</html>`
}

// ── Quote books data (32 books) ──────────────────────────────────────
const QUOTE_BOOKS = [
  { slug: 'anxiety-rewired', topic: 'NERVOUS SYSTEM', quotes: [
    'Your anxiety is not a thinking problem. It is a nervous system problem, and no amount of positive thinking can override a body that has already decided you are in danger.',
    'You cannot think your way out of a nervous system response. You have to move through it — in the body, through the breath, in real time.',
    'The amygdala does not care about your arguments. It cares about safety. Learning to speak its language is the actual work.',
  ]},
  { slug: 'born-to-break-the-cycle', topic: 'GENERATIONAL TRAUMA', quotes: [
    'You did not inherit these patterns by accident. You inherited them by proximity. You are the first person in your lineage paying close enough attention to notice.',
    'Breaking the cycle does not mean rejecting your family. It means being the one who refuses to pass on what was not theirs to carry either.',
    'The patterns you are trying to break have been running for generations. Your awareness of them is not ordinary. It is extraordinary.',
  ]},
  { slug: 'healing-the-emotionally-unavailable-father', topic: 'THE FATHER WOUND', quotes: [
    'You learned this before you had language for it: love arrives as a response to performance. That lesson is still running in every relationship you have.',
    'He was there. He was at the school plays. He paid the bills. And still, something was missing. That missing thing shaped everything.',
    'The wound left by the father who was present and emotionally absent is different from abandonment. It is subtler, and in some ways, harder to name.',
  ]},
  { slug: 'healing-the-father-wound-journal', topic: 'HEALING WORK', quotes: [
    'The wound does not heal through understanding alone. It heals through meeting the daughter who carried it — the one who is still waiting to be seen.',
    'Most books tell you what happened. This work begins where those books stop: in the actual texture of your adult life, three pages at a time.',
    'You are not journaling to perform healing. You are journaling to find the evidence of the wound you have been living with for years.',
  ]},
  { slug: 'healing-the-hyper-independence-wound', topic: 'HYPER-INDEPENDENCE', quotes: [
    'The not-asking became a reflex. The reflex became a personality. The personality became a life. The life became a kind of loneliness you could not explain.',
    'Hyper-independence is not strength. It is a nervous system that learned, very early, that needing people was not safe.',
    'You do not think of yourself as wounded. You think of yourself as capable. Those two things are not mutually exclusive.',
  ]},
  { slug: 'healing-the-people-pleaser-wound', topic: 'PEOPLE PLEASING', quotes: [
    'People pleasing is not your personality. It is a survival response — the precise behavioral output of a nervous system that learned accommodation was the price of belonging.',
    'Your nervous system still believes that keeping others comfortable is the safest available option. No boundary-setting workshop changes what the body still believes.',
    'You have been trained to read the room before you read yourself. The work of healing is learning to read yourself first.',
  ]},
  { slug: 'shadow-work-complete-guide', topic: 'SHADOW WORK', quotes: [
    'What you exile in yourself does not disappear. It goes underground and runs your life from there.',
    'Shadow work is not about becoming darker. It is about becoming whole enough that you stop giving your shadow permission to run you.',
    'The parts of yourself you have denied are not your worst parts. They are your most honest ones.',
  ]},
  { slug: 'the-almost-relationship', topic: 'SITUATIONSHIPS', quotes: [
    'The situationship is not bad timing. It is not about them. It is the attachment wound in its most modern form — and it has been running in you since long before this person arrived.',
    'You are not confused about this relationship. Your nervous system knows exactly what it is doing. The confusion is just what it feels like to run an old survival pattern.',
    'The grief of the almost is real. It has no social container. No one sends condolences for the relationship that never quite became one.',
  ]},
  { slug: 'the-anatomy-of-the-father-wound', topic: 'WOUND ANATOMY', quotes: [
    'What is not metabolized in one generation is passed on to the next — through the nervous system, the epigenome, and the story we tell ourselves about love.',
    'The father wound does not stay in childhood. It rewires the HPA axis, disrupts the dopamine system, and runs in every relationship you have with authority, desire, and your own worthiness.',
    'Healing the father wound is not about forgiving him. It is about reclaiming the parts of yourself that were organized around his absence.',
  ]},
  { slug: 'the-life-that-is-already-yours', topic: 'SELF-RECLAMATION', quotes: [
    'The unlived life is not a failure of motivation. It is a failure of nervous system safety. When the body does not feel safe enough to have what it wants, it will not allow you to reach for it.',
    'You have done the work. You understand the patterns. You are still not living the life that feels like yours. That gap is not a character flaw. It is a somatic one.',
    'The life you want is not far from you. It is waiting just past the nervous system response that has been keeping it at a safe distance.',
  ]},
  { slug: 'the-waiting-is-the-wound', topic: 'ANXIOUS ATTACHMENT', quotes: [
    'You feel every goodbye before it happens. You have always been bracing for loss in the middle of being loved. That bracing is not pessimism. It is a nervous system that never received the message that it was safe to stay.',
    'You love before it is safe to love. That is not a character flaw. It is what happens when the nervous system learned early that love arrives or leaves on a schedule you cannot predict.',
    'The waiting is not the problem. The waiting is the wound. The feeling that the other shoe is always about to drop — that is the work.',
  ]},
  { slug: 'two-and-a-half', topic: 'THE SELF', quotes: [
    'You are not one self. You are three. The one you were before the world got to you. The one you became to survive. And the one still waiting to be found.',
    'Wholeness is not about becoming someone new. It is about meeting the person who was there before the editing began.',
    'The gold in the dark is real. What you have buried in yourself to survive is also the most alive thing you have.',
  ]},
  { slug: 'was-it-abuse', topic: 'COVERT ABUSE', quotes: [
    'When harm is subtle, it becomes easier to doubt yourself than to name it. That self-doubt is not a character weakness. It is a feature of how coercive control works.',
    'Abuse does not always leave visible marks. The invisible ones — the ones written into your nervous system, your sense of self, your capacity to trust — are the most important ones to name.',
    'You keep saying it wasn\'t that bad. That sentence is the wound talking. Harm does not need to be dramatic to be real.',
  ]},
  { slug: 'you-are-not-hard-to-love', topic: 'ANXIOUS ATTACHMENT', quotes: [
    'You are not hard to love. You have never been hard to love. You are carrying a body that learned early that love was conditional — and that body is still waiting for the update.',
    'You know what anxious attachment is. You have journaled about it. You are still checking your phone. That is not a failure of insight. That is a body that has not yet received the news.',
    'The 3am waking with the question still running — that is not weakness. That is what it feels like to live in a nervous system that has not yet learned it is safe to rest.',
  ]},
  { slug: 'you-are-the-love-you-seek', topic: 'SELF-LOVE', quotes: [
    'You cannot receive from others what you have not yet learned to give yourself. This is not a cliché. It is a fact of nervous system architecture.',
    'Three hundred and sixty-five confrontations with the self you have been waiting to meet. Because she was always there — you just kept looking past her.',
    'The love you seek is not outside you. It is in the parts of yourself you have not yet learned to inhabit fully.',
  ]},
  { slug: 'you-were-not-born-this-quiet', topic: 'SELF-ABANDONMENT', quotes: [
    'You were not born this quiet. You were trained to be. And somewhere in the training, you forgot that there was ever a version of you that spoke without editing herself first.',
    'The easy one. The agreeable one. The one who never seemed to need much. That version of you was trained by an environment that rewarded accommodation and punished need.',
    'The slow way back is not a dramatic transformation. It is the accumulation of small moments in which you choose the true thing over the managed thing.',
  ]},
  { slug: 'she-was-not-low-maintenance', topic: 'SELF-ABANDONMENT', quotes: [
    'She was not low maintenance. She was trained. Trained by early environments that confirmed: wanting less makes you more lovable.',
    'The woman who needs nothing learned very early that needing things had consequences. Her ease is not a personality. It is a scar.',
    'Wanting more is not being high maintenance. It is being human. The woman who forgot that did not forget it on her own.',
  ]},
  { slug: 'healing-the-father-wound', topic: 'THE FATHER WOUND', quotes: [
    'The wound left by an absent, withholding, or harmful father does not stay in childhood. It runs in every relationship, in every room you enter, in everything you believe about whether you deserve to be loved.',
    'Healing the father wound is not about him. It is about reclaiming the daughter who organized her entire life around someone who could not give her what she needed.',
    'You have been trying to earn something from someone who was never able to give it. That is not your failure. That is the wound.',
  ]},
  { slug: 'healing-the-mother-wound', topic: 'THE MOTHER WOUND', quotes: [
    'The mother wound is the first wound. It lives in the nervous system before language. It is the template on which all other attachments are built.',
    'You are not angry at your mother because she failed you. You are angry because you needed her so completely, and the need was met imperfectly, and you are still carrying the gap.',
    'Healing the mother wound does not mean forgiving everything or nothing. It means reclaiming what the wound took — your sense of your own worth, your right to take up space, your capacity to trust.',
  ]},
  { slug: 'the-shadow-work', topic: 'SHADOW WORK', quotes: [
    'Integration is not about destroying your darkness. It is about meeting it honestly enough that it no longer needs to run you from behind.',
    'The shadow is not what is wrong with you. It is everything you learned to hide — from others, and finally from yourself.',
    'What you have never allowed yourself to feel has not gone away. It is living rent-free in your relationships, your body, and your capacity to receive love.',
  ]},
  { slug: 'this-is-how-you-choose-yourself', topic: 'CHOOSING YOURSELF', quotes: [
    'Choosing yourself does not look like a dramatic declaration. It looks like the pause before the reflexive yes.',
    'The managed version of yourself is not a failure of authenticity. It is what happens when authenticity has never felt safe. This is the work of making it safe.',
    'You have been choosing everyone else for so long that choosing yourself feels selfish. That feeling is not guidance. That feeling is the wound.',
    'The quiet version of choosing yourself — in the small moment, in the ordinary conversation — is the only version that actually accumulates into a life.',
    'You do not need a dramatic transformation. You need the accumulation of small moments in which you choose the true thing over the managed thing.',
    'Outgrowing who you had to be is not a betrayal of the people who knew that version of you. It is the most honest thing you can do.',
    'The return to yourself is not a destination. It is a practice. And it begins, almost always, with one honest moment you do not manage away.',
  ]},
  { slug: 'the-fawn-response', topic: 'FAWN RESPONSE', quotes: [
    'The fawn response is the fourth survival strategy — alongside fight, flight, and freeze. It shows up as warmth, agreeableness, and reliability. Inside the body of the person running it, it feels like a five-alarm activation being managed by social skill.',
    'You have never been a pushover. You have been a person whose nervous system learned that keeping other people comfortable was the safest available option.',
    'The fawn response is not a character flaw. It is a survival strategy that was once genuinely the safest option — and has been running on autopilot ever since.',
  ]},
  { slug: 'you-are-not-fine', topic: 'HIGH-FUNCTIONING', quotes: [
    'High-functioning depression wears the face of a life. The promotion, the friendships, the dinner cooked. The functioning is the form the suffering has taken.',
    'You are not fine. You are very good at managing. Those are not the same thing.',
    'The depression that goes undetected is often the most sophisticated. It has learned to look exactly like a person who is doing well.',
  ]},
  { slug: 'the-observer', topic: 'CONSCIOUSNESS', quotes: [
    'What quantum physics discovered in 1927, what the neuroscience of the predictive brain has established, and what every serious contemplative tradition arrived at through direct investigation: you are not receiving reality. You are constituting it.',
    'The observer is not separate from the observed. That is not a philosophical position. It is an empirical finding — and it changes everything about how you understand your suffering.',
    'The reality you inhabit is not delivered to you. It is constituted by you, in every moment, through the quality of your attention.',
  ]},
  { slug: 'what-gratitude-actually-does', topic: 'GRATITUDE', quotes: [
    'The gap — the continuous calculation between what is and what should be — is the source of most human suffering. Gratitude does not close the gap. It dissolves the frame that made the gap seem like the truth.',
    'Gratitude is not positivity. It is a perceptual shift that changes what consciousness is organized around. That shift is biological, psychological, and in every serious wisdom tradition, transformational.',
    'What if getting what you want keeps failing to make you feel you have enough? That question is at the center of this book — and the answer is not what the self-help industry told you.',
  ]},
  { slug: 'unfriended', topic: 'FRIENDSHIP LOSS', quotes: [
    'The grief of a lost friendship is real. It has no ritual, no condolences, no word for what you are carrying. That is not because it is small. It is because we have not yet built the container for it.',
    'When a close friendship ends — through a slow fade, a sudden ghost, or two lives quietly growing apart — you are allowed to grieve it fully. It was a loss. It deserves to be named as one.',
    'The loss of a friendship rewires the brain the same way romantic loss does. That is not a metaphor. It is neuroscience.',
  ]},
  { slug: 'emotionally-unavailable', topic: 'EMOTIONAL WALLS', quotes: [
    'Emotional unavailability is rarely a personality flaw. It is a protective response — a wall built by a nervous system that learned early that vulnerability leads to rejection.',
    'Whether you pull away when closeness deepens, or consistently attract partners who keep you at arm\'s length, the pattern is running in you — and it was built before you had a word for it.',
    'The relationship that keeps not quite working is not a problem of compatibility. It is a problem of two nervous systems, both organized around the same early conclusion: closeness is dangerous.',
  ]},
  { slug: 'the-woman-who-had-to-become-strong-too-early', topic: 'PARENTIFICATION', quotes: [
    'She learned to read the room before she learned to read. No one told her what that cost.',
    'The eldest daughter. The strong friend. The woman everyone leans on and no one checks on. This is for her.',
    'You were the one who held it together. That was never your job. It was your survival strategy.',
  ]},
  { slug: 'the-mirror-of-behavior', topic: 'SELF-AWARENESS', quotes: [
    'Your behavior toward other people is a mirror. It reflects, with remarkable precision, the relationship you have with yourself.',
    'The way you treat the people you love — the withdrawal, the overgiving, the criticism, the disappearing — these are not character flaws. They are data.',
    'What you will not allow yourself to receive, you will not fully give. The mirror works in both directions.',
  ]},
  { slug: 'built-for-one', topic: 'SOLO BUSINESS', quotes: [
    'You have tried optimization. You have added AI tools. You have set boundaries. And yet you are still exhausted. Here is what nobody tells you: your tools are not the problem. Your business model is.',
    'A solo business that is burning you out is not a productivity problem. It is a structural problem. And structural problems require structural solutions.',
    'The business that serves you is not a compromise. It is the only sustainable version. Building it is not self-indulgent. It is strategic.',
  ]},
  { slug: 'the-cycle-synced-calendar', topic: 'CYCLE SYNCING', quotes: [
    'Your menstrual cycle is not a productivity problem to manage. It is the most powerful business strategy you are not using.',
    'You have been told to show up the same way every day. You have never been able to, and you have been blaming yourself for it. This is what actually works instead.',
    'The 28-day cycle is not a liability. It is an architecture. Build your business on it.',
  ]},
  { slug: 'hyper-independence-wound-journal', topic: 'HYPER-INDEPENDENCE', quotes: [
    'The not-asking is not a strength. It is what happens when asking feels dangerous. This journal is the place you begin to ask.',
    'Three months of tracing the wound in real time — in your relationships, your body, your daily decisions. Not understanding it. Living through it honestly.',
    'You have been doing it alone for so long. This is what it looks like to begin doing it with yourself.',
  ]},
]

// ── Book content data (16 books — no cover slides) ───────────────────
const CONTENT_BOOKS = [
  { slug: 'anxiety-rewired', topic: 'NERVOUS SYSTEM',
    hook: 'Your anxiety is not a thinking problem. It is a nervous system problem.',
    quote: 'You cannot think your way out of a nervous system response. You have to move through it.',
    identity: 'For the woman who has tried every mindset shift and still wakes at 3am, heart racing, waiting for calm that never quite arrives.',
    comp: 'Before: managing anxiety in your mind. After: resetting it in your body — in under three hours.' },
  { slug: 'born-to-break-the-cycle', topic: 'GENERATIONAL TRAUMA',
    hook: 'You did not inherit these patterns by accident. You inherited them by proximity.',
    quote: 'You are not broken. You are the first person in your lineage paying close enough attention to notice.',
    identity: 'For the woman who feels the weight of what her parents carried — and is determined to be the last one who carries it.',
    comp: 'Before: repeating what was done to you. After: understanding it well enough to stop.' },
  { slug: 'healing-emotionally-unavailable-father', topic: 'THE FATHER WOUND',
    hook: 'He was there. He was at the school plays. He paid the bills. And still, something was missing.',
    quote: 'You learned this before you had language for it: love arrives as a response to performance.',
    identity: 'For the woman whose father was present in the room and absent in every other way that mattered.',
    comp: 'Before: confusing love with approval. After: understanding where the confusion began — and how to heal it.' },
  { slug: 'healing-father-wound-journal', topic: 'HEALING WORK',
    hook: 'Most books tell you what happened. This journal begins where those books stop.',
    quote: 'The wound does not heal through understanding alone. It heals through meeting the daughter who carried it.',
    identity: 'For the woman who has read all the books on the father wound and is finally ready to do the work.',
    comp: 'Before: knowing the wound intellectually. After: tracing it through your actual adult life, three pages at a time.' },
  { slug: 'healing-hyper-independence', topic: 'HYPER-INDEPENDENCE',
    hook: 'You handle everything. And you cannot explain why you are still this tired.',
    quote: 'The not-asking became a reflex. The reflex became a personality. The personality became a life.',
    identity: 'For the woman who has never needed anyone — and is beginning to wonder what that actually cost her.',
    comp: 'Before: thinking your independence is a strength. After: seeing it as a wound in disguise.' },
  { slug: 'healing-the-people-pleaser-wound', topic: 'PEOPLE PLEASING',
    hook: 'People pleasing is not your personality. It is a survival response.',
    quote: 'Your nervous system learned accommodation was the price of belonging. No amount of willpower changes what your body still believes.',
    identity: 'For the woman who has spent her whole life making sure everyone else is comfortable — while silently disappearing.',
    comp: 'Before: calling it kindness. After: recognizing it as a nervous system pattern — and learning to change it somatically.' },
  { slug: 'shadow-work-complete', topic: 'SHADOW WORK',
    hook: 'Shadow work is not about becoming darker. It is about becoming whole.',
    quote: 'What you exile in yourself does not disappear. It goes underground and runs your life from there.',
    identity: 'For the woman who is done managing her shadow and is ready to integrate it.',
    comp: 'Before: suppressing what you cannot accept in yourself. After: understanding it, meeting it, and integrating it.' },
  { slug: 'the-almost-relationship', topic: 'SITUATIONSHIPS',
    hook: 'You are in a relationship. Except that you are not.',
    quote: 'The situationship is not bad timing. It is not about them. It is the attachment wound in its most modern form.',
    identity: 'For the woman who keeps almost having the thing she wants — and is finally asking why she stays in the almost.',
    comp: 'Before: calling it a confusing situationship. After: seeing it as your nervous system running a very old pattern.' },
  { slug: 'the-anatomy-of-the-father-wound', topic: 'WOUND ANATOMY',
    hook: 'The wound left by your father did not stay in your childhood. It rewired your biology.',
    quote: 'What is not metabolized in one generation is passed on to the next — through the nervous system, the epigenome, and the story we tell ourselves about love.',
    identity: 'For the woman who has spent years trying to understand her relationship with her father — and is ready for the most complete account that exists.',
    comp: 'Before: a wound you could name but not explain. After: a full biological, psychological, and cultural account of what happened.' },
  { slug: 'the-life-that-is-already-yours', topic: 'SELF-RECLAMATION',
    hook: 'You have read the books. You understand the patterns. You are still not living the life that feels like yours.',
    quote: 'The unlived life is not a failure of motivation. It is a failure of nervous system safety — and that is something you can actually change.',
    identity: 'For the woman who has done the work, knows the theory, and is still waiting to actually arrive in her own life.',
    comp: 'Before: understanding why you hold yourself back. After: a 692-page complete account of how to stop.' },
  { slug: 'the-waiting-is-the-wound', topic: 'ANXIOUS ATTACHMENT',
    hook: 'You feel every goodbye before it happens. You have always been bracing for loss in the middle of being loved.',
    quote: 'You love before it is safe to love. The body learned this before the mind had words for it.',
    identity: 'For the woman who has been waiting for the other shoe to drop for so long she can no longer feel the floor.',
    comp: 'Before: calling it love. After: understanding why your nervous system never received the message that it was safe to arrive.' },
  { slug: 'two-and-a-half', topic: 'THE SELF',
    hook: 'You are three selves. The one you were before the world got to you. The one you became to survive. And the one still waiting.',
    quote: 'Wholeness is not about becoming someone new. It is about meeting the person who was there before the editing began.',
    identity: 'For the woman who has always had the feeling that she is performing a version of herself — and is ready to find the original.',
    comp: 'Before: living as the adaptive self. After: discovering the self who was always there, waiting to be found.' },
  { slug: 'was-it-abuse', topic: 'COVERT ABUSE',
    hook: 'When harm is subtle, it becomes easier to doubt yourself than to name it.',
    quote: 'Abuse does not always leave visible marks. The ones it leaves inside are the hardest to name — and the most important.',
    identity: 'For the woman who keeps saying "it wasn\'t that bad" — and somewhere inside knows that is exactly the problem.',
    comp: 'Before: uncertainty, self-doubt, the question that never quiets. After: clear frameworks for naming what happened.' },
  { slug: 'you-are-not-hard-to-love', topic: 'ANXIOUS ATTACHMENT',
    hook: 'You know what anxious attachment is. You have journaled about it. You are still checking your phone.',
    quote: 'You are not hard to love. You have never been hard to love. You are carrying a body that learned early that love was conditional.',
    identity: 'For the woman who understands her anxious attachment intellectually and is exhausted by the gap between knowing and changing.',
    comp: 'Before: knowing the pattern. After: sitting with the body that runs it — and finally beginning to change it.' },
  { slug: 'you-are-the-love-you-seek', topic: 'SELF-LOVE',
    hook: 'Three hundred and sixty-five confrontations with the self you have been waiting to meet.',
    quote: 'You cannot receive from others what you have not yet learned to give yourself. This is not a cliché. It is a fact of nervous system architecture.',
    identity: 'For the woman who is tired of looking for the love she needs outside herself — and is finally ready to find it within.',
    comp: 'Before: a year of waiting for the love you deserve. After: a structured 365-day practice of becoming it.' },
  { slug: 'you-were-not-born-this-quiet', topic: 'SELF-ABANDONMENT',
    hook: 'You were the easy one. You have been her for so long you no longer remember who you were before the editing began.',
    quote: 'You were not born this quiet. You were trained to be.',
    identity: 'For the woman who has been easy, agreeable, and accommodating for so long that she has forgotten there was ever another option.',
    comp: 'Before: the edited self. After: the slow, real way back to who you were before you learned to disappear.' },
]

// ── Main ─────────────────────────────────────────────────────────────
async function main() {
  const browser = await chromium.launch({
    executablePath: '/opt/pw-browsers/chromium',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  })
  const page = await browser.newPage()
  await page.setViewportSize({ width: W, height: H })

  const quotesDir = path.join(__dirname, 'images/instagram-carousel/quotes')
  const booksDir  = path.join(__dirname, 'images/instagram-carousel/books')
  fs.mkdirSync(quotesDir, { recursive: true })
  fs.mkdirSync(booksDir,  { recursive: true })

  let done = 0
  let skipped = 0

  // ── QUOTES ────────────────────────────────────────────────────────
  console.log('Generating quote images...')
  for (const book of QUOTE_BOOKS) {
    for (let i = 0; i < book.quotes.length; i++) {
      for (const p of PALETTES) {
        const filename = `insta_q_${book.slug}_Q${i + 1}_${p.id}.jpg`
        const outPath = path.join(quotesDir, filename)
        if (fs.existsSync(outPath)) { skipped++; continue }

        const html = slide(p, book.topic, book.quotes[i])
        await page.setContent(html, { waitUntil: 'networkidle' })
        await page.screenshot({ path: outPath, type: 'jpeg', quality: 92 })
        done++
        if (done % 20 === 0) process.stdout.write(`  quotes: ${done} done\r`)
      }
    }
  }
  console.log(`\nQuotes done: ${done} images`)

  // ── BOOK CONTENT (no covers) ──────────────────────────────────────
  console.log('Generating book content images...')
  const bookStart = done
  for (const book of CONTENT_BOOKS) {
    // V2: Hook
    for (const p of PALETTES) {
      const fn = `insta_book_${book.slug}_HOOK_${p.id}.jpg`
      const outPath = path.join(booksDir, fn)
      if (!fs.existsSync(outPath)) {
        const html = slide(p, book.topic, book.hook)
        await page.setContent(html, { waitUntil: 'networkidle' })
        await page.screenshot({ path: outPath, type: 'jpeg', quality: 92 })
        done++
      } else skipped++
    }

    // V3: Quote
    for (const p of PALETTES) {
      const fn = `insta_book_${book.slug}_QUOTE_${p.id}.jpg`
      const outPath = path.join(booksDir, fn)
      if (!fs.existsSync(outPath)) {
        const html = slide(p, book.topic, book.quote)
        await page.setContent(html, { waitUntil: 'networkidle' })
        await page.screenshot({ path: outPath, type: 'jpeg', quality: 92 })
        done++
      } else skipped++
    }

    // V4: Identity statement
    for (const p of PALETTES) {
      const fn = `insta_book_${book.slug}_IDENTITY_${p.id}.jpg`
      const outPath = path.join(booksDir, fn)
      if (!fs.existsSync(outPath)) {
        const html = slide(p, book.topic, book.identity)
        await page.setContent(html, { waitUntil: 'networkidle' })
        await page.screenshot({ path: outPath, type: 'jpeg', quality: 92 })
        done++
      } else skipped++
    }

    // V5: Comp (before/after) — use numbered slide for before/after
    for (const p of PALETTES) {
      const [before, after] = book.comp.split('. After:')
      if (before && after) {
        // Before slide
        const fn1 = `insta_book_${book.slug}_BEFORE_${p.id}.jpg`
        const out1 = path.join(booksDir, fn1)
        if (!fs.existsSync(out1)) {
          const html = numberedSlide(p, book.topic, 'BEFORE', before.replace('Before: ', ''))
          await page.setContent(html, { waitUntil: 'networkidle' })
          await page.screenshot({ path: out1, type: 'jpeg', quality: 92 })
          done++
        } else skipped++

        // After slide
        const fn2 = `insta_book_${book.slug}_AFTER_${p.id}.jpg`
        const out2 = path.join(booksDir, fn2)
        if (!fs.existsSync(out2)) {
          const html = numberedSlide(p, book.topic, 'AFTER', after.trim())
          await page.setContent(html, { waitUntil: 'networkidle' })
          await page.screenshot({ path: out2, type: 'jpeg', quality: 92 })
          done++
        } else skipped++
      }
    }
  }

  await browser.close()

  const totalQ = QUOTE_BOOKS.reduce((sum, b) => sum + b.quotes.length, 0) * PALETTES.length
  const totalB = CONTENT_BOOKS.length * 5 * PALETTES.length  // hook + quote + identity + before + after
  console.log(`\nComplete. Generated: ${done}  Skipped: ${skipped}`)
  console.log(`Expected: ~${totalQ} quotes + ~${totalB} book images = ~${totalQ + totalB} total`)
  console.log(`Output: images/instagram-carousel/`)
}

main().catch(err => { console.error(err); process.exit(1) })
