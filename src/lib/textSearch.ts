const SPECIAL_LATIN_MAP: Record<string, string> = {
  ø: 'o',
  ł: 'l',
  đ: 'd',
  ð: 'd',
  þ: 'th',
  ß: 'ss',
  æ: 'ae',
  œ: 'oe',
  ı: 'i'
};

export function normalizeSearchText(value: string | null | undefined): string {
  if (!value) return '';
  let out = String(value).toLowerCase();
  out = out.replace(/[øłđðþßæœı]/g, (ch) => SPECIAL_LATIN_MAP[ch] || ch);
  return out
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  if (Math.abs(m - n) > 3) return Math.abs(m - n);

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = val;
    }
  }
  return dp[m][n];
}

function isOrderedWordSubsequence(queryTok: string, targetWord: string): boolean {
  if (queryTok.length < 3 || targetWord.length < queryTok.length) return false;
  if (queryTok[0] !== targetWord[0]) return false;
  if (targetWord.length - queryTok.length > 4) return false;

  let qi = 0;
  for (let ti = 0; ti < targetWord.length && qi < queryTok.length; ti++) {
    if (targetWord[ti] === queryTok[qi]) qi++;
  }
  return qi === queryTok.length;
}

function tokenMatchesWordFuzzy(tok: string, words: string[], combined: string): boolean {
  if (combined.includes(tok)) return true;

  if (tok.length <= 2) {
    return words.some((w) => w.startsWith(tok));
  }

  if (tok.length === 3) {
    return words.some((w) => {
      if (w.includes(tok)) return true;
      if (w.length >= 3 && w[0] === tok[0]) {
        const slice = w.slice(0, Math.min(w.length, 4));
        if (damerauLevenshtein(tok, slice) <= 1) return true;
      }
      return isOrderedWordSubsequence(tok, w);
    });
  }

  const maxDist = tok.length >= 7 ? 2 : 1;
  return words.some((w) => {
    if (w.includes(tok)) return true;
    if (w.length >= 3 && damerauLevenshtein(tok, w) <= maxDist) return true;
    if (w.length > tok.length && damerauLevenshtein(tok, w.slice(0, tok.length)) <= 1) return true;
    if (isOrderedWordSubsequence(tok, w)) return true;
    return false;
  });
}

export function getSearchMatchScore(
  query: string,
  fields: Array<string | null | undefined>
): number {
  const q = normalizeSearchText(query);
  if (!q) return 1;

  const normalizedFields = fields
    .map((f) => normalizeSearchText(f))
    .filter(Boolean);

  if (normalizedFields.length === 0) return 0;

  const combined = normalizedFields.join(' ');
  const combinedCompact = combined.replace(/\s+/g, '');
  const words = combined.split(/\s+/).filter(Boolean);
  const qCompact = q.replace(/\s+/g, '');
  const tokens = q.split(/\s+/).filter(Boolean);

  if (normalizedFields.some((f) => f === q)) return 100;
  if (normalizedFields.some((f) => f.startsWith(q))) return 90;
  if (words.some((w) => w.startsWith(q))) return 82;
  if (combined.includes(q) || (qCompact.length >= 3 && combinedCompact.includes(qCompact))) {
    return 72;
  }

  if (tokens.length > 1 && tokens.every((tok) => combined.includes(tok))) {
    return 62;
  }

  // Acronym matching across multi-word fields (e.g. "psg" -> "Paris Saint-Germain", "rm" -> "Real Madrid")
  if (qCompact.length >= 2) {
    for (const field of normalizedFields) {
      const fWords = field.split(/\s+/).filter(Boolean);
      if (fWords.length >= 2) {
        const acronym = fWords.map((w) => w[0]).join('');
        if (acronym === qCompact) return 56;
        if (acronym.startsWith(qCompact)) return 50;
      }
    }
  }

  // Fuzzy token matching (tolera tildes omitidas, letras faltantes o errores de tipeo)
  if (tokens.every((tok) => tokenMatchesWordFuzzy(tok, words, combined))) {
    return 36;
  }

  if (
    qCompact.length >= 4 &&
    normalizedFields.some((f) => {
      const fCompact = f.replace(/\s+/g, '');
      const maxDist = qCompact.length >= 7 ? 2 : 1;
      return damerauLevenshtein(qCompact, fCompact) <= maxDist;
    })
  ) {
    return 30;
  }

  return 0;
}

export function matchesFuzzySearch(
  query: string,
  fields: Array<string | null | undefined>
): boolean {
  return getSearchMatchScore(query, fields) > 0;
}

export function filterAndSortBySearch<T>(
  items: T[],
  query: string,
  getFields: (item: T) => Array<string | null | undefined>
): T[] {
  const q = normalizeSearchText(query);
  if (!q) return items;

  const scored: { item: T; score: number }[] = [];
  for (const item of items) {
    const score = getSearchMatchScore(q, getFields(item));
    if (score > 0) {
      scored.push({ item, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.map((s) => s.item);
}
