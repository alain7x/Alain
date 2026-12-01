import type { DarePrompt } from './types';

export type RpsEdition = 'cute_romantic' | 'dark_night' | 'both';
export type RpsChoice = 'stone' | 'paper' | 'scissor';

export const RPS_CUTE_ROMANTIC_DARES: DarePrompt[] = [
  // ============================================================
  // PART 1: CUTE, NAUGHTY & ROMANTIC — 30 TRUTHS
  // ============================================================
  {
    id: 'rps-cute-truth-1',
    vibe: 'flirty',
    kind: 'truth',
    text: 'Have you ever wanted to kiss me suddenly?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-2',
    vibe: 'flirty',
    kind: 'truth',
    text: "What's the cutest thing you find attractive about me?",
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-3',
    vibe: 'flirty',
    kind: 'truth',
    text: 'Do you secretly imagine cuddling me at night?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-4',
    vibe: 'flirty',
    kind: 'truth',
    text: "What's your favourite place to receive a kiss?",
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-5',
    vibe: 'flirty',
    kind: 'truth',
    text: 'Have you ever blushed because of my texts?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-6',
    vibe: 'flirty',
    kind: 'truth',
    text: 'Would you choose 100 kisses or one long hug?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-7',
    vibe: 'flirty',
    kind: 'truth',
    text: "What's your biggest weakness when I flirt with you?",
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-8',
    vibe: 'flirty',
    kind: 'truth',
    text: 'Do you like surprise kisses?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-9',
    vibe: 'flirty',
    kind: 'truth',
    text: "What's your favourite romantic fantasy about us?",
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-10',
    vibe: 'flirty',
    kind: 'truth',
    text: 'Have you ever imagined us spending a whole night together?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-11',
    vibe: 'flirty',
    kind: 'truth',
    text: 'Do you prefer forehead kisses or lip kisses?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-12',
    vibe: 'flirty',
    kind: 'truth',
    text: "What's one naughty thought you've had about me?",
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-13',
    vibe: 'flirty',
    kind: 'truth',
    text: 'Do you like being teased?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-14',
    vibe: 'flirty',
    kind: 'truth',
    text: "What's the most attractive thing about my personality?",
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-15',
    vibe: 'flirty',
    kind: 'truth',
    text: 'Would you kiss me in the rain?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-16',
    vibe: 'flirty',
    kind: 'truth',
    text: "What's your favourite cuddle position?",
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-17',
    vibe: 'flirty',
    kind: 'truth',
    text: 'Have you ever wanted to steal a kiss from me?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-18',
    vibe: 'flirty',
    kind: 'truth',
    text: "What's your biggest turn-on in a romantic relationship?",
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-19',
    vibe: 'flirty',
    kind: 'truth',
    text: 'Do you prefer being dominant or being pampered?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-20',
    vibe: 'flirty',
    kind: 'truth',
    text: 'What would make you blush instantly?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-21',
    vibe: 'flirty',
    kind: 'truth',
    text: "What's one secret nickname you'd give me?",
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-22',
    vibe: 'flirty',
    kind: 'truth',
    text: 'Would you rather shower me with kisses or compliments?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-23',
    vibe: 'flirty',
    kind: 'truth',
    text: 'Have you ever imagined waking up in my arms?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-24',
    vibe: 'flirty',
    kind: 'truth',
    text: "What's your favourite thing about my lips?",
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-25',
    vibe: 'flirty',
    kind: 'truth',
    text: 'Do you enjoy late-night romantic conversations?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-26',
    vibe: 'flirty',
    kind: 'truth',
    text: "What's one thing you want me to whisper in your ear?",
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-27',
    vibe: 'flirty',
    kind: 'truth',
    text: 'Would you prefer a passionate kiss or a tight cuddle?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-28',
    vibe: 'flirty',
    kind: 'truth',
    text: "What's your most mischievous couple fantasy?",
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-29',
    vibe: 'flirty',
    kind: 'truth',
    text: 'When do you find me most irresistible?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-truth-30',
    vibe: 'flirty',
    kind: 'truth',
    text: 'If I were beside you right now, how would you spoil me?',
    longDistanceFriendly: true,
  },

  // ============================================================
  // PART 1: CUTE, NAUGHTY & ROMANTIC — 30 DARES
  // ============================================================
  {
    id: 'rps-cute-dare-1',
    vibe: 'flirty',
    kind: 'dare',
    text: 'Send me your cutest pout selfie.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-2',
    vibe: 'flirty',
    kind: 'dare',
    text: 'Give me a virtual kiss.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-3',
    vibe: 'flirty',
    kind: 'dare',
    text: 'Whisper "I want a cuddle" in a voice note.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-4',
    vibe: 'flirty',
    kind: 'dare',
    text: 'Flirt with me for 60 seconds.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-5',
    vibe: 'flirty',
    kind: 'dare',
    text: 'Send me your best romantic pickup line.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-6',
    vibe: 'flirty',
    kind: 'dare',
    text: "Tell me how you'd kiss me.",
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-7',
    vibe: 'flirty',
    kind: 'dare',
    text: 'Give me three naughty-but-sweet compliments.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-8',
    vibe: 'flirty',
    kind: 'dare',
    text: 'Send a flying kiss video.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-9',
    vibe: 'flirty',
    kind: 'dare',
    text: 'Call me by a new romantic nickname.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-10',
    vibe: 'flirty',
    kind: 'dare',
    text: 'Describe our dream midnight date.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-11',
    vibe: 'flirty',
    kind: 'dare',
    text: 'Make me blush in one sentence.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-12',
    vibe: 'flirty',
    kind: 'dare',
    text: 'Send me a voice note saying "I wish you were here."',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-13',
    vibe: 'flirty',
    kind: 'dare',
    text: 'Recreate our first date.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-14',
    vibe: 'flirty',
    kind: 'dare',
    text: "Tell me where you'd give me a surprise kiss.",
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-15',
    vibe: 'flirty',
    kind: 'dare',
    text: 'Send me a romantic song.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-16',
    vibe: 'flirty',
    kind: 'dare',
    text: 'Give me a 30-second virtual hug.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-17',
    vibe: 'flirty',
    kind: 'dare',
    text: "Pretend you're trying to seduce me with your flirting.",
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-18',
    vibe: 'flirty',
    kind: 'dare',
    text: 'Describe your dream cuddle night.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-19',
    vibe: 'flirty',
    kind: 'dare',
    text: 'Say my name in your softest voice.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-20',
    vibe: 'flirty',
    kind: 'dare',
    text: 'Write a naughty romantic text in 20 seconds.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-21',
    vibe: 'flirty',
    kind: 'dare',
    text: 'Give me five kisses through the phone.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-22',
    vibe: 'flirty',
    kind: 'dare',
    text: 'Tell me your favourite thing about my smile.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-23',
    vibe: 'flirty',
    kind: 'dare',
    text: 'Hold eye contact for 30 seconds.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-24',
    vibe: 'flirty',
    kind: 'dare',
    text: 'Send me a secret love confession.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-25',
    vibe: 'flirty',
    kind: 'dare',
    text: 'Plan our perfect private date.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-26',
    vibe: 'flirty',
    kind: 'dare',
    text: "Tell me one fantasy you'd like to explore together.",
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-27',
    vibe: 'flirty',
    kind: 'dare',
    text: 'Send me your most charming smile.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-28',
    vibe: 'flirty',
    kind: 'dare',
    text: 'Give me a romantic movie-style proposal.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-29',
    vibe: 'flirty',
    kind: 'dare',
    text: "Whisper one thing you'd love to do together.",
    longDistanceFriendly: true,
  },
  {
    id: 'rps-cute-dare-30',
    vibe: 'flirty',
    kind: 'dare',
    text: 'End with your sweetest and most passionate confession.',
    longDistanceFriendly: true,
  },
];

