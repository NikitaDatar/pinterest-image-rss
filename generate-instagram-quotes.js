#!/usr/bin/env node
/**
 * Instagram quote image generator — 1080×1080px square
 * 32 books × 3-7 quotes × 5 colors = 500 images
 * Colors: CREAM, ROSE, SAGE, SLATE, WINE
 */

const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')

const W = 1080
const H = 1080

// ─── Color Palettes ───────────────────────────────────────────────
const PALETTES = {
  CREAM: { bg: '#F7F3EE', fg: '#2C1810', fgSoft: '#5C4033', accent: '#8B6B4A', accentLight: '#D4B896', serif: 'Georgia, "Times New Roman", serif', sans: '"Helvetica Neue", Arial, sans-serif' },
  ROSE:  { bg: '#FDF0F0', fg: '#2D1515', fgSoft: '#7A3535', accent: '#C4625C', accentLight: '#F0C4C0', serif: 'Georgia, "Times New Roman", serif', sans: '"Helvetica Neue", Arial, sans-serif' },
  SAGE:  { bg: '#F0F4EE', fg: '#1A2C1A', fgSoft: '#3D5C3D', accent: '#5A7A5A', accentLight: '#B8D4B8', serif: 'Georgia, "Times New Roman", serif', sans: '"Helvetica Neue", Arial, sans-serif' },
  SLATE: { bg: '#F0F2F5', fg: '#1A2030', fgSoft: '#3A4560', accent: '#4A6080', accentLight: '#B0C0D8', serif: 'Georgia, "Times New Roman", serif', sans: '"Helvetica Neue", Arial, sans-serif' },
  WINE:  { bg: '#F5F0F3', fg: '#280D20', fgSoft: '#5C2850', accent: '#8C3A6E', accentLight: '#D4A8C4', serif: 'Georgia, "Times New Roman", serif', sans: '"Helvetica Neue", Arial, sans-serif' },
}

