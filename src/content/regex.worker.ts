import type { TextFilter } from '../settings';

self.onmessage = ({ data }: MessageEvent<{ filters: TextFilter[]; texts: string[] }>) => {
  const patterns = data.filters.map(
    (filter) => new RegExp(filter.text, filter.caseSensitive ? 'u' : 'iu'),
  );
  self.postMessage(data.texts.map((text) => patterns.some((pattern) => pattern.test(text))));
};
