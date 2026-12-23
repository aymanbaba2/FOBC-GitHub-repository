# Stress tests

Made-up inputs that try to break the templates. **None of this is real. Never post it.** The two test
pictures are drawn, not photos of anyone.

- **Words:** 75-character titles, long names, letters from other languages, long rooms and reasons.
- **Gaps:** events, recaps, notices and Join posts with almost nothing filled in.
- **The book:** 4 and 12 holdings, holdings as small as 0.2%, down in ETH, every position down, nearly all
  of it ETH, a position with no cost (on a quiet day and on a full one), very long figures, only one of the
  two dollar values.
- **The week:** split around ETH, everything down, no ETH, positions without a figure.
- **One position:** nearly all lost, level with ETH, a long ticker, no price history.
- **The disclaimer** on posts that only mention the portfolio (`*-investing`).

To draw them all, from the `design` folder:

    node render.mjs --in stress --out stress/renders