// ─── Quote Data — 3 quotes per book × 32 books = 96 (+ 4 extra for this-is-how-you-choose-yourself) = 100 ───
const BOOKS = [
  {
    slug: 'anxiety-rewired',
    title: 'Anxiety Rewired',
    quotes: [
      'Your anxiety is not a thinking problem. It is a nervous system problem, and no amount of positive thinking can override a body that has already decided you are in danger.',
      'You cannot think your way out of a nervous system response. You have to move through it — in the body, through the breath, in real time.',
      'The amygdala does not care about your arguments. It cares about safety. Learning to speak its language is the actual work.',
    ],
  },
  {
    slug: 'born-to-break-the-cycle',
    title: 'Born to Break the Cycle',
    quotes: [
      'You did not inherit these patterns by accident. You inherited them by proximity. You are the first person in your lineage paying close enough attention to notice.',
      'Breaking the cycle does not mean rejecting your family. It means being the one who refuses to pass on what was not theirs to carry either.',
      'The patterns you are trying to break have been running for generations. Your awareness of them is not ordinary. It is extraordinary.',
    ],
  },
  {
    slug: 'healing-the-emotionally-unavailable-father',
    title: 'Healing the Wound of the Emotionally Unavailable Father',
    quotes: [
      'You learned this before you had language for it: love arrives as a response to performance. That lesson is still running in every relationship you have.',
      'He was there. He was at the school plays. He paid the bills. And still, something was missing. That missing thing shaped everything.',
      'The wound left by the father who was present and emotionally absent is different from abandonment. It is subtler, and in some ways, harder to name.',
    ],
  },
  {
    slug: 'healing-the-father-wound-journal',
    title: 'Healing the Father Wound: A 90-Day Journal',
    quotes: [
      'The wound does not heal through understanding alone. It heals through meeting the daughter who carried it — the one who is still waiting to be seen.',
      'Most books tell you what happened. This work begins where those books stop: in the actual texture of your adult life, three pages at a time.',
      'You are not journaling to perform healing. You are journaling to find the evidence of the wound you have been living with for years.',
    ],
  },
  {
    slug: 'healing-the-hyper-independence-wound',
    title: 'Healing the Hyper-Independence Wound',
    quotes: [
      'The not-asking became a reflex. The reflex became a personality. The personality became a life. The life became a kind of loneliness you could not explain.',
      'Hyper-independence is not strength. It is a nervous system that learned, very early, that needing people was not safe.',
      'You do not think of yourself as wounded. You think of yourself as capable. Those two things are not mutually exclusive.',
    ],
  },
  {
    slug: 'healing-the-people-pleaser-wound',
    title: 'Healing the People-Pleaser Wound',
    quotes: [
      'People pleasing is not your personality. It is a survival response — the precise behavioral output of a nervous system that learned accommodation was the price of belonging.',
      'Your nervous system still believes that keeping others comfortable is the safest available option. No boundary-setting workshop changes what the body still believes.',
      'You have been trained to read the room before you read yourself. The work of healing is learning to read yourself first.',
    ],
  },
  {
    slug: 'shadow-work-complete-guide',
    title: 'Shadow Work: The Complete Guide',
    quotes: [
      'What you exile in yourself does not disappear. It goes underground and runs your life from there.',
      'Shadow work is not about becoming darker. It is about becoming whole enough that you stop giving your shadow permission to run you.',
      'The parts of yourself you have denied are not your worst parts. They are your most honest ones.',
    ],
  },
  {
    slug: 'the-almost-relationship',
    title: 'The Almost Relationship',
    quotes: [
      'The situationship is not bad timing. It is not about them. It is the attachment wound in its most modern form — and it has been running in you since long before this person arrived.',
      'You are not confused about this relationship. Your nervous system knows exactly what it is doing. The confusion is just what it feels like to run an old survival pattern.',
      'The grief of the almost is real. It has no social container. No one sends condolences for the relationship that never quite became one.',
    ],
  },
  {
    slug: 'the-anatomy-of-the-father-wound',
    title: 'The Anatomy of the Father Wound',
    quotes: [
      'What is not metabolized in one generation is passed on to the next — through the nervous system, the epigenome, and the story we tell ourselves about love.',
      'The father wound does not stay in childhood. It rewires the HPA axis, disrupts the dopamine system, and runs in every relationship you have with authority, desire, and your own worthiness.',
      'Healing the father wound is not about forgiving him. It is about reclaiming the parts of yourself that were organized around his absence.',
    ],
  },
  {
    slug: 'the-life-that-is-already-yours',
    title: 'The Life That Is Already Yours',
    quotes: [
      'The unlived life is not a failure of motivation. It is a failure of nervous system safety. When the body does not feel safe enough to have what it wants, it will not allow you to reach for it.',
      'You have done the work. You understand the patterns. You are still not living the life that feels like yours. That gap is not a character flaw. It is a somatic one.',
      'The life you want is not far from you. It is waiting just past the nervous system response that has been keeping it at a safe distance.',
    ],
  },
  {
    slug: 'the-waiting-is-the-wound',
    title: 'The Waiting Is the Wound',
    quotes: [
      'You feel every goodbye before it happens. You have always been bracing for loss in the middle of being loved. That bracing is not pessimism. It is a nervous system that never received the message that it was safe to stay.',
      'You love before it is safe to love. That is not a character flaw. It is what happens when the nervous system learned early that love arrives or leaves on a schedule you cannot predict.',
      'The waiting is not the problem. The waiting is the wound. The feeling that the other shoe is always about to drop — that is the work.',
    ],
  },
  {
    slug: 'two-and-a-half',
    title: 'Two and a Half: The Gold in the Dark',
    quotes: [
      'You are not one self. You are three. The one you were before the world got to you. The one you became to survive. And the one still waiting to be found.',
      'Wholeness is not about becoming someone new. It is about meeting the person who was there before the editing began.',
      'The gold in the dark is real. What you have buried in yourself to survive is also the most alive thing you have.',
    ],
  },
  {
    slug: 'was-it-abuse',
    title: 'Was It Abuse?',
    quotes: [
      'When harm is subtle, it becomes easier to doubt yourself than to name it. That self-doubt is not a character weakness. It is a feature of how coercive control works.',
      'Abuse does not always leave visible marks. The invisible ones — the ones written into your nervous system, your sense of self, your capacity to trust — are the most important ones to name.',
      'You keep saying it wasn\'t that bad. That sentence is the wound talking. Harm does not need to be dramatic to be real.',
    ],
  },
  {
    slug: 'you-are-not-hard-to-love',
    title: 'You Are Not Hard to Love',
    quotes: [
      'You are not hard to love. You have never been hard to love. You are carrying a body that learned early that love was conditional — and that body is still waiting for the update.',
      'You know what anxious attachment is. You have journaled about it. You are still checking your phone. That is not a failure of insight. That is a body that has not yet received the news.',
      'The 3am waking with the question still running — that is not weakness. That is what it feels like to live in a nervous system that has not yet learned it is safe to rest.',
    ],
  },
  {
    slug: 'you-are-the-love-you-seek',
    title: 'You Are the Love You Seek',
    quotes: [
      'You cannot receive from others what you have not yet learned to give yourself. This is not a cliché. It is a fact of nervous system architecture.',
      'Three hundred and sixty-five confrontations with the self you have been waiting to meet. Because she was always there — you just kept looking past her.',
      'The love you seek is not outside you. It is in the parts of yourself you have not yet learned to inhabit fully.',
    ],
  },
  {
    slug: 'you-were-not-born-this-quiet',
    title: 'You Were Not Born This Quiet',
    quotes: [
      'You were not born this quiet. You were trained to be. And somewhere in the training, you forgot that there was ever a version of you that spoke without editing herself first.',
      'The easy one. The agreeable one. The one who never seemed to need much. That version of you was trained by an environment that rewarded accommodation and punished need.',
      'The slow way back is not a dramatic transformation. It is the accumulation of small moments in which you choose the true thing over the managed thing.',
    ],
  },
  {
    slug: 'she-was-not-low-maintenance',
    title: 'She Was Not Low Maintenance, She Was Trained',
    quotes: [
      'She was not low maintenance. She was trained. Trained by early environments that confirmed: wanting less makes you more lovable.',
      'The woman who needs nothing learned very early that needing things had consequences. Her ease is not a personality. It is a scar.',
      'Wanting more is not being high maintenance. It is being human. The woman who forgot that did not forget it on her own.',
    ],
  },
  {
    slug: 'healing-the-father-wound',
    title: 'Healing the Father Wound',
    quotes: [
      'The wound left by an absent, withholding, or harmful father does not stay in childhood. It runs in every relationship, in every room you enter, in everything you believe about whether you deserve to be loved.',
      'Healing the father wound is not about him. It is about reclaiming the daughter who organized her entire life around someone who could not give her what she needed.',
      'You have been trying to earn something from someone who was never able to give it. That is not your failure. That is the wound.',
    ],
  },
  {
    slug: 'healing-the-mother-wound',
    title: 'Healing the Mother Wound',
    quotes: [
      'The mother wound is the first wound. It lives in the nervous system before language. It is the template on which all other attachments are built.',
      'You are not angry at your mother because she failed you. You are angry because you needed her so completely, and the need was met imperfectly, and you are still carrying the gap.',
      'Healing the mother wound does not mean forgiving everything or nothing. It means reclaiming what the wound took — your sense of your own worth, your right to take up space, your capacity to trust.',
    ],
  },
  {
    slug: 'the-shadow-work',
    title: 'The Shadow Work',
    quotes: [
      'Integration is not about destroying your darkness. It is about meeting it honestly enough that it no longer needs to run you from behind.',
      'The shadow is not what is wrong with you. It is everything you learned to hide — from others, and finally from yourself.',
      'What you have never allowed yourself to feel has not gone away. It is living rent-free in your relationships, your body, and your capacity to receive love.',
    ],
  },
  {
    slug: 'when-youre-ready',
    title: 'This Is How You Choose Yourself',
    quotes: [
      'Choosing yourself does not look like a dramatic declaration. It looks like the pause before the reflexive yes. It looks like saying the true thing in the conversation where you would normally say the managed thing.',
      'The quiet version of choosing yourself is the only real one. The dramatic version is a performance. The quiet one is the accumulation.',
      'You have been managing yourself for so long that you have forgotten what it feels like to just be yourself. That is what this work is for.',
    ],
  },
  {
    slug: 'the-fawn-response',
    title: 'The Fawn Response',
    quotes: [
      'The fawn response is the fourth survival strategy — alongside fight, flight, and freeze. It shows up as warmth, agreeableness, and reliability. Inside the body of the person running it, it feels like a five-alarm activation being managed by social skill.',
      'You have never been a pushover. You have been a person whose nervous system learned that keeping other people comfortable was the safest available option.',
      'The fawn response is not a character flaw. It is a survival strategy that was once genuinely the safest option — and has been running on autopilot ever since.',
    ],
  },
  {
    slug: 'you-are-not-fine',
    title: 'You Are Not Fine',
    quotes: [
      'High-functioning depression wears the face of a life. The promotion, the friendships, the dinner cooked. The functioning is the form the suffering has taken.',
      'You are not fine. You are very good at managing. Those are not the same thing.',
      'The depression that goes undetected is often the most sophisticated. It has learned to look exactly like a person who is doing well.',
    ],
  },
  {
    slug: 'the-observer',
    title: 'The Observer',
    quotes: [
      'What quantum physics discovered in 1927, what the neuroscience of the predictive brain has established, and what every serious contemplative tradition arrived at through direct investigation: you are not receiving reality. You are constituting it.',
      'The observer is not separate from the observed. That is not a philosophical position. It is an empirical finding — and it changes everything about how you understand your suffering.',
      'The reality you inhabit is not delivered to you. It is constituted by you, in every moment, through the quality of your attention.',
    ],
  },
  {
    slug: 'what-gratitude-actually-does',
    title: 'What Gratitude Actually Does',
    quotes: [
      'The gap — the continuous calculation between what is and what should be — is the source of most human suffering. Gratitude does not close the gap. It dissolves the frame that made the gap seem like the truth.',
      'Gratitude is not positivity. It is a perceptual shift that changes what consciousness is organized around. That shift is biological, psychological, and in every serious wisdom tradition, transformational.',
      'What if getting what you want keeps failing to make you feel you have enough? That question is at the center of this book — and the answer is not what the self-help industry told you.',
    ],
  },
  {
    slug: 'unfriended',
    title: 'Unfriended',
    quotes: [
      'The grief of a lost friendship is real. It has no ritual, no condolences, no word for what you are carrying. That is not because it is small. It is because we have not yet built the container for it.',
      'When a close friendship ends — through a slow fade, a sudden ghost, or two lives quietly growing apart — you are allowed to grieve it fully. It was a loss. It deserves to be named as one.',
      'The loss of a friendship rewires the brain the same way romantic loss does. That is not a metaphor. It is neuroscience.',
    ],
  },
  {
    slug: 'emotionally-unavailable',
    title: 'Emotionally Unavailable',
    quotes: [
      'Emotional unavailability is rarely a personality flaw. It is a protective response — a wall built by a nervous system that learned early that vulnerability leads to rejection.',
      'Whether you pull away when closeness deepens, or consistently attract partners who keep you at arm\'s length, the pattern is running in you — and it was built before you had a word for it.',
      'The relationship that keeps not quite working is not a problem of compatibility. It is a problem of two nervous systems, both organized around the same early conclusion: closeness is dangerous.',
    ],
  },
  {
    slug: 'healing-the-hyper-independence-wound',
    title: 'Healing the Hyper-Independence Wound',
    quotes: [
      'The not-asking became a reflex. The reflex became a personality. The personality became a life.',
      'You handle everything. That is not a gift. It is the cost of a nervous system that learned, very early, that needing people was not safe.',
      'The exhaustion you cannot explain is the cost of doing everything alone. That cost has a name. This book names it.',
    ],
  },
  {
    slug: 'the-almost-relationship',
    title: 'The Almost Relationship',
    quotes: [
      'The situationship is not bad timing. It is the attachment wound in its most modern form.',
      'The grief of the almost is real. It has no social container. That does not make it smaller.',
      'You are not confused about this relationship. Your nervous system knows exactly what it is doing.',
    ],
  },
  {
    slug: 'the-woman-who-had-to-become-strong-too-early',
    title: 'The Woman Who Had to Become Strong Too Early',
    quotes: [
      'She learned to read the room before she learned to read. No one told her what that cost.',
      'The eldest daughter. The strong friend. The woman everyone leans on and no one checks on. This is for her.',
      'You were the one who held it together. That was never your job. It was your survival strategy.',
    ],
  },
  {
    slug: 'the-mirror-of-behavior',
    title: 'The Mirror of Behavior',
    quotes: [
      'Your behavior toward other people is a mirror. It reflects, with remarkable precision, the relationship you have with yourself.',
      'The way you treat the people you love — the withdrawal, the overgiving, the criticism, the disappearing — these are not character flaws. They are data.',
      'What you will not allow yourself to receive, you will not fully give. The mirror works in both directions.',
    ],
  },
  {
    slug: 'built-for-one',
    title: 'Built For One',
    quotes: [
      'You have tried optimization. You have added AI tools. You have set boundaries. And yet you are still exhausted. Here is what nobody tells you: your tools are not the problem. Your business model is.',
      'A solo business that is burning you out is not a productivity problem. It is a structural problem. And structural problems require structural solutions.',
      'The business that serves you is not a compromise. It is the only sustainable version. Building it is not self-indulgent. It is strategic.',
    ],
  },
  {
    slug: 'the-cycle-synced-calendar',
    title: 'The Cycle-Synced Calendar',
    quotes: [
      'Your menstrual cycle is not a productivity problem to manage. It is the most powerful business strategy you are not using.',
      'You have been told to show up the same way every day. You have never been able to, and you have been blaming yourself for it. This is what actually works instead.',
      'The 28-day cycle is not a liability. It is an architecture. Build your business on it.',
    ],
  },
  {
    slug: 'this-is-how-you-choose-yourself',
    title: 'This Is How You Choose Yourself',
    quotes: [
      'Choosing yourself does not look like a dramatic declaration. It looks like the pause before the reflexive yes.',
      'The managed version of yourself is not a failure of authenticity. It is what happens when authenticity has never felt safe. This is the work of making it safe.',
      'You have been choosing everyone else for so long that choosing yourself feels selfish. That feeling is not guidance. That feeling is the wound.',
      'The quiet version of choosing yourself — in the small moment, in the ordinary conversation — is the only version that actually accumulates into a life.',
      'You do not need a dramatic transformation. You need the accumulation of small moments in which you choose the true thing over the managed thing.',
      'Outgrowing who you had to be is not a betrayal of the people who knew that version of you. It is the most honest thing you can do.',
      'The return to yourself is not a destination. It is a practice. And it begins, almost always, with one honest moment you do not manage away.',
    ],
  },
]

