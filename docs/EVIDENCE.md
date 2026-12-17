# What was measured

Use these numbers to discuss an early technical experiment. The prototype has no labelled workshop test set, physical iQOO 16 benchmark, field interviews or measured business outcome. A person must inspect the material. Even a correct localization does not show that a craftsperson considers the difference a defect.

This page covers the single-photo inspection. For the two-section comparison, including the 2,800 paired trials and seven archival textiles, see [Round 2](ROUND-2.md).

## Frozen simulator test

The 1,000 new frames used seeds 519000–519999 after classifier training and geometry changes. Each case has zero, one or two inserted changes. There are 200 controls with no inserted change, 100 per group. The generator reserves a curved motif family for evaluation and shares rendering code with training.

| Condition | Frames | Changes | Located | Expected class | Other flags | Retakes |
|---|---:|---:|---:|---:|---:|---:|
| Standard | 500 | 550 | 550 | 549 | 0 | 0 |
| Perspective, light variation, blur and JPEG compression | 500 | 550 | 542 | 540 | 4 | 7 |
| Total | 1,000 | 1,100 | 1,092 | 1,089 | 4 | 7 |

A reported spot must land within 36% of the smaller repeat spacing of an inserted target. Each target can match at most once. A wrong category can still count as located. A flag on a usual repeat, a duplicate or a flag without a nearby target counts as an additional flag. A request for a new photo contributes zero matches and all its original targets stay in the denominator. All eight missed changes occurred on five of the seven retakes. The other two retakes were controls. No control in this run produced a spurious mark. The four additional flags occurred in frames that also had an inserted change.

| Type of change | Inserted | Located | Expected class |
|---|---:|---:|---:|
| Faint | 350 | 348 | 345 |
| Extra ink | 350 | 347 | 347 |
| Partial print | 200 | 199 | 199 |
| Missing print | 200 | 198 | 198 |

The [summary](evidence/fresh-1000.json) and [all exceptions](evidence/fresh-1000.csv) include wrong categories, additional marks and retakes. The prior [600-frame run](evidence/evaluation.json) has a separate [exception log](evidence/errors.csv). The sets are not combined. The simulator cannot capture all workshop variation. Neither the raw rate nor a network output should be presented as the probability of a correct real-world inspection.

## Model

The engine estimates the contrast of ink against the ground, locates straight and staggered lattices, aligns candidate impressions and forms a robust median within a single image. A row-based second fit can correct a weak initial alignment. Each candidate contributes 25 numerical features such as relative mass, contrast, correlation, missing or additional structure, local discrepancies and deviations from the group. The UI compares against an actual, typical impression. The difference map uses the aligned median.

A 25 → 32 → 16 → 5 multilayer perceptron has two ReLU hidden layers. NumPy training uses Adam, weighted cross-entropy, image-level splits and validation loss for epoch selection. Inference uses signed 8-bit dense weights with a per-layer scale and floating-point multiplication. The complete [model JSON](../src/vision/model.json) is 3,367 bytes. Uncertain non-routine impressions can receive a generic difference label. Guards decline images with poor contrast, focus or grid agreement. Inspect [the classifier](../src/vision/inspect.ts) and [extraction gates](../src/vision/extract.ts) for exact thresholds.

[Training](../lab/train.py) used 3,200 artificial frames, of which 3,087 passed the feature extractor. There were 63,296 matched impressions, with 54,158 for training and 9,138 for validation. Seeds divisible by seven were reserved by whole photo. Adjacent impressions in a frame stay on the same side of the split. The class order for the [validation matrix](evidence/training.txt) is usual, missing, faint, partial, extra. Validation observations informed selection and are excluded from the headline result. Neither practice graphics, the generated illustration nor museum photographs entered training.

| File | SHA-256 |
|---|---|
| Engineered feature rows | `1b9ff4179d106d6e005a063c99f6ec456091771d2372800ebbb83ee4692fc90e` |
| Shipped classifier | `b1bec1535ab24733714b476a8a4032c3f4877ff8de982b269da8c294325523b6` |

## Tests using photographs

The [first four museum images](../lab/fixtures/README.md) were development pictures. Manually selected positions provided 48 sites at two levels of artificial attenuation. The [first run](evidence/transfer-initial.json) located 60 of 96 interventions, with 28 other marks and 18 retakes. The [revised geometry](evidence/transfer.json) located 94 of 96 with two other marks and no retakes. Both misses were at the same site in image 1952.192. The runs share pictures and positions. These are engineering checks with artificial edits.

After freezing the app, three [additional textile photographs](../lab/challenge/README.md) provided 72 manually identified positions. The phone algorithm returned a distinct repeat centre near 70 of those positions. A second set of wider crops included a very dense pattern and an out-of-scope chevron, both of which led to retakes. See the [complete alignment report](evidence/challenge.json). There is no independent label saying any historical impression is defective or acceptable.

## Reproduction

From a checkout with the locked dependencies installed, run `npm run verify:evidence`. This reruns the geometry probes, attenuation test and both final simulation batches. To regenerate one batch alone, use `npm run evaluate -- 1000 519000`. The reporting script writes `.work/evaluation.json` and `.work/errors.csv`. It also prints host timing, which should never be quoted as handset performance.

Training preceded the irregular-row refinements. For exact model reproduction, start with the historical design of the feature extractor in commit `98fde86`. The full private kit includes a Git bundle. Clone it in a fresh directory if needed using `git clone -b main output/ButiLens-history.bundle ButiLens-review`. Inside that checkout, use the following sequence.

~~~sh
npm ci
python3 -m venv .venv
.venv/bin/python -m pip install -r lab/requirements.txt
mkdir -p .work/training-snapshot
git archive 98fde86 | tar -xf - -C .work/training-snapshot
cd .work/training-snapshot
node --import tsx lab/features.ts
../../.venv/bin/python lab/train.py
cmp src/vision/model.json ../../src/vision/model.json
~~~

The training snapshot resolves the parent project's Node dependencies. A rerun with Python 3.12.16, NumPy 2.3.5 and Node 22.23.2 on the original host reproduced both checksums. For experiments with today's extractor, use an isolated copy and expect a different set of feature rows. Training writes a model file. Keep the original results separate.

## User experience checks

- 16 tests of the engine and pixel rendering, including corner edits, a stripe rejection and prior staggered-grid failures.
- 14 offline browser tests across mobile and desktop sizes, including editing, review, language changes, photo import, crop, JPEG export, local persistence, deletion and loss of worker support.
- [300 single-edit checks](evidence/rehearsal.json) in Chromium. All 25 locations × four edits × three deterministic practice patterns. Each produced the intended location and category with no other flag. This checks the demonstration workflow.
- Prototype checks in Chromium, Firefox and WebKit, including offline decisions and saving a custom inspection after the demo loaded.
- Android 14 virtual device with airplane mode enabled and a simulated rear camera. Capture, sensor guidance, photo picker, crop, Hindi UI, persistence and JPEG export were exercised. Synthetic samples and historical crops establish neither workshop utility nor physical phone speed.

## Next measurements

On an actual phone measure cold and warm scan latency, camera reliability, a repeated-scan thermal and battery trace and any permission or speech failures. Keep the model and conditions fixed. A workshop study should compare assisted and manual checks on the same panels against independent location decisions. The kit includes a blank paired worksheet for that purpose.