// ============================================================
// PART 2: DARK NIGHT — INTENSE, CONSENSUAL LATE-NIGHT COUPLE EDITION
// ============================================================
export const RPS_DARK_NIGHT_DARES: DarePrompt[] = [
  {
    id: 'rps-dark-truth-1',
    vibe: 'spicy',
    kind: 'truth',
    text: 'Do you enjoy slow, tender romance or bold, breathless passion more?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-dark-truth-2',
    vibe: 'spicy',
    kind: 'truth',
    text: 'What is your biggest midnight weakness whenever I get close to you?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-dark-truth-3',
    vibe: 'spicy',
    kind: 'truth',
    text: 'What part of my body or touch gives you instant goosebumps?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-dark-truth-4',
    vibe: 'spicy',
    kind: 'truth',
    text: 'Do you prefer taking the lead in the dark or letting me set the pace?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-dark-truth-5',
    vibe: 'spicy',
    kind: 'truth',
    text: 'What is a late-night fantasy about the two of us you have been shy to mention?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-dark-truth-6',
    vibe: 'spicy',
    kind: 'truth',
    text: 'What kind of kiss makes you completely lose track of time?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-dark-truth-7',
    vibe: 'spicy',
    kind: 'truth',
    text: 'When was the last time you daydreamed about us alone with the lights dimmed?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-dark-truth-8',
    vibe: 'spicy',
    kind: 'truth',
    text: 'What words whispered in your ear turn up your heartbeat fastest?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-dark-truth-9',
    vibe: 'spicy',
    kind: 'truth',
    text: 'What is your guilty pleasure when it comes to romantic teasing?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-dark-truth-10',
    vibe: 'spicy',
    kind: 'truth',
    text: 'If we had one uninterrupted night with zero alarms tomorrow, how would you start it?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-dark-truth-11',
    vibe: 'spicy',
    kind: 'truth',
    text: 'What is one secret desire you have never told me out loud before?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-dark-truth-12',
    vibe: 'spicy',
    kind: 'truth',
    text: 'What outfit or look on me makes it hardest for you to behave?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-dark-truth-13',
    vibe: 'spicy',
    kind: 'truth',
    text: 'Where is your favourite spot to be kissed slowly when nobody is watching?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-dark-truth-14',
    vibe: 'spicy',
    kind: 'truth',
    text: 'Do you secretly enjoy making me a little jealous or possessive?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-dark-truth-15',
    vibe: 'spicy',
    kind: 'truth',
    text: 'What is the boldest thing you want to try together on our next getaway?',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-dark-dare-1',
    vibe: 'spicy',
    kind: 'dare',
    text: 'Give me your deepest, most intense 20-second dark-romance eye contact.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-dark-dare-2',
    vibe: 'spicy',
    kind: 'dare',
    text: 'Whisper "You are all mine tonight" in your lowest, slowest voice.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-dark-dare-3',
    vibe: 'spicy',
    kind: 'dare',
    text: 'Give your partner a slow 30-second shoulder and neck massage.',
    longDistanceFriendly: true,
    longDistanceText: 'Send a 15-second low-voice note describing how you would pull your partner close tonight.',
  },
  {
    id: 'rps-dark-dare-4',
    vibe: 'spicy',
    kind: 'dare',
    text: 'Kiss your partner slowly on the cheek, jawline, and forehead—no rushing.',
    longDistanceFriendly: true,
    longDistanceText: 'Send a slow-motion kiss on camera and tell your partner where you wish it landed.',
  },
  {
    id: 'rps-dark-dare-5',
    vibe: 'spicy',
    kind: 'dare',
    text: 'Describe in vivid detail your ideal candlelit midnight moment with me.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-dark-dare-6',
    vibe: 'spicy',
    kind: 'dare',
    text: 'Sit close enough that our shoulders touch and confess one secret craving.',
    longDistanceFriendly: true,
    longDistanceText: 'Lean close to the mic or camera and confess one secret romantic craving.',
  },
  {
    id: 'rps-dark-dare-7',
    vibe: 'spicy',
    kind: 'dare',
    text: 'Trace a slow heart on your partner’s palm while keeping unbroken eye contact.',
    longDistanceFriendly: true,
    longDistanceText: 'Trace a heart in the air on camera while telling your partner why they drive you crazy.',
  },
  {
    id: 'rps-dark-dare-8',
    vibe: 'spicy',
    kind: 'dare',
    text: 'Write a 3-line midnight confession message and send it right now.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-dark-dare-9',
    vibe: 'spicy',
    kind: 'dare',
    text: 'Give your partner a playful blindfolded kiss-guess on the hand, cheek, or forehead (consensual).',
    longDistanceFriendly: true,
    longDistanceText: 'Close your eyes for 15 seconds while your partner whispers three bold compliments.',
  },
  {
    id: 'rps-dark-dare-10',
    vibe: 'spicy',
    kind: 'dare',
    text: 'Act possessive and charming for 30 seconds like a dark-romance lead.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-dark-dare-11',
    vibe: 'spicy',
    kind: 'dare',
    text: 'Give me your naughtiest, most confident smile for 10 full seconds.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-dark-dare-12',
    vibe: 'spicy',
    kind: 'dare',
    text: 'Slow dance together for 20 seconds as close as you want.',
    longDistanceFriendly: true,
    longDistanceText: 'Play or hum a slow midnight song and tell your partner how you would hold them.',
  },
  {
    id: 'rps-dark-dare-13',
    vibe: 'spicy',
    kind: 'dare',
    text: 'Tell me three things you want to do the second we are alone after this game.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-dark-dare-14',
    vibe: 'spicy',
    kind: 'dare',
    text: 'Send me your boldest, most seductive selfie or pose right now.',
    longDistanceFriendly: true,
  },
  {
    id: 'rps-dark-dare-15',
    vibe: 'spicy',
    kind: 'dare',
    text: 'Ask your partner one daring romantic question they must answer with total honesty.',
    longDistanceFriendly: true,
  },
];

