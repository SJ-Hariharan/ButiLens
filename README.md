# ButiLens

A second look at hand block prints, while the cloth is still on the table.

[Public pitch](https://butilens.futuresardine8.chatgpt.site/) · [Eight-slide PDF](https://butilens.futuresardine8.chatgpt.site/pitch.pdf) · [Try the editable print](https://butilens.futuresardine8.chatgpt.site/demo/#indigo) · [Watch the Android walkthrough](https://butilens.futuresardine8.chatgpt.site/#film)

This is an original idea-round experiment for the [iQOO Builders Cup](https://iqoobuilderscup.reskilll.com/) in the Productivity track. Development began on 13 December 2026 IST. It uses OpenAI Codex assistance. There is no claimed affiliation with iQOO, Reskilll or the workshops proposed for testing.

## See it work in under a minute

Open the [Indigo swatch](https://butilens.futuresardine8.chatgpt.site/demo/#indigo). Tap **Clear edits**, tap **Omit**, then touch a flower of your choice. Select **Inspect swatch**. The detector gets the rendered pixels and dimensions alone. It should mark the position you chose. Tap **Compare** to see where the impression differs. Then return to the editor, clear the edits and inspect the unchanged print.

The default Indigo example has two changes. Look at the fourth print in the second row and the second print in the fourth row. Try the light and dark samples. A practitioner can keep an intentional difference, flag it for another look, or flag an overlooked repeat. The logbook preserves the photo and the decision separately from the model's suggestion. Export creates an annotated JPEG.

## Inspect a real print

1. Choose a flat, evenly lit piece with one repeated motif, visible ground and fairly straight rows. Frame roughly four to eight repetitions across and down. Avoid borders, creases and glare.
2. On Android, open the rear camera. Grant permission to photograph only material you can use. Hold the handset parallel to the cloth. Optional auto capture waits for 750 ms of stable, level readings. Manual capture and the system file picker are also available.
3. Adjust the crop, inspect, then review every marked area against the typical print and the difference map. With an installed local voice, the app can read approximate positions in English or Hindi. Treat a retake as an unresolved inspection.
4. Check the whole panel by eye. A repeated mistake across the entire section can look normal. Subtle hue shifts, touching designs, stripes, complex borders, perspective and incomplete edges are difficult. A clear screen cannot certify the print.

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

Use `BUTI_BROWSER` to point to an installed compatible Chromium executable if needed. The offline tests use the built HTML at two viewport sizes. Rehearsal tries 300 single-position edits by interacting with the UI. The evidence check runs the archival alignment, artificial attenuation and two simulation batches and compares the results to the files under `docs/evidence`. Allow several minutes. The simulation uses native canvas and JPEG libraries. Minor pixel differences are possible across architectures. Results for inspection are written to `.work`, outside the source tree tracked by Git.

The Android APK embeds the exact browser application as a local asset. To confirm this from the project root, run `unzip -p dist/ButiLens.apk assets/index.html | cmp - dist/index.html`. Read [model details and measurements](docs/EVIDENCE.md), [release checks](docs/BUILD-LOG.md), [photo sources](lab/fixtures/README.md), [additional alignment tests](lab/challenge/README.md) and [credits](docs/CREDITS.md).

### Rebuild the pitch locally

Packaging the pitch additionally needs FFmpeg and the reviewed PDF, MP4 and transcript. If working from the source ZIP, copy `output/pdf/ButiLens-pitch.pdf` and the two files in `output/demo` from the entry kit into those paths under this project. Run `npm run build` and `npm run pitch`. Serve only `sites/butilens/dist` to preview it. The script builds an allowlist of hosted assets. The APK, source archive, history, keys and private submission tools stay separate.

## How it works

| Component | Role |
|---|---|
| `src/vision/field.ts` | Estimate local ground, ink contrast, focus and whether the cloth is light or dark. |
| `correlation.ts`, `grid.ts` and `rows.ts` | Find repeat distances by 2-D autocorrelation, resolve stagger and revisit irregularly spaced rows when needed. |
| `compare.ts` | Align individual impressions against a median reference. Build feature vectors and a signed difference map. |
| `inspect.ts` and `model.json` | Classify each 25-value vector with a small neural network and choose an actual typical impression for the visual comparison. |
| `src/worker.ts` and `src/app/session.ts` | Run the common engine on image pixels. If worker startup is blocked, use the same model locally in the page. Store checks in IndexedDB. |
| `android/app/src/main` | Native capture, sensors, permission handling, local voice selection and explicit export. |
| `lab` | Reproducible synthetic data, training, controlled evaluation and historical textile checks. |

## Evidence boundary

In 1,000 new simulator frames the frozen pipeline located 1,092 of 1,100 injected changes, with four other flags and seven retakes. All eight missed targets count against the total. The test uses new seeds and a reserved motif family from the same simulator. No real defect labels or time savings have been measured. The Android checks used an Android 14 emulator with a virtual camera. No physical iQOO 16 measurements are claimed.

## Data handling

The APK requests camera access only. It blocks WebView network loading and does not request internet access. Speech requires an installed local voice. The app scales images for analysis. Saving retains the scaled image, thumbnail, findings, decisions, timestamp and optional batch label on that device. No account or cross-device sync exists. A JPEG export is a separate copy outside the logbook. Delete it separately when necessary. Local records are accessible to anyone using the same app profile. Use non-identifying codes on a shared phone.

The public host necessarily handles page requests. The app's analysis path makes no HTTP request for a photo or prediction. Use the local file or APK if the device is offline. Removing app data or clearing browser storage can remove saved records.
