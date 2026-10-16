# Fonts

All three families are licensed under the SIL Open Font License 1.1
(https://openfontlicense.org) and self-hosted as Latin WOFF2 subsets from Google Fonts.

| File | Family | Designer |
| --- | --- | --- |
| `geist-latin.woff2` | Geist (variable, instanced to 400–700) | Vercel |
| `geist-mono-latin.woff2` | Geist Mono (variable, instanced to 400–700) | Vercel |
| `source-serif-4-latin.woff2` | Source Serif 4 (variable 200–900) | Adobe (Frank Grießhammer) |

Geist and Geist Mono are cut to the weights the site uses (400–700) with
`fonttools varLib.instancer`, which keeps them variable within that range. To restore a wider
range, re-download the subset from Google Fonts and widen `font-weight` in `styles.css`.
