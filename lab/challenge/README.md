# Additional alignment checks

The application, model and pixel thresholds were unchanged after this test. Four public-domain Cleveland Museum of Art photographs were selected from the museum’s [CC0 collection query](https://openaccess-api.clevelandart.org/api/artworks/?q=block%20printed&culture=India&has_image=1&cc0=1&limit=80) after reviewing thumbnails. The [museum policy](https://www.clevelandart.org/open-access) describes unrestricted use of images designated CC0. All four objects were purchased through the J. H. Wade Fund. The museum does not sponsor the project.

| Accession | Subject | Source | Tighter crop | Wider crop |
|---|---|---|---|---|
| [1929.76](https://www.clevelandart.org/art/1929.76) | Fragment of a Turban Cloth, 1800 | [Print file](https://openaccess-cdn.clevelandart.org/1929.76/1929.76_print.jpg) | 681, 1539, 415, 322 | 464, 1275, 850, 850 |
| [1952.191](https://www.clevelandart.org/art/1952.191) | Fragment, 1800s, dyed muslin | [Print file](https://openaccess-cdn.clevelandart.org/1952.191/1952.191_print.jpg) | 624, 1499, 465, 401 | 451, 1295, 810, 810 |
| [1952.197](https://www.clevelandart.org/art/1952.197) | Fragment, 1800s, gold leaf on muslin | [Print file](https://openaccess-cdn.clevelandart.org/1952.197/1952.197_print.jpg) | 1230, 387, 940, 880 | 1110, 237, 1180, 1180 |
| [1952.194](https://www.clevelandart.org/art/1952.194) | Fragment, 1500s–1600s, chevron design | [Print file](https://openaccess-cdn.clevelandart.org/1952.194/1952.194_print.jpg) | No spaced motif landmarks | 162, 1300, 800, 800 |

Coordinates are left, top, width and height in original image pixels. Every crop is centred, fitted within 768 × 768 pixels without enlargement, converted to sRGB JPEG at quality 92 and stored here to make the test repeatable.

The three tighter `probe` crops each have 24 interior reference positions. Codex marked them by visually inspecting 510-pixel-wide views before running the software. A unique predicted centre counts once if its distance from a selected point is at most 18 pixels at that scale. These are approximate geometric landmarks. The three crops have 24/24, 22/24 and 24/24 matches respectively. They do not constitute a complete map of each image. Unmatched predictions have no ground truth.

The four wider `field` crops test difficult framing. The tool asked for retakes on the densely repeated turban cloth and the chevrons. The other two produced 118 and 78 candidate centres. No quality labels exist for any of these photos. Apart from the geometric test, the number of returned marks has no independent interpretation. No image from this folder enters model training or the headline simulation.
