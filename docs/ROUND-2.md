# ButiLens · Round 2

## 16 December 2026 IST

Initial revision `c621cea` is the idea-stage proof of concept. Preserve the first-round detector and its reproducible measurements. The prototype round starts here.

A single section can only supply a reference for differences inside itself. A missing leaf on every impression can appear ordinary. Investigate whether a printer-approved section can provide a second reference for a roll. Compare aligned patterns across sections, keep the printer responsible for any corrective action and preserve the evidence offline.

Implemented two-level inspection. The existing 25-feature classifier still checks exceptional impressions within each section. A second comparison fits the median profiles from two sections under four rotations, translation and mild scale change. It estimates relative contrast from overlapping ink. A candidate patch has to recur in at least 68% of current impressions. Shape, geometry and polarity checks can decline a pair.

With 240 initial and 400 development pairs, diffuse differences and incompatible florals prompted stronger rejection gates. The first fresh run on 1,000 pairs, seeds 817000–817999, returned a correctly directed change in 492/500 altered pairs and no repeated-change alarm on the other 500. These are generated pairs with fairly large shared changes. Each row, including every rejected input, is recorded.

Testing non-overlapping regions from seven real museum photographs exposed a weakness. Of 42 cross-object comparisons, one was misinterpreted as a repeated change. No cross-object pair was called similar. Of the seven corresponding pairs, three aligned, one was uncertain and three requested a retake. This is a stress test for alignment. There is no workshop ground truth.
