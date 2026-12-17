# No Letterboxd Slop

A Chrome extension that collapses or hides reviews on Letterboxd film pages and review lists. Set a minimum length, hide emoji-only reviews or filter out words and phrases.

<p>
  <img src="docs/screenshots/settings.png" width="334" alt="Review settings with minimums of 25 words and two sentences and the Collapse option selected" />
  <img src="docs/screenshots/text-filters.png" width="334" alt="Text filters for phrases, whole words and reviews starting with a particular phrase" />
</p>

Choose **Collapse** to keep a **Show** button beside each hidden review, or **Hide completely** to remove it from view. **Show all** temporarily reveals everything on the current page. Text filters also support case-sensitive matching and regular expressions.

## Install from source

1. Run `npm ci` and `npm run build` from the project root.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Select **Load unpacked** and choose the `dist` folder.

If you have the release ZIP, extract it and load the folder containing `manifest.json` instead of building from source.

## Privacy

The extension does not send your reviews or settings anywhere. [Read the privacy policy](PRIVACY.md).

## Development

Run `npm test` for unit tests and `npm run test:browser` for Chromium tests. Install the browser with `npx playwright install chromium` before the first browser test.

The [text matching benchmark](benchmarks/README.md) compares five substring search algorithms. I decided on the simple `String.includes()`, but feel free to try out other search algorithms.

## Licence

The extension is available under the [MIT licence](LICENSE). The benchmark [word list](https://github.com/dwyl/english-words/blob/master/LICENSE.md) is public domain.
