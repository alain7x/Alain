import type { KnowPartnerQuestion, SmashPassCard } from './types';

export const SMASH_OR_PASS_CARDS: SmashPassCard[] = [
  {
    id: 'sp-1',
    category: 'Late Night',
    title: 'Midnight Rooftop Slow Dance in the Rain',
    description: 'No umbrellas, just warm coats, one playlist, and holding each other close.',
    vibe: 'cute',
  },
  {
    id: 'sp-2',
    category: 'Cozy Vibe',
    title: 'Matching Silk Pajamas & Breakfast in Bed',
    description: 'Lazy Sunday morning, strawberries, warm coffee, and zero alarms.',
    vibe: 'cute',
  },
  {
    id: 'sp-3',
    category: 'Flirty',
    title: 'Blindfolded 5-Minute Kiss & Guess',
    description: 'One partner wears a silk blindfold while the other chooses soft kisses.',
    vibe: 'spicy',
  },
  {
    id: 'sp-4',
    category: 'Adventure',
    title: '2 AM Spontaneous Highway Drive',
    description: 'Windows cracked, lo-fi beats, and stopping anywhere for hot fries.',
    vibe: 'cute',
  },
  {
    id: 'sp-5',
    category: 'Teasing',
    title: 'Wearing Only Your Partner’s Oversized Hoodie',
    description: 'No explanations needed—just cozy, cute, and irresistible.',
    vibe: 'flirty',
  },
  {
    id: 'sp-6',
    category: 'Romance',
    title: 'Candlelit Bubble Bath & Rose Petals',
    description: 'Warm lighting, soft music, and washing each other’s stress away.',
    vibe: 'spicy',
  },
  {
    id: 'sp-7',
    category: 'Spontaneous',
    title: 'Pulling You in for a Surprise Kitchen Kiss',
    description: 'Mid-cooking, mid-sentence—stealing a slow 10-second kiss.',
    vibe: 'flirty',
  },
  {
    id: 'sp-8',
    category: 'Date Night',
    title: 'Blanket Fort & All-Night Horror Marathon',
    description: 'Fairy lights inside, popcorn bowls, and clinging close at jumpscares.',
    vibe: 'cute',
  },
  {
    id: 'sp-9',
    category: 'Dark Romance',
    title: 'Whispering Dirty-Sweet Secrets in a Crowded Room',
    description: 'Acting innocent around everyone while planning the ride home.',
    vibe: 'spicy',
  },
  {
    id: 'sp-10',
    category: 'Playful',
    title: '20-Minute Back & Neck Oil Massage',
    description: 'Warm oil, slow hands, and zero rushing.',
    vibe: 'flirty',
  },
  {
    id: 'sp-11',
    category: 'Dreamy',
    title: 'Stargazing on the Hood of a Car',
    description: 'One shared blanket, cool night air, and deep midnight talks.',
    vibe: 'cute',
  },
  {
    id: 'sp-12',
    category: 'Flirty',
    title: 'Dress-Up Date at a Rooftop Lounge',
    description: 'Sharp suit or black dress, stolen glances across the candlelit table.',
    vibe: 'flirty',
  },
  {
    id: 'sp-13',
    category: 'Cozy',
    title: 'Showering Together with Zero Phones',
    description: 'Warm steam, long hugs under the water, and soft forehead kisses.',
    vibe: 'spicy',
  },
  {
    id: 'sp-14',
    category: 'Sweet',
    title: 'Handwritten Love Letter Under the Pillow',
    description: 'Reading each other’s hidden feelings before falling asleep.',
    vibe: 'cute',
  },
  {
    id: 'sp-15',
    category: 'Naughty',
    title: 'Truth or Dare Strip-Points Edition (Just Us Two)',
    description: 'Every skipped dare costs a cozy layer—strictly private and playful.',
    vibe: 'spicy',
  },
  {
    id: 'sp-16',
    category: 'Couple Goals',
    title: 'Cooking Dinner Together at Midnight',
    description: 'Flour on cheeks, tasting spoons, and dancing by the stove.',
    vibe: 'cute',
  },
  {
    id: 'sp-17',
    category: 'Flirty',
    title: 'No-Hands Ice Cube or Chocolate Transfer Kiss',
    description: 'Pass a piece of chocolate using only your lips—no dropping allowed.',
    vibe: 'spicy',
  },
  {
    id: 'sp-18',
    category: 'Travel',
    title: 'Weekend Cabin in the Mountains',
    description: 'Fireplace crackling, snow outside, and staying cozy indoors all weekend.',
    vibe: 'cute',
  },
  {
    id: 'sp-19',
    category: 'Teasing',
    title: 'One-Minute Unbroken Eye Contact Challenge',
    description: 'Sit knee-to-knee in silence—who blushes or leans in first loses.',
    vibe: 'flirty',
  },
  {
    id: 'sp-20',
    category: 'Passionate',
    title: 'Neck Kisses While Half-Asleep',
    description: 'Soft morning whispers and sleepy pulls back under the duvet.',
    vibe: 'spicy',
  },
  {
    id: 'sp-21',
    category: 'Fun',
    title: 'Karaoke Duet in the Living Room',
    description: 'Singing horribly off-key into hairbrushes and laughing until sore.',
    vibe: 'cute',
  },
  {
    id: 'sp-22',
    category: 'Flirty',
    title: 'Sending Secret Flirty Selfies During the Workday',
    description: 'Just enough teasing to make the countdown to evening unbearable.',
    vibe: 'flirty',
  },
  {
    id: 'sp-23',
    category: 'Romantic',
    title: 'Private Polaroid Photoshoot Together',
    description: 'Cute candid hugs, forehead kisses, and keepsakes for your wallet.',
    vibe: 'cute',
  },
  {
    id: 'sp-24',
    category: 'Spicy',
    title: 'Letting Your Partner Control Tonight’s Whole Playlist & Pace',
    description: 'Full trust, slow teasing, and letting your partner take the lead.',
    vibe: 'spicy',
  },
];

