# Fonts

Both families are free to use, share and change under the SIL Open Font License 1.1. The
license texts are in this folder and must stay with the font files. The WOFF2 files are the
ones Google Fonts serves; nothing in them was changed.

| Files | Family | From | License |
| --- | --- | --- | --- |
| `source-serif-4-*.woff2` | Source Serif 4 (weights 200 to 900, optical sizes) | Adobe | `OFL-Source-Serif-4.txt` |
| `geist-*.woff2` | Geist (weights 100 to 900) | Vercel | `OFL-Geist.txt` |

`latin` covers English and Western Europe. `latin-ext` and `vietnamese` are only loaded when
a name or title needs them (Paweł, Šimić, Nguyễn).

The full name in the logo files is Source Serif 4 (weight 600) turned into shapes, so those files need no
font. The license allows that.

Bodoni Moda is only used in direction B, which was not chosen. It is in `../directions/fonts/` with its
own license.

**FOBC Block**, the large letters, is not a font file. It is drawn by
`../templates/block.mjs` and was made for this kit.
