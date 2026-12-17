# Text matching benchmark

I compared five ways to check whether a review contains any of a set of literal filters. I varied review length, filter count, filter length and match position across 16 cases.

Regex union was fastest in 14 cases. `String.includes()` won with a single filter and when every review started with the first filter. Both used less JavaScript heap than Boyer–Moore–Horspool and Aho–Corasick.

The baseline used 100 synthetic reviews of 500 characters each, 10 five-letter filters and a 50% match rate. These results measure search time after setup in Node.js 22.13.0. Heap estimates exclude native memory.

| Algorithm            | Median search time per 100 reviews | Estimated heap per matcher |
| -------------------- | ---------------------------------: | -------------------------: |
| Regex union          |                           0.032 ms |                      244 B |
| `String.includes()`  |                           0.089 ms |                       96 B |
| Aho–Corasick         |                           0.560 ms |                   11,184 B |
| Boyer–Moore–Horspool |                           1.024 ms |                    2,464 B |
| Naive                |                           1.050 ms |                       96 B |

The extension keeps `String.includes()` for simplicity. At the baseline, regex union saved about 0.057 ms per 100 reviews.

Run `npm ci` and `npm run benchmark` from the project root. The generator uses a fixed seed and the [dwyl/english-words](https://github.com/dwyl/english-words) word list.