export const KNOW_YOUR_PARTNER_QUESTIONS: KnowPartnerQuestion[] = [
  {
    id: 'kyp-1',
    category: 'Love Language',
    question: 'When I have a stressful day, what comforts me fastest?',
    options: [
      'A long silent hug & cuddling',
      'Sweet reassurance & compliments',
      'Favorite comfort food surprise',
      'Distracting me with jokes & games',
    ],
  },
  {
    id: 'kyp-2',
    category: 'Romance',
    question: 'Where do I secretly love receiving kisses most?',
    options: ['Forehead', 'Cheek', 'Lips', 'Neck'],
  },
  {
    id: 'kyp-3',
    category: 'Cravings',
    question: 'If we get hungry at 2 AM, what am I ordering first?',
    options: [
      'Cheesy pizza or burgers',
      'Spicy noodles / ramen',
      'Ice cream & chocolate dessert',
      'Crispy fries & milkshakes',
    ],
  },
  {
    id: 'kyp-4',
    category: 'Memories',
    question: 'What made me fall hardest for you in the beginning?',
    options: [
      'Your smile & eyes',
      'Your voice & laugh',
      'How safe & understood I felt',
      'Your playful teasing & charm',
    ],
  },
  {
    id: 'kyp-5',
    category: 'Date Night',
    question: 'Which ideal date night would I pick right now?',
    options: [
      'Candlelit dinner & slow music',
      'Cozy blanket fort movie night',
      'Midnight drive with iced drinks',
      'Beach sunset walk hand-in-hand',
    ],
  },
  {
    id: 'kyp-6',
    category: 'Flirty',
    question: 'What makes me blush the fastest?',
    options: [
      'Sudden intense eye contact',
      'Whispering in my ear',
      'Surprise forehead or cheek kisses',
      'Possessive sweet compliments',
    ],
  },
  {
    id: 'kyp-7',
    category: 'Habits',
    question: 'When I miss you while we are apart, what do I usually do?',
    options: [
      'Reread our old romantic chats',
      'Look at your saved photos',
      'Send a random teasing text',
      'Listen to songs that remind me of you',
    ],
  },
  {
    id: 'kyp-8',
    category: 'Mood',
    question: 'What kind of couple mood do I enjoy most late at night?',
    options: [
      'Soft cuddling & sleepy whispers',
      'Deep 3 AM life talks',
      'Playful flirting & teasing dares',
      'Giggling over silly videos',
    ],
  },
  {
    id: 'kyp-9',
    category: 'Personality',
    question: 'Which trait of mine shows when I get secretly jealous?',
    options: [
      'Going quiet for a minute',
      'Asking extra cute questions',
      'Getting playfully clingy',
      'Teasing you right back',
    ],
  },
  {
    id: 'kyp-10',
    category: 'Travel',
    question: 'Where is our dream romantic getaway?',
    options: [
      'Cozy mountain cabin with snow',
      'Tropical beach villa at sunset',
      'Rainy European café streets',
      'City skyline hotel & rooftop view',
    ],
  },
  {
    id: 'kyp-11',
    category: 'Style',
    question: 'What outfit vibe looks best on you in my eyes?',
    options: [
      'Cozy oversized hoodie & sweatpants',
      'Sharp dressed-up evening look',
      'Crisp casual shirt / sundress',
      'Fresh-out-of-shower comfy fit',
    ],
  },
  {
    id: 'kyp-12',
    category: 'Affection',
    question: 'Would I rather get 100 quick kisses or one 5-minute tight hug?',
    options: [
      '100 quick kisses everywhere',
      'One 5-minute tight hug',
      '50/50 — hug first, then kisses!',
      'Depends on my sleepy mood',
    ],
  },
  {
    id: 'kyp-13',
    category: 'Communication',
    question: 'How do I prefer staying close when we are apart?',
    options: [
      'Late-night voice calls',
      'Sweet voice notes throughout the day',
      'Non-stop texting & memes',
      'Video calls while doing chores',
    ],
  },
  {
    id: 'kyp-14',
    category: 'Fun',
    question: 'If I win tonight’s game, what reward am I claiming first?',
    options: [
      'A 10-minute relaxing massage',
      'You picking up my favorite snack',
      'A dramatic romantic confession',
      'Unlimited cuddles & kiss tax',
    ],
  },
  {
    id: 'kyp-15',
    category: 'Secrets',
    question: 'What is my favorite kind of kiss from you?',
    options: [
      'Slow & gentle romantic kiss',
      'Sudden surprise stolen kiss',
      'Sleepy morning forehead kiss',
      'Passionate movie-style kiss',
    ],
  },
  {
    id: 'kyp-16',
    category: 'Future',
    question: 'What little everyday future moment do I look forward to most?',
    options: [
      'Waking up next to you every day',
      'Cooking lazy weekend breakfasts together',
      'Grocery shopping & laughing in aisles',
      'Traveling somewhere brand new together',
    ],
  },
];

export function pickRandomSmashPassCard(excludeIds: string[] = []): SmashPassCard {
  const pool = SMASH_OR_PASS_CARDS.filter((c) => !excludeIds.includes(c.id));
  const source = pool.length > 0 ? pool : SMASH_OR_PASS_CARDS;
  return source[Math.floor(Math.random() * source.length)];
}

export function pickRandomKnowQuestion(
  excludeIds: string[] = []
): KnowPartnerQuestion {
  const pool = KNOW_YOUR_PARTNER_QUESTIONS.filter((q) => !excludeIds.includes(q.id));
  const source = pool.length > 0 ? pool : KNOW_YOUR_PARTNER_QUESTIONS;
  return source[Math.floor(Math.random() * source.length)];
}
