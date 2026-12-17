import { readFileSync } from 'node:fs';
import Chance from 'chance';

export const reviewCount = 100;
const seed = 42;

export interface Settings {
  reviewLength: number;
  filterCount: number;
  filterLength: number;
  scenario: 'early' | 'random' | 'late' | 'absent'; // position of the match in the review
}

export const baseline: Settings = {
  reviewLength: 500,
  filterCount: 10,
  filterLength: 5,
  scenario: 'random',
};

export const cases: Settings[] = [
  baseline,
  ...[50, 150, 2500, 5000].map((reviewLength) => ({ ...baseline, reviewLength })),
  ...[1, 5, 25, 50, 100].map((filterCount) => ({ ...baseline, filterCount })),
  ...[3, 8, 12].map((filterLength) => ({ ...baseline, filterLength })),
  { ...baseline, scenario: 'early' },
  { ...baseline, scenario: 'late' },
  { ...baseline, scenario: 'absent' },
];

const file = readFileSync(new URL('./data/words.txt', import.meta.url), 'utf8');
const entries = file.toLowerCase().split(/\r?\n/);
const words = [...new Set(entries.filter((word) => /^[a-z]+$/.test(word)))];

// Reserve the same filter pool for every case so adding filters doesn't change the filler words.
const maxFilters = Math.max(...cases.map((settings) => settings.filterCount));
const filterLengths = new Set(cases.map((settings) => settings.filterLength));
const filterRandom = new Chance(seed);
const filtersByLength = new Map<number, string[]>();

for (const length of filterLengths) {
  const candidates = words.filter((word) => word.length === length);
  filtersByLength.set(length, filterRandom.pickset(candidates, maxFilters));
}

const allFilters = [...filtersByLength.values()].flat();
const fillerByLength: string[][] = [];
for (let length = 2; length <= 10; length++) {
  fillerByLength[length] = words.filter(
    (word) => word.length === length && !allFilters.some((filter) => word.includes(filter)),
  );
}

export function generate({
  reviewLength,
  filterCount,
  filterLength,
  scenario,
}: Settings = baseline) {
  const filters = filtersByLength.get(filterLength)?.slice(0, filterCount);
  if (filters?.length !== filterCount) throw new Error('Not enough distinct filters');

  const chance = new Chance(seed);
  const reviews: string[] = [];

  for (let i = 0; i < reviewCount; i++) {
    const match = scenario !== 'absent' && (scenario !== 'random' || i < reviewCount / 2);
    let remaining = match ? reviewLength - filterLength - 1 : reviewLength;
    const review: string[] = [];

    // Leave room for a final whole word so the review has exactly the requested length.
    while (remaining > 0) {
      const length = remaining <= 10 ? remaining : chance.integer({ min: 3, max: 8 });
      const choices = fillerByLength[length];
      if (!choices?.length) throw new Error(`No filler words of length ${length}`);
      review.push(chance.pickone(choices));
      remaining -= length + 1;
    }

    if (scenario === 'early') review.unshift(filters[0]!);
    if (scenario === 'late') review.push(filters[filters.length - 1]!);
    if (scenario === 'random' && match) {
      const position = chance.integer({ min: 0, max: review.length });
      review.splice(position, 0, chance.pickone(filters));
    }
    reviews.push(review.join(' '));
  }

  return { filters, reviews: chance.shuffle(reviews) };
}
