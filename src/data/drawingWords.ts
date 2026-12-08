export interface DrawWordOption {
  word: string;
  category: string;
}

export const DRAWING_WORDS: DrawWordOption[] = [
  { word: 'apple', category: 'Food' },
  { word: 'pizza', category: 'Food' },
  { word: 'cake', category: 'Food' },
  { word: 'crown', category: 'Royal' },
  { word: 'castle', category: 'Royal' },
  { word: 'sword', category: 'Royal' },
  { word: 'rocket', category: 'Space' },
  { word: 'star', category: 'Space' },
  { word: 'moon', category: 'Space' },
  { word: 'cat', category: 'Animals' },
  { word: 'fish', category: 'Animals' },
  { word: 'butterfly', category: 'Animals' },
  { word: 'sun', category: 'Nature' },
  { word: 'tree', category: 'Nature' },
  { word: 'rainbow', category: 'Nature' },
  { word: 'house', category: 'Objects' },
  { word: 'umbrella', category: 'Objects' },
  { word: 'glasses', category: 'Objects' },
  { word: 'guitar', category: 'Music' },
  { word: 'car', category: 'Vehicles' },
  { word: 'bicycle', category: 'Vehicles' },
];

export function pickThreeDrawChoices(): DrawWordOption[] {
  const shuffled = [...DRAWING_WORDS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 3);
}
