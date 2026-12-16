const reviewParts = '.production-viewing, .js-review, .js-review-body, .js-spoiler-container';

function affectsReviews(change: MutationRecord) {
  const target = change.target instanceof Element ? change.target : change.target.parentElement;
  if (change.type === 'attributes') {
    return target?.matches(
      '.viewing-list, .viewing-list .listitem, .js-review-body, .js-spoiler-container',
    );
  }
  if (target?.closest('.js-review-body')) return true;
  return [...change.addedNodes, ...change.removedNodes].some(
    (node) =>
      node instanceof Element && (node.matches(reviewParts) || node.querySelector(reviewParts)),
  );
}

export function observeReviews(onChange: () => void) {
  const observer = new MutationObserver((changes) => {
    if (changes.some(affectsReviews)) onChange();
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributeFilter: ['hidden', 'class', 'style', 'data-listitem-mask-size'],
  });
}
