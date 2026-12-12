# Independent alignment checks

Each JPEG is a crop of a public-domain Indian textile photographed by the Cleveland Museum of Art, used under its CC0 open access designation. The museum is not affiliated with this project. The accession-specific museum records are linked below.

| Accession | Object | Source JPEG |
|---|---|---|
| [1925.677](https://www.clevelandart.org/art/1925.677) | Fragment of Draped Apparel, late 1700s or early 1800s | [Print image](https://openaccess-cdn.clevelandart.org/1925.677/1925.677_print.jpg) |
| [1925.678](https://www.clevelandart.org/art/1925.678) | Fragment, Rajasthan, 1800s | [Print image](https://openaccess-cdn.clevelandart.org/1925.678/1925.678_print.jpg) |
| [1925.685](https://www.clevelandart.org/art/1925.685) | Fragment, dark blue cotton, 1800s | [Print image](https://openaccess-cdn.clevelandart.org/1925.685/1925.685_print.jpg) |
| [1952.192](https://www.clevelandart.org/art/1952.192) | Fragment, Rajasthan or Northern Deccan, 1700s | [Print image](https://openaccess-cdn.clevelandart.org/1952.192/1952.192_print.jpg) |

All four works were acquired through the J. H. Wade Fund. The public [museum API](https://openaccess-api.clevelandart.org/api/artworks/?q=block%20printed&culture=India&has_image=1&cc0=1&limit=80) identifies these images as CC0.

Coordinates in `lab/fixtures.ts` are the left edge, top edge, width and height in pixels of each source image. The crops are fitted within 768 by 768 without enlarging, then encoded as JPEG at quality 92. This simulates selecting an interior section without the backing, borders or an unrelated pattern. The images carry no defect labels. They were used to debug lattice alignment, never to train the classifier or calculate its defect detection scores.
