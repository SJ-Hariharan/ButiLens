# Credits, data and prior work

## Project creation

OpenAI Codex generated the concept and track recommendation, wrote and ran the source code, produced test cases and draft submission text, and prepared the presentation and walkthrough. The team must review everything it submits and describe its own contributions accurately. The executable classifier was trained locally on generated examples. The app has no hosted AI service dependency.

The [cover image](../design/printing-block.png) was created in the built-in OpenAI ImageGen tool using [this prompt](../design/printing-block.prompt.txt). It is an illustration. It depicts no real workshop participation. The practice samples, icon and rosette are original drawings generated from code. The video is a captioned screen capture of an Android emulator with synthetic input. The Round 2 walkthrough uses an original synthesized instrumental track. It shortens waiting times and labels the emulator and synthetic inputs. All public photos of historical fabric have separate source credits. No organiser or museum endorsement is implied.

## Problem and prior art

- The [Hand Block Printing Artisan qualification file, p. 27](https://nqr.gov.in/qualification/file/QF-Hand%20Block%20Printing%20Artisan.pdf#page=27) documents visual quality checks including faded and smudged impressions and defect recording. This establishes the task. It offers no evidence for the prototype’s performance.
- The [Sanganer Hand Block Printing GI registry](https://search.ipindia.gov.in/GIRPublicSearch/Application/Details/147) provides context for the proposed pilot location. No participating workshop has been confirmed.
- [Fabric Defect Detection Based on Pattern Template Correction](https://doi.org/10.1155/2018/3709821) and [Texsight](https://play.google.com/store/apps/details?hl=en-US&id=com.texsight) illustrate existing approaches to textile inspection. The proposed contribution is the combination of a handheld, one-photo reference, learned local comparisons and a bilingual decision workflow for individual hand-printed motifs. There is no priority or patent claim.

## Photographs

The Cleveland Museum of Art, purchase from the J. H. Wade Fund. Public-domain images under the museum’s CC0 Open Access programme. The [development crops](../lab/fixtures/README.md), [later checks](../lab/challenge/README.md) and [panel pairs](../lab/panels/README.md) include source records and crop coordinates. The app includes [Fragment, 1925.678](https://www.clevelandart.org/art/1925.678) for a single-section scan and two non-overlapping areas of [Fragment, 1952.192](https://www.clevelandart.org/art/1952.192) for an on-device comparison. No image has ground-truth quality grades.

## Runtime materials

| Component | Licence | Use |
|---|---|---|
| Preact 11.3.0 | MIT | App UI |
| Lucide Preact 1.91.0 | ISC | Interface icons |
| DM Sans 5.3.1 and Fraunces 5.3.2 via Fontsource | SIL OFL 1.1 | Latin UI and pitch fonts |
| Noto Sans Devanagari 5.3.2 via Fontsource | SIL OFL 1.1 | Hindi UI |

The build copies each package’s licence verbatim into the app’s Credits and licenses view and `dist/NOTICES.txt`. The public site provides the [same notices](https://butilens.futuresardine8.chatgpt.site/assets/credits.txt). The native shell uses Android platform APIs and system services.

Development used TypeScript, esbuild, tsx, Sharp, @napi-rs/canvas, NumPy and Playwright, along with the Android SDK, JDK, FFmpeg and local document creation tools. Versioned Node packages are in `package-lock.json` and NumPy is pinned in `lab/requirements.txt`. Build tools, browser binaries and SDK images are not redistributed in the kit.

## Competition

[Programme and scoring](https://iqoobuilderscup.reskilll.com/) · [Terms](https://iqoobuilderscup.reskilll.com/terms/) · [Official submission portal](https://iqoobuilderscup.reskilll.com/portal/). Reviewed 13 December 2026 IST. The signed-in portal and any later official instructions control the actual entry.
