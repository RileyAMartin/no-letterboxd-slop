import { expect, it } from 'vitest';
import { algorithms } from '../algorithms';
import { cases, generate } from '../generate';

function checkMatchers(filters: string[], reviews: string[]) {
  const expected = reviews.map((review) => filters.some((filter) => review.includes(filter)));

  for (const algorithm of algorithms) {
    const matches = algorithm.create(filters);
    expect(reviews.map(matches), algorithm.name).toEqual(expected);
  }
}

it('handles empty filters, empty reviews and duplicates', () => {
  checkMatchers([], ['', 'film']);
  checkMatchers(['film', ''], ['', 'movie']);
  checkMatchers(['film', 'film'], ['film', 'films', 'fil', 'FILM', '']);
});

it('handles overlapping patterns, suffixes and repeated characters', () => {
  checkMatchers(['he', 'sheriff', 'hers'], ['she', 'sh', 'sher', 'hers', 'shelf']);
  checkMatchers(['ababac', 'babd', 'aaaaab'], ['abababd', 'abababac', 'aaaaaaa', 'aaaaaab']);
  checkMatchers(['a', 'b'], ['a', 'b', 'c', 'cab']);
});

it('treats regex syntax as literal text and can reuse the matcher', () => {
  checkMatchers(
    ['a+b', 'a.b', '[x]', 'a|b', '\\d', '(.*)'],
    ['aaab', 'a+b', 'a+b', 'a.b', 'axb', 'x', '[x]', 'a', 'a|b', '4', '\\d', '(.*)'],
  );
});

it('matches JavaScript strings without modifying case or Unicode', () => {
  checkMatchers(['café', '🎬', '最高'], ['cafe\u0301', 'CAFÉ', 'café', '🎥', 'a🎬b', '最高!']);
});

it.each(cases)(
  'matches includes per review for $reviewLength chars, $filterCount filters of length $filterLength, $scenario',
  (settings) => {
    const { filters, reviews } = generate(settings);
    checkMatchers(filters, reviews);
  },
);
