import { mkdirSync, writeFileSync } from 'node:fs';
import { afterAll, expect, test, type BenchResult } from 'vitest';
import { algorithms } from './algorithms';
import { baseline, cases, generate, reviewCount, type Settings } from './generate';
import { measureRetainedBytes } from './memory';

const batchSize = 50;
const preparationResults: {
  algorithm: string;
  filterCount: number;
  filterLength: number;
  latency: BenchResult['latency'];
  retainedBytes: number;
}[] = [];
const results: (Settings & {
  algorithm: string;
  matches: number;
  latency: BenchResult['latency'];
})[] = [];
const expectedMatches = {
  early: reviewCount,
  random: reviewCount / 2,
  late: reviewCount,
  absent: 0,
};

function countMatches(reviews: string[], matches: (review: string) => boolean) {
  let count = 0;
  for (const review of reviews) {
    if (matches(review)) count++;
  }
  return count;
}

test.for(cases)(
  '$reviewLength chars, $filterCount filters of length $filterLength, $scenario',
  async (settings, { bench }) => {
    const { reviews, filters } = generate(settings);

    for (const algorithm of algorithms) {
      const createMatcher = () => algorithm.create(filters);
      const matcher = createMatcher();
      const searchReviews = () => countMatches(reviews, matcher);
      const matches = searchReviews();
      expect(matches).toBe(expectedMatches[settings.scenario]);

      const result = await bench(algorithm.name, searchReviews).run({ warmupTime: 50, time: 200 });
      results.push({ algorithm: algorithm.name, ...settings, matches, latency: result.latency });

      // Cases with the same filter count and length reuse the same words.
      const { filterCount, filterLength } = settings;
      const measured = preparationResults.some(
        (row) =>
          row.algorithm === algorithm.name &&
          row.filterCount === filterCount &&
          row.filterLength === filterLength,
      );
      if (measured) continue;

      const batch = new Array<typeof matcher>(batchSize);
      function prepare() {
        for (let i = 0; i < batchSize; i++) {
          batch[i] = createMatcher();
        }
      }
      const preparation = await bench(`${algorithm.name} setup`, prepare).run({
        warmupTime: 50,
        time: 200,
      });
      preparationResults.push({
        algorithm: algorithm.name,
        filterCount,
        filterLength,
        latency: preparation.latency,
        retainedBytes: measureRetainedBytes(createMatcher),
      });
    }
  },
);

afterAll(() => {
  console.log('Preprocessing and estimated retained heap per matcher');
  console.table(
    preparationResults.map(({ latency, retainedBytes, ...settings }) => ({
      ...settings,
      medianMicroseconds: ((latency.p50 * 1000) / batchSize).toFixed(3),
      retainedBytes: retainedBytes > 0 ? Math.round(retainedBytes) : 'below noise',
    })),
  );
  console.log(`Median time in ms per ${reviewCount} reviews`);
  console.table(
    results.map(({ latency, ...result }) => ({
      ...result,
      medianMilliseconds: latency.p50.toFixed(4),
    })),
  );

  // Keep the last complete results when running a subset of the cases.
  if (results.length !== cases.length * algorithms.length) return;

  const measurements = {
    node: process.version,
    date: new Date().toISOString(),
    baseline,
    reviewCount,
    batchSize,
    search: results,
    preparation: preparationResults,
  };
  mkdirSync('benchmarks/results', { recursive: true });
  writeFileSync('benchmarks/results/results.json', JSON.stringify(measurements, null, 2));
});
