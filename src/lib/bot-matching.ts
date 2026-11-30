export type BotMatchCandidate = {
  id: string;
  text: string;
};

export type BotMatch = BotMatchCandidate & {
  confidence: number;
};

export function normalizeBotText(value: string): string {
  return value
    .toLocaleLowerCase()
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function bigrams(value: string): Set<string> {
  const compact = value.replace(/\s/g, "");
  const result = new Set<string>();
  for (let i = 0; i < compact.length - 1; i++) {
    result.add(compact.slice(i, i + 2));
  }
  return result;
}

function diceSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let overlap = 0;
  for (const value of a) if (b.has(value)) overlap++;
  return (2 * overlap) / (a.size + b.size);
}

export function scoreBotMatch(query: string, candidate: string): number {
  const a = normalizeBotText(query);
  const b = normalizeBotText(candidate);
  if (!a || !b) return 0;
  if (a === b) return 1;

  const aWords = new Set(a.split(" ").filter(Boolean));
  const bWords = new Set(b.split(" ").filter(Boolean));
  if (aWords.size === 1 || bWords.size === 1) return 0;

  const tokenScore = diceSimilarity(aWords, bWords);
  const characterScore = diceSimilarity(bigrams(a), bigrams(b));
  return tokenScore * 0.6 + characterScore * 0.4;
}

export function findBestBotMatch(
  query: string,
  candidates: BotMatchCandidate[],
  threshold = 0.72,
  minimumMargin = 0.1
): BotMatch | null {
  const ranked = candidates
    .map((candidate) => ({
      ...candidate,
      confidence: scoreBotMatch(query, candidate.text),
    }))
    .sort((a, b) => b.confidence - a.confidence);

  const best = ranked[0];
  if (!best || best.confidence < threshold) return null;
  if (ranked[1] && best.confidence - ranked[1].confidence < minimumMargin) {
    return null;
  }
  return best;
}
