export const matchTypes = {
  contains: 'Contains',
  word: 'Whole word',
  starts: 'Starts with',
  ends: 'Ends with',
  exact: 'Exact match',
  regex: 'Regular expression',
};

export interface TextFilter {
  type: keyof typeof matchTypes;
  text: string;
  caseSensitive: boolean;
  enabled: boolean;
}

export const units = ['words', 'sentences', 'characters'] as const;
type Unit = (typeof units)[number];

export interface Settings {
  enabled: boolean;
  minimums: Record<Unit, { enabled: boolean; value: number }>;
  emojiOnly: boolean;
  display: 'collapse' | 'hide';
  filters: TextFilter[];
}

export function defaults(): Settings {
  return {
    enabled: true,
    minimums: {
      words: { enabled: true, value: 25 },
      sentences: { enabled: true, value: 2 },
      characters: { enabled: false, value: 100 },
    },
    emojiOnly: true,
    display: 'collapse',
    filters: [],
  };
}

export function normalizeText(text: string, caseSensitive: boolean) {
  const normalized = text.normalize();
  return caseSensitive ? normalized : normalized.toLowerCase();
}

function comparableText(filter: TextFilter) {
  return filter.type === 'regex'
    ? filter.text
    : normalizeText(filter.text.trim(), filter.caseSensitive);
}

export function validateFilter(
  candidate: TextFilter,
  existing: TextFilter[],
  editing?: TextFilter,
) {
  if (!candidate.text.trim()) return 'Enter a word, phrase or pattern.';
  if (candidate.type === 'regex') {
    try {
      new RegExp(candidate.text, candidate.caseSensitive ? 'u' : 'iu');
    } catch {
      return 'Invalid regular expression. Check the pattern.';
    }
  }
  const duplicate = existing.find(
    (filter) =>
      filter !== editing &&
      filter.type === candidate.type &&
      filter.caseSensitive === candidate.caseSensitive &&
      comparableText(filter) === comparableText(candidate),
  );
  if (duplicate)
    return duplicate.enabled
      ? 'This filter already exists.'
      : 'This filter already exists. Enable it in the list.';
  return '';
}
