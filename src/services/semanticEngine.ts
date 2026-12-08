import { GoogleGenAI } from '@google/genai';
import type { PuzzleDefinition } from '../data/puzzles';

export interface GuessResult {
  word: string;
  closeness: number; // 0 to 100 (100 = exact bullseye)
  rank: number; // 1 (bullseye) to 5000 (far)
  zone: 'bullseye' | 'inner' | 'mid' | 'outer' | 'rim';
  dartyComment: string;
  source: 'gemini' | 'offline';
  angle: number; // deterministic angle on dartboard (radians)
}

function hashWordToAngle(word: string): number {
  let h = 2166136261;
  for (let i = 0; i < word.length; i++) {
    h ^= word.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 360) * (Math.PI / 180);
}

export function getZoneFromCloseness(closeness: number): GuessResult['zone'] {
  if (closeness >= 100) return 'bullseye';
  if (closeness >= 78) return 'inner';
  if (closeness >= 52) return 'mid';
  if (closeness >= 28) return 'outer';
  return 'rim';
}

export function closenessToRank(closeness: number): number {
  if (closeness >= 100) return 1;
  if (closeness >= 90) return Math.max(2, Math.round((100 - closeness) * 5));
  if (closeness >= 70) return Math.round(50 + (90 - closeness) * 15);
  if (closeness >= 40) return Math.round(350 + (70 - closeness) * 45);
  return Math.round(1700 + (40 - closeness) * 80);
}

function evaluateOffline(guessRaw: string, puzzle: PuzzleDefinition): GuessResult {
  const guess = guessRaw.trim().toLowerCase();
  const target = puzzle.word.toLowerCase();
  const angle = hashWordToAngle(guess);

  if (guess === target) {
    return {
      word: guess,
      closeness: 100,
      rank: 1,
      zone: 'bullseye',
      dartyComment: `BULLSEYE! "${guess.toUpperCase()}" hits dead center! Pure royal precision!`,
      source: 'offline',
      angle: 0,
    };
  }

  // 1. Direct association hit
  if (puzzle.associations[guess] !== undefined) {
    const closeness = puzzle.associations[guess];
    const zone = getZoneFromCloseness(closeness);
    let comment = '';
    if (closeness >= 85) {
      comment = `Scorching hot! "${guess}" is right next to the bullseye—think even closer to the core object!`;
    } else if (closeness >= 70) {
      comment = `Ooh, very warm! "${guess}" belongs in the same royal circle (${puzzle.category}).`;
    } else if (closeness >= 50) {
      comment = `Solid throw! "${guess}" is on the board—you're orbiting the right theme.`;
    } else {
      comment = `A bit chilly on the outer ring, but "${guess}" still gives us a bearing.`;
    }
    return {
      word: guess,
      closeness,
      rank: closenessToRank(closeness),
      zone,
      dartyComment: comment,
      source: 'offline',
      angle,
    };
  }

  // 2. Partial stem / substring / warm topic match
  let score = 14;
  for (const [assocWord, val] of Object.entries(puzzle.associations)) {
    if (guess.includes(assocWord) || assocWord.includes(guess)) {
      score = Math.max(score, Math.round(val * 0.82));
    }
  }

  for (const topic of puzzle.warmTopics) {
    if (guess.includes(topic) || topic.includes(guess)) {
      score = Math.max(score, 54);
    }
  }

  // Small deterministic jitter based on word hash so unknown words feel varied (12..34)
  if (score <= 14) {
    let sum = 0;
    for (let i = 0; i < guess.length; i++) sum += guess.charCodeAt(i) * (i + 1);
    score = 12 + (sum % 23);
  }

  const zone = getZoneFromCloseness(score);
  const dartyComment =
    score >= 50
      ? `Nice angle! "${guess}" brushes against the right territory. Narrow it down!`
      : score >= 28
      ? `Outer ring! "${guess}" isn't quite in the target's orbit yet—try a different domain.`
      : `Way out on the rim! "${guess}" is pretty far from the secret word. Pivot your thinking!`;

  return {
    word: guess,
    closeness: score,
    rank: closenessToRank(score),
    zone,
    dartyComment,
    source: 'offline',
    angle,
  };
}

export function evaluateNumberGuess(guessNum: number, targetNum: number): GuessResult {
  const diff = Math.abs(guessNum - targetNum);
  const word = String(guessNum);
  const angle = hashWordToAngle(word);

  if (diff === 0) {
    return {
      word,
      closeness: 100,
      rank: 1,
      zone: 'bullseye',
      dartyComment: `BULLSEYE! ${guessNum} is the exact secret number!`,
      source: 'offline',
      angle: 0,
    };
  }

  const closeness = Math.max(5, Math.min(99, 100 - diff));
  const direction = guessNum < targetNum ? 'Higher ⬆️ (Too Low)' : 'Lower ⬇️ (Too High)';
  const dartyComment =
    diff <= 5
      ? `Scorching hot! "${guessNum}" is within 5! Aim ${direction}!`
      : diff <= 15
      ? `Getting warm! "${guessNum}" is pretty close—go ${direction}!`
      : `Missed by a bit! Try ${direction} from ${guessNum}.`;

  return {
    word,
    closeness,
    rank: diff,
    zone: getZoneFromCloseness(closeness),
    dartyComment,
    source: 'offline',
    angle,
  };
}

export async function evaluateGuess(
  guessRaw: string,
  puzzle: PuzzleDefinition,
  apiKey?: string
): Promise<GuessResult> {
  const guess = guessRaw.trim().toLowerCase();
  const target = puzzle.word.toLowerCase();

  if (guess === target) {
    return evaluateOffline(guess, puzzle);
  }

  const key = apiKey?.trim() || import.meta.env.VITE_GEMINI_API_KEY;
  if (!key) {
    // Add slight natural delay for smooth dart-throw pacing
    await new Promise((r) => setTimeout(r, 220));
    return evaluateOffline(guess, puzzle);
  }

  try {
    const ai = new GoogleGenAI({ apiKey: key });
    const prompt = `You are Darty, a witty royal talking dart mascot in a semantic word-guessing game called Dartwords.
Secret target word: "${target}" (Category: ${puzzle.category}).
Player's guessed word: "${guess}".

Evaluate how semantically close "${guess}" is to "${target}" in meaning, context, and real-world association (ignore spelling similarity).
Return JSON with:
- closeness: integer 1 to 99 (90-99 = almost synonymous/directly tied, 70-89 = strongly related, 45-69 = moderately related, 20-44 = loosely related, 1-19 = unrelated)
- dartyComment: a short, playful 1-sentence hint from Darty steering the player without ever revealing the secret word "${target}".`;

    const response = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: prompt,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            closeness: { type: 'integer' },
            dartyComment: { type: 'string' },
          },
          required: ['closeness', 'dartyComment'],
        },
      },
    });

    const rawText = response.output_text ?? '';
    const parsed = JSON.parse(rawText) as { closeness?: number; dartyComment?: string };
    const closeness = Math.min(99, Math.max(1, Math.round(parsed.closeness ?? 25)));
    const dartyComment =
      parsed.dartyComment?.trim() ||
      `Interesting throw with "${guess}"! Keep aiming closer to the core meaning.`;

    return {
      word: guess,
      closeness,
      rank: closenessToRank(closeness),
      zone: getZoneFromCloseness(closeness),
      dartyComment,
      source: 'gemini',
      angle: hashWordToAngle(guess),
    };
  } catch {
    // Graceful fallback to offline semantic engine
    return evaluateOffline(guess, puzzle);
  }
}