// ─── Render Functions ─────────────────────────────────────────────

function renderQuote(text, bookTitle, qNum, palette) {
  const p = PALETTES[palette]
  const isLong = text.length > 180
  const isMedium = text.length > 120
  const fontSize = isLong ? '26px' : isMedium ? '30px' : '34px'

  // Alternate between 3 layout styles based on Q number
  const style = qNum % 3

  if (style === 0) {
    // Centered quote with decorative frame
    return `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
* { margin:0; padding:0; box-sizing:border-box; }
body {
  width:${W}px; height:${H}px; overflow:hidden;
  background:${p.bg};
  font-family:${p.serif};
  display:flex; align-items:center; justify-content:center;
  position:relative;
}
.frame { position:absolute; inset:28px; border:1.5px solid ${p.accentLight}; }
.inner-frame { position:absolute; inset:36px; border:0.5px solid ${p.accentLight}; opacity:0.6; }
.content {
  display:flex; flex-direction:column; align-items:center; justify-content:center;
  padding:90px; text-align:center; position:relative; z-index:1;
  max-width:900px;
}
.mark {
  font-size:90px; color:${p.accent}; line-height:0.7;
  margin-bottom:20px; opacity:0.4; font-style:italic;
}
.quote {
  font-size:${fontSize}; color:${p.fg}; line-height:1.6;
  font-style:italic; margin-bottom:40px;
}
.attr {
  display:flex; align-items:center; gap:14px;
}
.attr-line { width:28px; height:1px; background:${p.accent}; }
.attr-name {
  font-family:${p.sans}; font-size:12px; font-weight:600;
  letter-spacing:2px; text-transform:uppercase; color:${p.accent};
}
</style></head><body>
<div class="frame"></div>
<div class="inner-frame"></div>
<div class="content">
  <div class="mark">"</div>
  <div class="quote">${text}</div>
  <div class="attr">
    <div class="attr-line"></div>
    <div class="attr-name">${bookTitle.split(':')[0].trim()}</div>
    <div class="attr-line"></div>
  </div>
</div>
</body></html>`
  }

  if (style === 1) {
    // Dark full-bleed with accent glow
    return `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
* { margin:0; padding:0; box-sizing:border-box; }
body {
  width:${W}px; height:${H}px; overflow:hidden;
  background:${p.fg};
  font-family:${p.serif};
  display:flex; align-items:center; justify-content:center;
  position:relative;
}
.glow {
  position:absolute;
  width:600px; height:600px;
  border-radius:50%;
  background:radial-gradient(circle, ${p.accentLight}18 0%, transparent 70%);
  left:50%; top:50%;
  transform:translate(-50%,-50%);
}
.content {
  display:flex; flex-direction:column; align-items:flex-start; justify-content:center;
  padding:80px; position:relative; z-index:1;
}
.open {
  font-size:100px; color:${p.accentLight};
  line-height:0.6; margin-bottom:28px; opacity:0.5;
}
.quote {
  font-size:${isLong ? '24px' : isMedium ? '28px' : '33px'};
  color:${p.bg}; line-height:1.6; font-style:italic; margin-bottom:44px;
}
.line { width:40px; height:2px; background:${p.accentLight}; margin-bottom:18px; }
.book { font-family:${p.sans}; font-size:14px; font-weight:600; letter-spacing:2px; text-transform:uppercase; color:${p.accentLight}; opacity:0.75; }
.author { font-family:${p.sans}; font-size:12px; color:${p.bg}; opacity:0.4; margin-top:6px; }
</style></head><body>
<div class="glow"></div>
<div class="content">
  <div class="open">"</div>
  <div class="quote">${text}</div>
  <div class="line"></div>
  <div class="book">${bookTitle.split(':')[0].trim()}</div>
  <div class="author">Nikita Datar</div>
</div>
</body></html>`
  }

  // style === 2: Editorial white with side accent bar
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
* { margin:0; padding:0; box-sizing:border-box; }
body {
  width:${W}px; height:${H}px; overflow:hidden;
  background:${p.bg};
  font-family:${p.serif};
  display:flex; position:relative;
}
.side-bar {
  width:6px;
  background:${p.accent};
  flex-shrink:0;
}
.content {
  flex:1;
  display:flex; flex-direction:column; justify-content:center;
  padding:72px 72px 72px 60px;
  position:relative;
}
.top-label {
  font-family:${p.sans}; font-size:11px; font-weight:700;
  letter-spacing:4px; text-transform:uppercase;
  color:${p.accent}; margin-bottom:44px;
}
.quote {
  font-size:${fontSize}; color:${p.fg}; line-height:1.6;
  font-style:italic; margin-bottom:50px; max-width:860px;
}
.attribution {
  display:flex; flex-direction:column; gap:5px;
}
.book-name {
  font-family:${p.sans}; font-size:16px; font-weight:700;
  color:${p.fg};
}
.byline {
  font-family:${p.sans}; font-size:13px; color:${p.fgSoft};
  letter-spacing:1.5px; text-transform:uppercase;
}
.corner {
  position:absolute; bottom:40px; right:40px;
  font-family:${p.sans}; font-size:11px; font-weight:600;
  letter-spacing:2.5px; text-transform:uppercase;
  color:${p.accentLight};
}
</style></head><body>
<div class="side-bar"></div>
<div class="content">
  <div class="top-label">From the Book</div>
  <div class="quote">"${text}"</div>
  <div class="attribution">
    <div class="book-name">${bookTitle.split(':')[0].trim()}</div>
    <div class="byline">Nikita Datar</div>
  </div>
  <div class="corner">Save This</div>
</div>
</body></html>`
}

// ─── Main ─────────────────────────────────────────────────────────

async function main() {
  const outDir = path.join(__dirname, 'images', 'instagram-quotes')
  fs.mkdirSync(outDir, { recursive: true })

  const browser = await chromium.launch({
    executablePath: '/opt/pw-browsers/chromium',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  })

  const colors = ['CREAM', 'ROSE', 'SAGE', 'SLATE', 'WINE']
  let total = 0
  let errors = 0

  for (const book of BOOKS) {
    for (let qi = 0; qi < book.quotes.length; qi++) {
      const qNum = qi + 1
      for (const color of colors) {
        const filename = `insta_quote_${book.slug}_Q${qNum}_${color}.jpg`
        const outPath = path.join(outDir, filename)

        if (fs.existsSync(outPath)) {
          total++
          continue
        }

        try {
          const html = renderQuote(book.quotes[qi], book.title, qi, color)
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
