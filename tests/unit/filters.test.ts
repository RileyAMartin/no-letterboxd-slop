import { expect, it } from 'vitest';
import { emojiOnly, matchesText, sentenceCount, shouldHide, wordCount } from '../../src/filters';
import { pageType } from '../../src/content/parser';
import { defaults, validateFilter, type TextFilter } from '../../src/settings';

const rule: TextFilter = { type: 'contains', caseSensitive: false, text: 'cinema', enabled: true };

it('accepts exactly 25 words and two sentences and enforces each minimum separately', () => {
  const settings = defaults();
  const text =
    'I came to see the film for its beautiful music. I stayed to watch the light change as the clouds crossed the empty blue sky.';
  expect(wordCount(text)).toBe(25);
  expect(shouldHide(text, settings)).toBe(false);
  expect(shouldHide(text.replace('beautiful ', ''), settings)).toBe(true);
  expect(shouldHide(text.replace('music.', 'music'), settings)).toBe(true);
  settings.enabled = false;
  expect(shouldHide('Short.', settings)).toBe(false);
});

it('counts words and sentences in international reviews', () => {
  expect(wordCount("Don't  🎞️  ... go!")).toBe(2);
  expect(sentenceCount('朝です。夜です！')).toBe(2);
  expect(sentenceCount('What?!  Another one')).toBe(2);
  expect(sentenceCount('... 💚')).toBe(0);
});

it('counts visible characters and distinguishes emoji from numbers', () => {
  const settings = defaults();
  settings.minimums.words.enabled =
    settings.minimums.sentences.enabled =
    settings.emojiOnly =
      false;
  settings.minimums.characters = { enabled: true, value: 2 };
  expect(shouldHide('👩🏽‍🎤', settings)).toBe(true);
  expect(shouldHide('👩🏽‍🎤x', settings)).toBe(false);
  expect(emojiOnly('🍿 🎥 ❤️')).toBe(true);
  expect(emojiOnly('🎥 10')).toBe(false);
  expect(emojiOnly('🍿'.repeat(100) + '!')).toBe(false);
  expect(emojiOnly('!')).toBe(false);
});

it('matches literal text with the selected boundaries and case', () => {
  const text = 'A cinematic dream. Pure cinema!';
  expect(matchesText(text, rule)).toBe(true);
  expect(matchesText('CINEMA', { ...rule, caseSensitive: true })).toBe(false);
  expect(matchesText('Cinematic', { ...rule, type: 'word' })).toBe(false);
  expect(matchesText('cinemaé', { ...rule, type: 'word' })).toBe(false);
  expect(matchesText(text, { ...rule, type: 'word' })).toBe(true);
  expect(matchesText('a+b.', { ...rule, type: 'word', text: 'a+b' })).toBe(true);
  expect(matchesText('cinema tonight', { ...rule, type: 'starts' })).toBe(true);
  expect(matchesText('the cinema', { ...rule, type: 'ends' })).toBe(true);
  expect(matchesText('Cinema!', { ...rule, type: 'exact' })).toBe(false);
});

it('detects duplicates during add and edit, including disabled filters', () => {
  const other = { ...rule, text: 'film' };
  expect(validateFilter({ ...rule, text: ' CINEMA ' }, [rule])).toMatch(/exists/);
  expect(validateFilter(rule, [{ ...rule, enabled: false }])).toMatch(/exists/);
  expect(validateFilter({ ...rule, caseSensitive: true }, [rule])).toBe('');
  expect(validateFilter({ ...rule, type: 'word' }, [rule])).toBe('');
  expect(validateFilter(rule, [rule, other], rule)).toBe('');
  expect(validateFilter(other, [rule, other], rule)).toMatch(/exists/);
  expect(validateFilter({ ...rule, text: ' ' }, [])).toBeTruthy();
});

it('validates regex syntax without folding patterns or trimming spaces', () => {
  const regex = { ...rule, type: 'regex' as const, text: '\\s' };
  expect(validateFilter({ ...regex, text: '[' }, [])).toMatch(/Invalid/);
  expect(validateFilter(regex, [regex])).toMatch(/exists/);
  expect(validateFilter({ ...regex, text: '\\S' }, [regex])).toBe('');
  expect(validateFilter({ ...regex, text: '\\s ' }, [regex])).toBe('');
});

it.each([
  '/sam/film/example/',
  '/sam/film/example/2/',
  '/sam/reviews/',
  '/film/example/members/',
  '/film/example/reviews/friends/',
])('skips %s', (path) => expect(pageType(path)).toBeNull());
