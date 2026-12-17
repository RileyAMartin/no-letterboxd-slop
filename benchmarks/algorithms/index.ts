import { createIncludesMatcher } from './includes';
import { createNaiveMatcher } from './naive';
import { createHorspoolMatcher } from './horspool';
import { createRegexMatcher } from './regex';
import { createAhoCorasickMatcher } from './aho-corasick';

export const algorithms = [
  { name: 'String.includes', create: createIncludesMatcher },
  { name: 'Naive', create: createNaiveMatcher },
  { name: 'Boyer-Moore-Horspool', create: createHorspoolMatcher },
  { name: 'Regex union', create: createRegexMatcher },
  { name: 'Aho-Corasick', create: createAhoCorasickMatcher },
];
