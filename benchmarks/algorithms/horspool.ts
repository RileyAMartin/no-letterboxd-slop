function prepare(filter: string) {
  const shifts = new Map<string, number>();
  const last = filter.length - 1;
  for (let i = 0; i < last; i++) {
    shifts.set(filter.charAt(i), last - i);
  }
  return { filter, shifts };
}

export function createHorspoolMatcher(filters: string[]) {
  const patterns = filters.map(prepare);

  return (review: string) => {
    for (const { filter, shifts } of patterns) {
      let start = 0;
      while (start <= review.length - filter.length) {
        let i = filter.length - 1;
        while (i >= 0 && filter[i] === review[start + i]) i--;
        if (i < 0) return true;

        const lastCharacter = review.charAt(start + filter.length - 1);
        start += shifts.get(lastCharacter) ?? filter.length;
      }
    }
    return false;
  };
}
