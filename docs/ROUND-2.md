# ButiLens · Round 2

## 16 December 2026 IST

Initial revision `c621cea` is the idea-stage proof of concept. Preserve the first-round detector and its reproducible measurements. The prototype round starts here.

A single section can only supply a reference for differences inside itself. A missing leaf on every impression can appear ordinary. Investigate whether a printer-approved section can provide a second reference for a roll. Compare aligned patterns across sections, keep the printer responsible for any corrective action and preserve the evidence offline.

Implemented two-level inspection. The existing 25-feature classifier still checks exceptional impressions within each section. A second comparison fits the median profiles from two sections under four rotations, translation and mild scale change. It estimates relative contrast from overlapping ink. A candidate patch has to recur in at least 68% of current impressions. Shape, geometry and polarity checks can decline a pair.

With 240 initial and 400 development pairs, diffuse differences and incompatible florals prompted stronger rejection gates. The first fresh run on 1,000 pairs, seeds 817000–817999, returned a correctly directed change in 492/500 altered pairs and no repeated-change alarm on the other 500. These are generated pairs with fairly large shared changes. Each row, including every rejected input, is recorded.

Testing non-overlapping regions from seven real museum photographs exposed a weakness. Of 42 cross-object comparisons, one was misinterpreted as a repeated change. No cross-object pair was called similar. Of the seven corresponding pairs, three aligned, one was uncertain and three requested a retake. This is a stress test for alignment. There is no workshop ground truth.

Added a second normalized correlation outside the candidate patch. The 42 mismatched pairs now produced 16 incompatibilities and 26 retakes. The outcomes of the seven matching pairs were unchanged. The first 1,000-pair test retained 492/500 changes. See the discovery version at `b9864dd`.

The next 1,750 comparisons use 250 designs from two additional pattern families, a quarter-turn test, perspective, JPEG blur, one-off marks and smaller changes. The initial experiment caught 486/500 larger changes and 230/500 smaller changes. This gap matters for fine details. One of 250 isolated changes and one of 250 different designs created repeat alarms. All 250 stable cases were free of repeat alarms, with three retakes.

## 17 December 2026 IST

Added a fine-detail pass for closely matched sections. It looks for an isolated signed peak after 3 × 3 binomial smoothing. The peak must be at least 1.95 times as strong as a distant peak. It needs a concentrated residual and agreement from more than 80% of the second section. Threshold development used 170 additional generated designs starting at seed 2114000. In the earlier challenge the new pass increased smaller changes correctly flagged from 230/500 to 458/500, with the same larger-change and control outcomes. That set is now development evidence. See revision `b1e26b9` for the previous results.

The frozen comparison then ran on **400 fresh designs** (seeds 1261280–1261679), each photographed under seven simulated conditions. The [complete outcomes](evidence/roll-final.csv) and [summary](evidence/roll-final.json) include every rejected pair. Each design contributes one observation per row. There are 400 reference images, not 2,800 independent designs.

| Condition | Expected result | Observed | Exceptions |
|---|---|---|---|
| Stable | No shared change | 396 similar | 4 retakes |
| One local change | No shared change | 398 similar | 2 retakes |
| Larger loss | Less ink | 389/400 | 5 similar, 4 uncertain, 2 retakes |
| Larger gain | More ink | 395/400 | 2 uncertain, 3 retakes |
| Smaller loss | Less ink | 320/400 | 1 wrong direction, 73 similar, 3 uncertain, 3 retakes |
| Smaller gain | More ink | 378/400 | 18 similar, 2 uncertain, 2 retakes |
| Other motif | Decline | 344 unrelated, 47 uncertain, 8 retakes | 1 repeat alert |

“Larger” means a 14–19 pixel radius elliptical intervention on a 120-pixel stamp, “smaller” a 6–10 pixel radius. These are generator units. Each deliberately placed mask intersects a variable amount of foreground ink. All images receive a simulated camera warp, lighting change, blur and JPEG compression. The second view also varies orientation in quarter turns. Both stamp families are familiar from development, seeds are new. The simulator models a consistent shape intervention. It cannot establish workshop accuracy or reliable detection of gradual colour drift. Do not count retakes as successful comparisons.

Run `npm run roll-challenge -- 1261280 400` to regenerate this table. `npm run verify:evidence` compares all reports to committed files byte for byte. Both use original local pixels and no external inference. A spot that looks different can be intentional. The central practical limitation is that a small missing element may be missed, even on a regular pattern.
