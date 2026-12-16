import type { Review } from './parser';
import type { Settings } from '../settings';

export function restore(reviews: Review[]) {
  for (const { article, row } of reviews) {
    article.classList.remove('nls-collapsed');
    row.removeAttribute('data-nls-removed');
    row.querySelector(':scope > .nls-placeholder')?.remove();
    article.querySelector(':scope > .nls-action')?.remove();
  }
}

function placeholder() {
  const notice = document.createElement('div');
  notice.className = 'nls-placeholder';
  notice.innerHTML =
    '<svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 3 18 18M10 5.3a11 11 0 0 1 12 6.7 17 17 0 0 1-3 4M6 6.5A15 15 0 0 0 2 12c3 6 9 9 15 6M10 10a3 3 0 0 0 4 4"/></svg><span>Review hidden</span>';
  return notice;
}

export function renderReview(
  review: Review,
  mode: Settings['display'],
  revealed: boolean,
  toggle: () => void,
) {
  const { article, row } = review;
  if (mode === 'hide') {
    row.setAttribute('data-nls-removed', '');
    return;
  }
  const button = document.createElement('button');
  button.className = 'nls-action';
  button.type = 'button';
  button.textContent = revealed ? 'Hide' : 'Show';
  button.setAttribute('aria-expanded', String(revealed));
  button.onclick = toggle;
  if (revealed) article.append(button);
  else {
    const notice = placeholder();
    notice.append(button);
    article.classList.add('nls-collapsed');
    row.append(notice);
  }
}
