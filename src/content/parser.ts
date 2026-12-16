export interface Review {
  row: HTMLElement;
  article: HTMLElement;
  text: string;
}

export function pageType(path: string) {
  if (/^\/film\/[^/]+\/?$/.test(path)) return 'film';
  if (/^\/film\/[^/]+\/reviews(?:\/|$)/.test(path) && !path.split('/').includes('friends'))
    return 'listing';
  return null;
}

const reviewSelector = '.viewing-list .listitem > article.production-viewing';

export function readReviews(page: 'film' | 'listing'): Review[] {
  const reviews: Review[] = [];
  for (const article of document.querySelectorAll<HTMLElement>(reviewSelector)) {
    if (
      page === 'film' &&
      !article.closest('.js-popular-reviews, .film-recent-reviews, .js-recent-reviews')
    )
      continue;
    if (article.closest('.friends-reviews, .js-friends-reviews, [data-src*="/friends-reviews/"]'))
      continue;
    const body = article.querySelector<HTMLElement>('.js-review-body');
    if (
      !body?.checkVisibility({ visibilityProperty: true }) ||
      body.querySelector('.collapsed-text .reveal')
    )
      continue;
    const text = body.innerText.trim();
    if (text) reviews.push({ article, row: article.parentElement!, text });
  }
  return reviews;
}
