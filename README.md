# No Letterboxd Slop

A Chrome extension that collapses or hides Letterboxd reviews based on length, words, phrases and regular expressions.

Run `npm ci` and `npm run build`, then load the `dist` folder as an unpacked extension in Chrome.

The [text matching benchmark](benchmarks/README.md) compares five substring search algorithms and explains why the extension uses `String.includes()`.
