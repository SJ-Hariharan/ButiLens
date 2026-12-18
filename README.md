# ButiLens

**What if the same petal is missing from every flower?** The prints agree with each other, so a single photograph can hide the problem. ButiLens lets a hand block printer approve a good section of cloth, compare the next one on the phone and keep a record of what to check before cutting or dispatch.

[Try the roll comparison](https://butilens.futuresardine8.chatgpt.site/round2/app/#roll) · [Use your own photo](https://butilens.futuresardine8.chatgpt.site/round2/app/) · [See the pitch](https://butilens.futuresardine8.chatgpt.site/round2/) · [Read the test results](docs/ROUND-2.md)

<p>
<img src="docs/screens/home.webp" alt="ButiLens camera and practice options" width="29%">
<img src="docs/screens/change.webp" alt="All 25 impressions show a missing flower tip, with no individual flags" width="29%">
<img src="docs/screens/intact.webp" alt="The comparison finds no repeated change on the intact panel" width="29%">
</p>

*Android 14 emulator in airplane mode, using the included synthetic prints.*

An original Productivity entry for the [iQOO Builders Cup](https://iqoobuilderscup.reskilll.com/). Development began on 13 December 2026 IST. [Credits and AI assistance](docs/CREDITS.md) cover the code, assets and evidence. No affiliations with the organisers or proposed workshops are implied.

## Try to prove it wrong

1. Open the [roll demo](https://butilens.futuresardine8.chatgpt.site/round2/app/#roll) on a phone. Choose **Approve reference**, leave **Worn tip** selected and choose **Compare panel**. The app should show 25 impressions missing the same detail, with zero individual warnings. Drag **Slide to compare** over the top petal.
2. Choose **Change sample**. Try **One skip**, then **Intact**. The former should raise one individual flag. Neither should report a panel-wide change. **Extra ink** should reverse the direction and **Other motif** should block the comparison. The code sees image pixels, with no access to the chosen scenario.
3. Pick **Hold panel**, add the position and a note, then **Save panel**. Switch to Hindi, save a PDF or inspect the local history. A hold must be reviewed and released before a roll can close. Practice records carry a separate label.
4. Test [two non-overlapping crops of a historical Indian textile](https://butilens.futuresardine8.chatgpt.site/round2/app/#museum). This exercises alignment using a real museum photograph. There are no labelled defects or artificial edits in these crops.

## Change a single print

Open the [Indigo swatch](https://butilens.futuresardine8.chatgpt.site/round2/app/#indigo). Tap **Clear edits**, select **Omit**, then touch any flower. Choose **Inspect swatch**. Does the highlighted position match your choice? Try a fade on a dark background, or inspect the unedited sample as a control. The single-photo logbook preserves the printer's decision separately from the model's suggestion. Export creates an annotated JPEG.

The [idea-round pitch](https://butilens.futuresardine8.chatgpt.site/) and its [original demo](https://butilens.futuresardine8.chatgpt.site/demo/#indigo) remain available separately. The [development notes](docs/ROUND-2.md) explain what changed since the first round.

## Inspect a real print

1. Choose a flat, evenly lit piece with one repeated motif, visible ground and fairly straight rows. Frame roughly four to eight repetitions across and down. Avoid borders, creases and glare.
2. On Android, open the rear camera. Grant permission to photograph only material you can use. Hold the handset parallel to the cloth. Optional auto capture waits for 750 ms of stable, level readings. Manual capture and the system file picker are also available.
3. Adjust the crop, inspect, then review every marked area against the typical print and the difference map. With an installed local voice, the app can read approximate positions in English or Hindi. Treat a retake as an unresolved inspection.
4. Check the whole panel by eye. For a whole roll, use **Compare a roll** and approve a known-good section. A change shared by every impression can look normal in a single image. Subtle hue shifts, touching designs, stripes, complex borders, perspective and incomplete edges are difficult. A clear screen cannot certify the print.

The APK has a Java Camera2 activity, motion guidance, haptics, Android file selection, local speech and a packaged Preact interface in a WebView. The browser edition uses the browser camera on a secure origin when permission is available. The downloaded HTML runs directly from disk for samples and photo import. The public site needs connectivity for its initial page load. An already loaded demo performs an inspection locally.

## Build

Use Node 22 LTS or a compatible modern Node, npm and the locked packages. Development used Node 22.23.2 on macOS arm64. The optional command-line Android build uses Bash, zip, JDK 17, SDK Platform 35 and Build Tools 35.0.0. No hosted inference service, API key, Gradle plugin or Maven package is required.

~~~sh
npm ci
npm run check
npm test
npm run build
npm run dev
~~~

The build writes `dist/index.html` and `dist/NOTICES.txt`. The development server binds to `http://127.0.0.1:4177/`. Stop the server with Ctrl+C before continuing. Only the app entry point is served.

### Android

Point `ANDROID_HOME` at your installed Android SDK. `ANDROID_SDK_ROOT` takes precedence if set. In the original workspace only, the build also recognises the project-local `.tools/sdk`. The SDK and any signing key are deliberately excluded from the source archive.

~~~sh
sdkmanager "platforms;android-35" "build-tools;35.0.0" "platform-tools"
npm run android
adb install -r dist/ButiLens.apk
~~~

This produces and verifies a development APK for Android 9 or later, targeting API 35. Use a current Android System WebView. The build script generates a new local development key in `build/android` when needed. A new key cannot update an APK signed with an earlier key. Export any needed local checks before uninstalling an older test build. Keep the development key private. Review release signing, access control, translations and physical-device compatibility before wider distribution.

### Verify

~~~sh
npx playwright install chromium
npm run test:e2e
npm run rehearse
npm run verify:evidence
npm run bench
~~~

The last command creates `dist/ButiLens-timing.html`, a private, portable browser test of the same `inspect` function. Copy the file to a phone with permission, open it locally and select Start 30 checks. It reports a separate first pass, a median, a nearest-rank 95th percentile and consistency against the three known samples. Export individual timings as CSV. These times exclude the camera, browser worker transport, storage and native UI. Keep official competition performance measurements separate.

Use `BUTI_BROWSER` to point to an installed compatible Chromium executable if needed. The offline tests use the built HTML at two viewport sizes. Rehearsal tries 300 single-position edits by interacting with the UI. The evidence check runs archival alignment, artificial attenuation, single-panel and paired simulations and compares the results to the files under `docs/evidence`. Allow several minutes. The simulation uses native canvas and JPEG libraries. Minor pixel differences are possible across architectures. Results for inspection are written to `.work`, outside the source tree tracked by Git.

The Android APK embeds the exact browser application as a local asset. To confirm this from the project root, run `unzip -p dist/ButiLens.apk assets/index.html | cmp - dist/index.html`. Read [model details and measurements](docs/EVIDENCE.md), [release checks](docs/BUILD-LOG.md), [photo sources](lab/fixtures/README.md), [additional alignment tests](lab/challenge/README.md) and [credits](docs/CREDITS.md).

### Round 2 demo materials

[Pitch deck](https://butilens.futuresardine8.chatgpt.site/round2/pitch.pdf) · [94-second Android demo](https://butilens.futuresardine8.chatgpt.site/round2/demo.mp4) · [Camera test sheets](https://butilens.futuresardine8.chatgpt.site/round2/sheets.pdf) · [Example report](https://butilens.futuresardine8.chatgpt.site/round2/report.pdf)

To exercise the photo picker, print the six camera sheets or display them on another device. On the app home screen choose **Compare a roll**, enter a name and crop to the square on sheet A. Inspect it and approve the reference. Choose **Next panel** for B. Try C through F to check the isolated skip, the intact control, excess ink and a different motif. If the print grid cannot be found, adjust the light, the angle or the crop. Printed paper and real cloth can behave differently.

The working prototype builds from this repository alone. The judge page uses the separately published presentation files and recording. For a rebuild, run `npm run build`. To regenerate the actual print crops, use `node scripts/pitch-samples.mjs` with Chromium installed. Put the presentation and demo files from the entry kit under `output/pdf` and `output/round2` as listed in `scripts/round2.mjs`. Run `node scripts/round2.mjs`. Serve `sites/butilens/dist` locally and visit `/round2/`. The script leaves the earlier pitch and demo untouched.

### Rebuild the idea-round pitch locally

Packaging the pitch additionally needs FFmpeg and the reviewed PDF, MP4 and transcript. If working from the source ZIP, copy `output/pdf/ButiLens-pitch.pdf` and the two files in `output/demo` from the entry kit into those paths under this project. Run `npm run build` and `npm run pitch`. Serve only `sites/butilens/dist` to preview it. The script builds an allowlist of hosted assets. To reproduce the original Round 1 demo exactly, build revision `c621cea` in a separate checkout.

## How it works

| Component | Role |
|---|---|
| `src/vision/field.ts` | Estimate local ground, ink contrast, focus and whether the cloth is light or dark. |
| `correlation.ts`, `grid.ts` and `rows.ts` | Find repeat distances by 2-D autocorrelation, resolve stagger and revisit irregularly spaced rows when needed. |
| `compare.ts` | Align individual impressions against a median reference. Build feature vectors and a signed difference map. |
| `inspect.ts` and `model.json` | Classify each 25-value vector with a small neural network and choose an actual typical impression for the visual comparison. |
| `src/vision/roll.ts` | Register median profiles across two sections and verify a concentrated change against individual prints. |
| `src/app/roll-store.ts` and `roll-pdf.ts` | Keep roll decisions and photos together, guard against stale tabs and export a bilingual PDF. |
| `src/worker.ts` and `src/app/session.ts` | Run the common engine on image pixels. If worker startup is blocked, use the same model locally in the page. Store checks in IndexedDB. |
| `android/app/src/main` | Native capture, sensors, permission handling, local voice selection and explicit export. |
| `lab` | Reproducible synthetic data, training, controlled evaluation and historical textile checks. |

## Evidence boundary

The [2,800 paired comparisons](docs/evidence/roll-final.csv) reuse 400 fresh simulated designs across seven conditions. The comparison got the direction right in **784/800 larger** and **698/800 smaller** shared changes. It generated zero shared alerts on the 800 stable and one-off controls, including six retakes. One of 400 unrelated designs raised a false repeat alarm. Small missing details were the most frequent miss. [Full counts and limits](docs/ROUND-2.md) include disagreements, uncertain results and retakes.

In 1,000 new simulator frames the frozen pipeline located 1,092 of 1,100 injected changes, with four other flags and seven retakes. All eight missed targets count against the total. The test uses new seeds and a reserved motif family from the same simulator. No real defect labels or time savings have been measured. The Android checks used an Android 14 emulator with a virtual camera. No physical iQOO 16 measurements are claimed.

## Data handling

The APK requests camera access only. It blocks WebView network loading and does not request internet access. Speech requires an installed local voice. The app scales images for analysis. Saving retains the scaled image, thumbnail, findings, decisions, timestamp and optional batch label on that device. No account or cross-device sync exists. A JPEG or PDF export is a separate copy outside the app. Delete it separately when necessary. Local records are accessible to anyone using the same app profile. Use non-identifying codes on a shared phone.

The public host necessarily handles page requests. The app's analysis path makes no HTTP request for a photo or prediction. Use the local file or APK if the device is offline. Removing app data or clearing browser storage can remove saved records.
