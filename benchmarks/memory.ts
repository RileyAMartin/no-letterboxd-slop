type Matcher = (review: string) => boolean;

export function measureRetainedBytes(createMatcher: () => Matcher) {
  if (!global.gc) throw new Error('Run npm run benchmark to enable garbage collection.');

  // Measure several matchers together because one small allocation is hard to distinguish from noise.
  const matchers = new Array<Matcher | undefined>(256);
  const samples: number[] = [];

  for (let trial = 0; trial < 3; trial++) {
    matchers.fill(undefined);
    global.gc();
    const before = process.memoryUsage().heapUsed;

    for (let i = 0; i < matchers.length; i++) {
      matchers[i] = createMatcher();
    }

    global.gc();
    const after = process.memoryUsage().heapUsed;
    samples.push((after - before) / matchers.length);
  }

  samples.sort((a, b) => a - b);
  return samples[1]!;
}
