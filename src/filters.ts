import { normalizeText, type Settings, type TextFilter } from './settings';

const words = new Intl.Segmenter('und', { granularity: 'word' });
const sentences = new Intl.Segmenter('und', { granularity: 'sentence' });
const characters = new Intl.Segmenter('und', { granularity: 'grapheme' });
const emoji = /^(?:\p{RGI_Emoji}|\p{Extended_Pictographic})$/v;

export function wordCount(text: string) {
  let count = 0;
  for (const part of words.segment(text)) if (part.isWordLike) count++;
  return count;
}

export function sentenceCount(text: string) {
  let count = 0;
  for (const { segment } of sentences.segment(text)) {
    if (/[\p{L}\p{N}]/u.test(segment)) count++;
  }
  return count;
}

export function emojiOnly(text: string) {
  const trimmed = text.trim();
  if (!trimmed) return false;
  for (const { segment } of characters.segment(trimmed)) {
    if (segment.trim() && !emoji.test(segment)) return false;
  }
  return true;
}

export function matchesText(text: string, filter: TextFilter) {
  const review = normalizeText(text, filter.caseSensitive);
  const term = normalizeText(filter.text, filter.caseSensitive);
  switch (filter.type) {
    case 'contains':
      return review.includes(term);
    case 'starts':
      return review.startsWith(term);
    case 'ends':
      return review.endsWith(term);
    case 'exact':
      return review === term;
    case 'word': {
      const literal = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(
        '(?<![\\p{L}\\p{N}\\p{M}_])' + literal + '(?![\\p{L}\\p{N}\\p{M}_])',
        'u',
      ).test(review);
    }
    case 'regex':
      return false;
  }
}

export function shouldHide(text: string, settings: Settings) {
  if (!settings.enabled || !text.trim()) return false;
  const limit = settings.minimums;
  if (settings.emojiOnly && emojiOnly(text)) return true;
  if (limit.words.enabled && wordCount(text) < limit.words.value) return true;
  if (limit.sentences.enabled && sentenceCount(text) < limit.sentences.value) return true;
  if (limit.characters.enabled && [...characters.segment(text)].length < limit.characters.value)
    return true;
  return settings.filters.some(
    (filter) => filter.enabled && filter.type !== 'regex' && matchesText(text, filter),
  );
}
