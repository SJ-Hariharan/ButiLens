# ButiLens build log

## 13 December 2026 IST · idea round

This workspace started empty during the Cup. The team used OpenAI Codex for research, design, implementation, testing, and writing. The design folder contains a generated editorial image and its prompt. It is illustrative and excluded from accuracy tests. The entry does not claim organizer endorsement, artisan interviews, field performance or competition device measurements.

The first experiment asks whether one photograph can supply its own reference for a section of hand block print. Keep the scope to flat, separated repeating motifs. Compare an unusual print to other impressions on that particular cloth. A craftsperson should have the last word. The prototype must be able to decline a photo it cannot interpret.

- Checked the organizer's terms, scorecard and submission form. Registration and idea submission close on 15 December at 23:59 IST.
- Selected Productivity. Defined pilot checks for omission, uneven ink, and extra marks on regular repeats.
- Installed a project-local Android 35 build toolchain and Android 14 virtual device image.
- The initial technical experiment and submission are distinct from the mentored prototype round, 16–20 December, and any on-site work. Retain the true development history across stages and follow the organizer's stage instructions.

### Image analysis experiment

- Built a two-dimensional autocorrelation grid finder, staggered-row correction, aligned median reference and a neural classifier. Its weights are stored as signed 8-bit values. Inference uses floating-point arithmetic.
- Initial trial on 200 synthetic images located 215 of 220 inserted changes with six extra flags. Three errors traced to choosing the wrong equivalent grid on a half-drop print. Added a boundary ink check and regression tests.
- A development stress test (seeds 73000–73599) initially produced 294 false flags, predominantly from shadows. A local ground correction and new training examples reduced that to four. A real archival textile with inconsistent spacing still produced misleading marks, so the disagreement gate was strengthened.
- Trained on 3,200 generated frames before frame rejection and image-level validation split. Saved a fresh 600-frame simulation (seeds 91300–91899) and its failures in docs/evidence. It uses the same rendering pipeline and a reserved curved motif family. These measurements do not establish real-world accuracy.
- Four archival photo crops were used to inspect grid alignment. They are independent of the synthetic training images and have no defect labels. See lab/fixtures for credits.
