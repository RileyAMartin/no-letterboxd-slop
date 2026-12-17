import { expect, it } from 'vitest';
import { cases, generate, reviewCount } from '../generate';

it.each(cases)(
  'generates $reviewLength chars, $filterCount filters of length $filterLength, $scenario',
  (settings) => {
    const { filters, reviews } = generate(settings);
    expect(generate(settings)).toEqual({ filters, reviews });
    expect(new Set(filters).size).toBe(settings.filterCount);
    expect(filters.every((word) => word.length === settings.filterLength)).toBe(true);
    expect(reviews).toHaveLength(reviewCount);

    let hits = 0;
    for (const review of reviews) {
      expect(review).toHaveLength(settings.reviewLength);
      expect(review).toMatch(/^[a-z]+( [a-z]+)*$/);

      const matches = filters.filter((word) => review.includes(word));
      expect(matches.length).toBeLessThanOrEqual(1);
      if (matches.length === 0) continue;

      hits++;
      const word = matches[0]!;
      expect(review.indexOf(word)).toBe(review.lastIndexOf(word));
      if (settings.scenario === 'early') expect(review.startsWith(filters[0]!)).toBe(true);
      if (settings.scenario === 'late') expect(review.endsWith(filters.at(-1)!)).toBe(true);
    }

    const expected = { early: 100, random: 50, late: 100, absent: 0 };
    expect(hits).toBe(expected[settings.scenario]);
  },
);
