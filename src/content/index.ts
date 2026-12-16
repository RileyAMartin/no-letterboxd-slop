import { shouldHide } from '../filters';
import type { Settings } from '../settings';
import { readSettings, type PageStatus } from '../storage';
import { pageType, readReviews, type Review } from './parser';
import { observeReviews } from './observer';
import { renderReview, restore } from './renderer';
import { runPatterns } from './regex';

const page = pageType(location.pathname);
if (page) void start(page);

async function start(page: 'film' | 'listing') {
  let settings = await readSettings();
  let filtered: Review[] = [];
  let revealed = new WeakSet<HTMLElement>();
  const popups = new Set<chrome.runtime.Port>();
  let showingAll = false;
  let regexError = false;
  let pending: AbortController | undefined;
  let frame = 0;

  function publish() {
    const status: PageStatus = {
      hidden: showingAll ? 0 : filtered.filter((review) => !revealed.has(review.article)).length,
      showingAll,
      regexError,
    };
    for (const popup of popups) popup.postMessage(status);
  }

  function draw(review: Review) {
    const { article, row } = review;
    renderReview(review, settings.display, revealed.has(article), () => {
      if (revealed.has(article)) revealed.delete(article);
      else revealed.add(article);
      restore([review]);
      draw(review);
      row.querySelector<HTMLButtonElement>('.nls-action')?.focus({ preventScroll: true });
      publish();
    });
  }

  async function refresh() {
    pending?.abort();
    restore(filtered);
    filtered = [];
    if (!settings.enabled || showingAll) {
      publish();
      return;
    }
    const candidates: Review[] = [];
    for (const review of readReviews(page)) {
      if (shouldHide(review.text, settings)) {
        filtered.push(review);
        draw(review);
      } else candidates.push(review);
    }
    publish();
    const patterns = settings.filters.filter((rule) => rule.enabled && rule.type === 'regex');
    if (regexError || !patterns.length || !candidates.length) return;
    pending = new AbortController();
    const { signal } = pending;
    try {
      const matches = await runPatterns(
        patterns,
        candidates.map((r) => r.text),
        signal,
      );
      if (signal.aborted) return;
      candidates.forEach((review, i) => {
        if (matches[i] && review.row.isConnected) {
          filtered.push(review);
          draw(review);
        }
      });
    } catch {
      if (signal.aborted) return;
      regexError = true;
    }
    publish();
  }

  function schedule() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      void refresh();
    });
  }

  observeReviews(schedule);

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes.settings?.newValue) return;
    settings = changes.settings.newValue as Settings;
    showingAll = false;
    regexError = false;
    revealed = new WeakSet();
    void refresh();
  });
  chrome.runtime.onConnect.addListener((port) => {
    if (port.name !== 'popup') return;
    popups.add(port);
    port.onDisconnect.addListener(() => popups.delete(port));
    port.onMessage.addListener((message) => {
      if (message !== 'toggle-reveal') return;
      showingAll = !showingAll;
      revealed = new WeakSet();
      void refresh();
    });
    publish();
  });
  void refresh();
}
