export function createIncludesMatcher(filters: string[]) {
  return (review: string) => filters.some((filter) => review.includes(filter));
}