export function resolveRpsWinner(
  c1: RpsChoice,
  c2: RpsChoice
): 'player1' | 'player2' | 'draw' {
  if (c1 === c2) return 'draw';
  if (
    (c1 === 'stone' && c2 === 'scissor') ||
    (c1 === 'paper' && c2 === 'stone') ||
    (c1 === 'scissor' && c2 === 'paper')
  ) {
    return 'player1';
  }
  return 'player2';
}

export function pickRpsDareOptions(
  edition: RpsEdition,
  longDistanceMode: boolean,
  customDares: DarePrompt[],
  count = 3,
  excludeIds: string[] = []
): DarePrompt[] {
  const basePool =
    edition === 'cute_romantic'
      ? RPS_CUTE_ROMANTIC_DARES
      : edition === 'dark_night'
        ? RPS_DARK_NIGHT_DARES
        : [...RPS_CUTE_ROMANTIC_DARES, ...RPS_DARK_NIGHT_DARES];

  const combined = [...customDares, ...basePool];
  const filtered = combined.filter(
    (d) => !longDistanceMode || d.longDistanceFriendly
  );

  const fresh = filtered.filter((d) => !excludeIds.includes(d.id));
  const source = fresh.length >= count ? fresh : filtered;

  const truths = source
    .filter((d) => d.kind === 'truth')
    .sort(() => Math.random() - 0.5);
  const dares = source
    .filter((d) => d.kind !== 'truth')
    .sort(() => Math.random() - 0.5);

  const picked: DarePrompt[] = [];
  if (count >= 2 && truths.length > 0 && dares.length > 0) {
    picked.push(truths[0], dares[0]);
    const rest = [...truths.slice(1), ...dares.slice(1)].sort(
      () => Math.random() - 0.5
    );
    picked.push(...rest.slice(0, count - 2));
  } else {
    picked.push(...[...source].sort(() => Math.random() - 0.5).slice(0, count));
  }

  return picked
    .sort(() => Math.random() - 0.5)
    .map((d) => ({
      ...d,
      text:
        longDistanceMode && d.longDistanceText ? d.longDistanceText : d.text,
    }));
}
