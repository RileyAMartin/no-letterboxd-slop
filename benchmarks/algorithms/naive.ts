function contains(review: string, filter: string) {
  for (let start = 0; start <= review.length - filter.length; start++) {
    let i = 0;
    while (i < filter.length && review[start + i] === filter[i]) i++;
    if (i === filter.length) return true;
  }
  return false;
}

export function createNaiveMatcher(filters: string[]) {
  return (review: string) => filters.some((filter) => contains(review, filter));
}
