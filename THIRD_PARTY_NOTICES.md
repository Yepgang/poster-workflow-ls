# Third-party notices

This repository vendors a few libraries so it can render offline without `npm install`.
Each component remains under its own license.

## Libraries (render/vendor)

| Component | Use | License | Upstream |
|---|---|---|---|
| Mustache.js | HTML templating | MIT | https://github.com/janl/mustache.js |
| js-yaml | YAML parsing | MIT | https://github.com/nodeca/js-yaml |
| qrcode-generator | QR generation | MIT | https://github.com/kazuhikoarase/qrcode-generator |
| jsQR | QR decode/verification | Apache-2.0 | https://github.com/cozmo/jsQR |
| pngjs | PNG read/write | MIT | https://github.com/pngjs/pngjs |
| jpeg-js (encoder part) | PNG → JPEG for delivery pack | BSD-style | https://github.com/eugeneware/jpeg-js |

License texts are under `render/vendor/licenses/` and `render/vendor/LICENSE-jpeg-js.txt`.

Notes:

- `render/vendor/pngjs.js` is the browserified distribution; it may embed other permissively licensed dependencies. Keep the original file headers when updating.
- `render/vendor/qrcode.js` includes its own MIT header and copyright notice.
- `render/vendor/jpeg-js-encoder.js` keeps the original Adobe/author copyright headers; see its license text.

## Fonts (assets/fonts)

| Font | License | Source |
|---|---|---|
| Noto Sans SC | SIL Open Font License 1.1 | `@fontsource/noto-sans-sc` 5.3.2 |
| Noto Serif SC | SIL Open Font License 1.1 | `@fontsource/noto-serif-sc` 5.3.2 |
| ZCOOL KuaiLe | SIL Open Font License 1.1 | `@fontsource/zcool-kuaile` 5.3.1 |

License texts are under `assets/fonts/licenses/`. The fonts are bundled as woff2 subsets; see `assets/fonts/README.md` for usage and source links.

## Brand assets

The 收钱吧 logo (`assets/logo/shouqianba.svg`), product photographs (`assets/images/products/`) and any 收钱吧-branded poster outputs are brand assets, not third-party open-source assets. They are included for the company's internal poster workflow. Do not redistribute them as open-source assets or use them outside the company without permission.

## Reference material

`assets/references/` is intentionally ignored by Git. It may contain local reference crops or page screenshots used for internal direction research. These files are not part of the shared repository; confirm rights before using or redistributing any of them.
