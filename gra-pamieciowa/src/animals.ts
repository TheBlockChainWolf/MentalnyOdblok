export interface Animal {
  emoji: string;
  name: string;
}

// Kolejność ma znaczenie tylko o tyle, że przy mniejszej liczbie par
// bierzemy zwierzaki od początku listy.
export const ANIMALS: Animal[] = [
  { emoji: '🐶', name: 'Pies' },
  { emoji: '🐱', name: 'Kot' },
  { emoji: '🦊', name: 'Lis' },
  { emoji: '🐻', name: 'Niedźwiedź' },
  { emoji: '🐼', name: 'Panda' },
  { emoji: '🦁', name: 'Lew' },
  { emoji: '🐯', name: 'Tygrys' },
  { emoji: '🐸', name: 'Żaba' },
  { emoji: '🐵', name: 'Małpa' },
  { emoji: '🦉', name: 'Sowa' },
  { emoji: '🐙', name: 'Ośmiornica' },
  { emoji: '🦋', name: 'Motyl' },
  { emoji: '🐷', name: 'Świnka' },
  { emoji: '🐮', name: 'Krowa' },
  { emoji: '🐔', name: 'Kura' },
  { emoji: '🦄', name: 'Jednorożec' },
  { emoji: '🐢', name: 'Żółw' },
  { emoji: '🐳', name: 'Wieloryb' },
];

export const MAX_PAIRS = ANIMALS.length;
