function escapeFilter(filter: string) {
  return filter.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function createRegexMatcher(filters: string[]) {
  if (filters.length === 0) return () => false;

  const pattern = new RegExp(filters.map(escapeFilter).join('|'));
  return (review: string) => pattern.test(review);
}
