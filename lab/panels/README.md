# Transfer to a second region

These 14 JPEGs are two non-overlapping crops each from seven CC0 photographs from the Cleveland Museum of Art, purchase from the J. H. Wade Fund. No object has a defect label. The museum has no affiliation with this project.

| Source record and public-domain image | Subject |
|---|---|
| [1925.677](https://www.clevelandart.org/art/1925.677) · [JPEG](https://openaccess-cdn.clevelandart.org/1925.677/1925.677_print.jpg) | Fragment of Draped Apparel |
| [1925.678](https://www.clevelandart.org/art/1925.678) · [JPEG](https://openaccess-cdn.clevelandart.org/1925.678/1925.678_print.jpg) | Fragment, Rajasthan |
| [1929.76](https://www.clevelandart.org/art/1929.76) · [JPEG](https://openaccess-cdn.clevelandart.org/1929.76/1929.76_print.jpg) | Fragment of a Turban Cloth |
| [1952.191](https://www.clevelandart.org/art/1952.191) · [JPEG](https://openaccess-cdn.clevelandart.org/1952.191/1952.191_print.jpg) | Fragment, dyed muslin |
| [1952.192](https://www.clevelandart.org/art/1952.192) · [JPEG](https://openaccess-cdn.clevelandart.org/1952.192/1952.192_print.jpg) | Fragment, Rajasthan or Northern Deccan |
| [1952.197](https://www.clevelandart.org/art/1952.197) · [JPEG](https://openaccess-cdn.clevelandart.org/1952.197/1952.197_print.jpg) | Gold leaf on muslin |
| [1952.194](https://www.clevelandart.org/art/1952.194) · [JPEG](https://openaccess-cdn.clevelandart.org/1952.194/1952.194_print.jpg) | Chevron design, a negative control |

The rectangles in [panel-pairs.ts](../panel-pairs.ts) are left, top, width, height on the original print files. They were selected by visual inspection of a contact sheet before measuring a comparison. These include difficult cases, too few prints and dense designs. The very sparse dark cotton used in the original single-section experiment was omitted because a second complete region was unavailable.

Each first crop is compared to every second crop. This exercises 7 same-object and 42 different-object pairs. The same seven objects recur throughout, so these 49 tests are not statistically independent. They also share lighting and viewpoint within a photo. They are development diagnostics for matching only. Use this command to regenerate the report from the cached crops.

```sh
node --import tsx lab/panel-pairs.ts
```

To recreate the crops from the original images, place the source files in `.research/full/` as `<accession>.jpg` and add `--prepare`. The program makes sRGB JPEGs up to 720 px at quality 90. See the [museum's open access policy](https://www.clevelandart.org/open-access).
