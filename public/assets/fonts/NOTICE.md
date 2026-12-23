# Fonts

All three families are licensed under the SIL Open Font License 1.1
(https://openfontlicense.org) and self-hosted as Latin WOFF2 subsets.

| File | Family | Designer |
| --- | --- | --- |
| `geist-latin.woff2` | Geist (variable, weight 400–700) | Vercel |
| `geist-mono-latin.woff2` | Geist Mono (variable, weight 400–700) | Vercel |
| `fobc-serif-latin.woff2` | FOBC Serif, cut from Source Serif 4 (variable, weight 400–600, optical size 20–60) | Adobe (Frank Grießhammer) |
| `fobc-serif-date.woff2` | FOBC Serif, cut from Source Serif 4 (digits only, weight 300, for event dates) | Adobe (Frank Grießhammer) |

"Source" is a reserved font name, so the cut-down files carry another one. The letterforms are unchanged.

To use another weight, widen the range in `scripts/fonts/build-serif.py`, run it, and widen
`font-weight` in `styles.css` to match. The full Source Serif 4 file is kept beside that script.
Geist and Geist Mono were cut the same way from the Google Fonts subsets.
