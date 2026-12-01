import type { ActiveColor, Card, CardValue } from './types';

export const ACTIVE_COLORS: ActiveColor[] = [
  'crimson',
  'amber',
  'emerald',
  'cobalt',
];

export const COLOR_LABELS: Record<ActiveColor, string> = {
  crimson: 'Crimson',
  amber: 'Amber Gold',
  emerald: 'Emerald',
  cobalt: 'Cobalt',
};

export function createDeck(): Card[] {
  const deck: Card[] = [];
  let seq = 1;

  const pushCard = (color: Card['color'], value: CardValue, copies = 1) => {
    for (let i = 0; i < copies; i++) {
      deck.push({
        id: `c-${seq++}-${color}-${value}`,
        color,
        value,
      });
    }
  };

  for (const color of ACTIVE_COLORS) {
    pushCard(color, '0', 1);
    const numbers: CardValue[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
    for (const num of numbers) {
      pushCard(color, num, 1);
    }
    pushCard(color, 'skip', 2);
    pushCard(color, 'reverse', 2);
    pushCard(color, 'draw2', 1);
    pushCard(color, 'dare2', 2);
  }

  pushCard('wild', 'wild', 3);
  pushCard('wild', 'wild_dare', 5);
  pushCard('wild', 'wild_draw4_dare', 4);

  return shuffleCards(deck);
}

export function shuffleCards<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function isCardPlayable(
  card: Card,
  topDiscard: Card | null,
  activeColor: ActiveColor
): boolean {
  if (!topDiscard) return true;
  if (card.color === 'wild') return true;
  if (card.color === activeColor) return true;
  if (card.value === topDiscard.value) return true;
  return false;
}

export function isDareCard(value: CardValue): boolean {
  return value === 'dare2' || value === 'wild_dare' || value === 'wild_draw4_dare';
}

export function getCardDisplayLabel(value: CardValue): string {
  switch (value) {
    case 'skip':
      return 'Skip';
    case 'reverse':
      return 'Reverse';
    case 'draw2':
      return '+2';
    case 'dare2':
      return '+2 / Dare';
    case 'wild':
      return 'Wild';
    case 'wild_dare':
      return 'Wild Dare';
    case 'wild_draw4_dare':
      return '+4 Dare';
    default:
      return value;
  }
}

export function getCardPoints(card: Card): number {
  if (card.color === 'wild') return 50;
  if (
    card.value === 'skip' ||
    card.value === 'reverse' ||
    card.value === 'draw2' ||
    card.value === 'dare2'
  ) {
    return 20;
  }
  const num = Number.parseInt(card.value, 10);
  return Number.isNaN(num) ? 10 : num;
}

export function calculateHandPoints(hand: Card[]): number {
  return hand.reduce((sum, card) => sum + getCardPoints(card), 0);
}
