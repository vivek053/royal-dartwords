export interface EmojiRiddle {
  id: string;
  emojis: string;
  answer: string;
  category: string;
  hint: string;
}

export const EMOJI_RIDDLES: EmojiRiddle[] = [
  { id: 'er-01', emojis: '🦁 👑 🌅', answer: 'lionking', category: 'Movies', hint: 'Famous Disney story about Simba.' },
  { id: 'er-02', emojis: '🕷️ 🕸️ 🏙️', answer: 'spiderman', category: 'Superheroes', hint: 'Friendly neighborhood web-slinger.' },
  { id: 'er-03', emojis: '⚡ 👓 🪄', answer: 'wizard', category: 'Fantasy', hint: 'Cast spells with a magic wand.' },
  { id: 'er-04', emojis: '🚀 🌕 👨‍🚀', answer: 'astronaut', category: 'Space', hint: 'Travels beyond Earth in a spacesuit.' },
  { id: 'er-05', emojis: '🌋 🔥 🏝️', answer: 'volcano', category: 'Nature', hint: 'Erupts with hot molten lava.' },
  { id: 'er-06', emojis: '🕵️ 🔍 🧩', answer: 'detective', category: 'Mystery', hint: 'Solves crimes by finding clues.' },
  { id: 'er-07', emojis: '🏴‍☠️ 🗺️ 💰', answer: 'treasure', category: 'Adventure', hint: 'Hidden gold chest marked with an X.' },
  { id: 'er-08', emojis: '🍦 ☀️ 🏖️', answer: 'summer', category: 'Seasons', hint: 'The hottest, sunniest time of the year.' },
  { id: 'er-09', emojis: '🐉 🔥 🏰', answer: 'dragon', category: 'Mythology', hint: 'Winged fire-breathing beast.' },
  { id: 'er-10', emojis: '🎬 🍿 🎟️', answer: 'cinema', category: 'Entertainment', hint: 'Where you watch movies on a big screen.' },
  { id: 'er-11', emojis: '🎹 🎼 🎶', answer: 'piano', category: 'Music', hint: 'Instrument with black and white keys.' },
  { id: 'er-12', emojis: '❄️ ⛄ 🧣', answer: 'winter', category: 'Seasons', hint: 'Snowy cold season of the year.' },
  { id: 'er-13', emojis: '☕ 🥐 🌅', answer: 'breakfast', category: 'Food', hint: 'The first meal of the morning.' },
  { id: 'er-14', emojis: '🤖 ⚙️ 💻', answer: 'robot', category: 'Technology', hint: 'Programmable mechanical helper.' },
  { id: 'er-15', emojis: '🏆 🥇 🎉', answer: 'champion', category: 'Victory', hint: 'The #1 winner of a tournament.' },
];

export function evaluateRiddleGuess(guessRaw: string, riddle: EmojiRiddle) {
  const guess = guessRaw.trim().toLowerCase().replace(/[^a-z]/g, '');
  const target = riddle.answer.toLowerCase();

  if (guess === target) {
    return {
      word: guess,
      closeness: 100,
      rank: 1,
      zone: 'bullseye' as const,
      dartyComment: `BULLSEYE! "${guess.toUpperCase()}" cracked the Emoji Riddle!`,
      source: 'offline' as const,
      angle: 0,
    };
  }

  // Letter overlap + prefix similarity
  let common = 0;
  const targetChars = new Set(target.split(''));
  for (const ch of new Set(guess.split(''))) {
    if (targetChars.has(ch)) common++;
  }
  const lenDiff = Math.abs(guess.length - target.length);
  const score = Math.max(
    12,
    Math.min(92, Math.round((common / Math.max(1, targetChars.size)) * 75) - lenDiff * 4 + (guess[0] === target[0] ? 15 : 0))
  );

  return {
    word: guess,
    closeness: score,
    rank: Math.max(2, Math.round((100 - score) * 15)),
    zone: (score >= 78 ? 'inner' : score >= 52 ? 'mid' : score >= 28 ? 'outer' : 'rim') as 'inner' | 'mid' | 'outer' | 'rim',
    dartyComment:
      score >= 65
        ? `Ooh, close letters! Look closely at ${riddle.emojis} (${riddle.category})!`
        : `Not quite! Look at the emojis ${riddle.emojis} — think ${riddle.category}!`,
    source: 'offline' as const,
    angle: (guess.charCodeAt(0) * 37) % 360,
  };
}
