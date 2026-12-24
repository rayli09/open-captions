70 calls and settings, 63 of them used by 105 pages: 70 proven. 105 pages use none that is refused outright; their values, and what they do besides drawing on a canvas, are not looked at here.

| canvas call or setting | pages | state | what of it | tests of its values |
|---|---|---|---|---|
| fillStyle | 90 | proven | form: 11 of them: hex, rgb, hsl, hwb, lab, lch, oklab, oklch, color, color-mix, name | 11 same |
| font | 83 | proven | family: 20 of them: Helvetica, Helvetica Neue, Avenir Next, STIX Two Text, Georgia, Superclarendon, Futura, Times New Roman, Gill Sans, Bodoni 72, Hoefler Text, Charter, Baskerville, Didot, Rockwell, Iowan Old Style, Optima, Cochin, Arial, Menlo; weight: 9 of them: 100, 200, 300, 400, 500, 600, 700, 800, 900; slant: upright, italic; weight of italics: 100, 200, 400; size: 0.01 to 2,200 | 43 same, 3 refused, as it should be |
| fillText | 80 | proven | size: 0.01 to 2,200; matrix: plain, uneven, mirrored, turned, skewed; reach: 0 to 16,000; letters: 114 letters and signs; mixing: 15 of them: source-over, destination-out, source-atop, destination-over, lighter, xor, multiply, screen, overlay, darken, lighten, hard-light, soft-light, difference, exclusion | 50 same, 3 refused, as it should be |
| fillRect | 70 | proven | width: 0 to 16,384; height: 0 to 16,384; matrix: plain, uneven, mirrored, turned, skewed | 27 same, 2 refused, as it should be |
| beginPath | 67 | proven | any value | 1 same |
| fill | 65 | proven | rule: nonzero, evenodd; reach: 0 to 27,000,000.0 | 12 same, 3 refused, as it should be |
| measureText | 62 | proven | any value | 1 same |
| lineWidth | 58 | proven | pixels: 0.05 to 300 | 9 same, 1 refused, as it should be |
| strokeStyle | 56 | proven | form: 11 of them: hex, rgb, hsl, hwb, lab, lch, oklab, oklch, color, color-mix, name | 10 edges, 1 same |
| restore | 55 | proven | any value | 1 same |
| save | 55 | proven | depth: 1 to 40 | 9 same, 1 refused, as it should be |
| stroke | 54 | proven | width round one rectangle, circle or line: 0.3 to 40; width along a curve: 0.3 to 300; radius of a circle's line: 1.5 to 2,000; matrix round one rectangle, circle or line: plain, uneven, mirrored, turned; reach: 0 to 100,000.0; matrix: plain, uneven, mirrored, turned, skewed | 45 same, 2 edges, 11 refused, as it should be |
| lineTo | 53 | proven | any value | 1 same |
| clearRect | 51 | proven | width: 0 to 16,384; height: 0 to 16,384; matrix: plain, uneven, mirrored | 25 same, 3 refused, as it should be |
| moveTo | 51 | proven | any value | 1 same |
| textAlign | 51 | proven | value: start, left, center, right, end | 5 same |
| translate | 51 | proven | any value | 1 same |
| scale | 48 | proven | factor: 1e-05 to 5,000 | 9 same, 1 refused, as it should be |
| globalAlpha | 44 | proven | value: 0 to 1 | 10 same |
| letterSpacing | 43 | proven | em: -0.2 to 1 | 10 same, 1 refused, as it should be |
| lineCap | 41 | proven | value: butt, round, square | 3 same |
| arc | 39 | proven | radius: 0 to 13,000,000.0; turn: 0.05 to 7; matrix: plain, uneven, mirrored, turned, skewed | 22 same, 1 refused, as it should be, 2 edges |
| drawImage | 39 | proven | size: as it is, scaled or turned; place: whole pixels, part pixels; width: 1 to 16,384; height: 1 to 16,384; mixing: 20 of them: source-over, destination-out, destination-in, source-in, source-atop, destination-over, lighter, xor, copy, source-out, destination-atop, multiply, screen, overlay, darken, lighten, hard-light, soft-light, difference, exclusion | 44 same, 2 refused, as it should be |
| setTransform | 37 | proven | any value | 1 same |
| textBaseline | 37 | proven | value: alphabetic, top, middle, bottom, hanging, ideographic | 6 same |
| globalCompositeOperation | 36 | proven | value: 20 of them: source-over, destination-out, destination-in, source-in, source-atop, destination-over, lighter, xor, copy, source-out, destination-atop, multiply, screen, overlay, darken, lighten, hard-light, soft-light, difference, exclusion | 20 same |
| rotate | 36 | proven | any value | 1 same |
| filter | 35 | proven | blur: 0.1 to 200; shadow's blur: 0 to 30 | 19 same, 2 refused, as it should be |
| lineJoin | 35 | proven | value: miter, round, bevel | 3 same |
| clip | 34 | proven | rule: nonzero, evenodd; reach: 0 to 27,000,000.0; not rectangles: 0 to 4 | 22 same, 3 refused, as it should be |
| closePath | 29 | proven | any value | 1 same |
| rect | 24 | proven | any value | 1 same |
| createLinearGradient | 20 | proven | stops: 1 to 12 | 6 edges, 1 same, 1 refused, as it should be |
| quadraticCurveTo | 20 | proven | size: 5 to 4,000 | 9 same, 1 refused, as it should be |
| roundRect | 20 | proven | width: 0.05 to 4,000; height: 0.05 to 4,000; corner: 0 to 2,000; matrix: plain, uneven, mirrored, turned, skewed | 34 same, 4 refused, as it should be |
| ellipse | 19 | proven | radius: 0.06 to 4,000; smaller radius: 0.02 to 4,000; turn: 0.05 to 7; matrix: plain, uneven, mirrored, turned, skewed | 31 same, 1 edges, 2 refused, as it should be |
| getImageData | 18 | proven | width: 1 to 16,384; height: 1 to 16,384 | 20 same, 2 refused, as it should be |
| createRadialGradient | 17 | proven | stops: 1 to 12 | 7 same, 1 refused, as it should be |
| shadowBlur | 17 | proven | value: 0 to 60 | 10 same, 1 refused, as it should be |
| shadowColor | 17 | proven | any value | 1 same |
| shadowOffsetY | 13 | proven | any value | 1 same |
| putImageData | 12 | proven | any value | 1 same |
| bezierCurveTo | 11 | proven | size: 5 to 4,000 | 6 same, 3 edges, 1 refused, as it should be |
| strokeRect | 11 | proven | width: 0.6 to 16,384; height: 0.6 to 16,384; matrix: plain, uneven, mirrored, turned | 24 same, 3 refused, as it should be |
| setLineDash | 10 | proven | count: 2 to 16; width round a circle: 6 to 26 | 17 edges, 2 refused, as it should be |
| strokeText | 9 | proven | size: 0.5 to 2,200; matrix: plain, mirrored, uneven; reach: 0 to 16,000; mixing: 15 of them: source-over, destination-out, source-atop, destination-over, lighter, xor, multiply, screen, overlay, darken, lighten, hard-light, soft-light, difference, exclusion | 36 same, 2 refused, as it should be, 1 edges |
| createImageData | 8 | proven | any value | 1 same |
| resetTransform | 6 | proven | any value | 1 same |
| shadowOffsetX | 6 | proven | any value | 1 same |
| createPattern | 5 | proven | repeats: repeat, repeat-x, repeat-y, no-repeat | 4 same |
| reset | 5 | proven | any value | 1 same |
| transform | 4 | proven | any value | 1 same |
| imageSmoothingQuality | 3 | proven | any value | 1 same |
| wordSpacing | 3 | proven | any value | 1 same |
| fontKerning | 2 | proven | value: none, normal | 2 same |
| fontStretch | 2 | proven | any value | 1 same |
| getTransform | 2 | proven | any value | 1 same |
| imageSmoothingEnabled | 2 | proven | any value | 1 edges |
| createConicGradient | 1 | proven | stops: 1 to 12 | 7 same, 1 refused, as it should be |
| direction | 1 | proven | value: rtl | 1 same |
| fontVariantCaps | 1 | proven | value: small-caps, all-small-caps | 2 same |
| isPointInPath | 1 | proven | any value | 1 same |
| lineDashOffset | 1 | proven | value: -1,000 to 1,000 | 9 edges, 1 refused, as it should be |
| Path2D | 0 | proven | any value | 1 same |
| arcTo | 0 | proven | any value | 1 same |
| canvas | 0 | proven | width: 1 to 16,384; height: 1 to 16,384 | 20 same, 2 refused, as it should be |
| isPointInStroke | 0 | proven | any value | 1 same |
| lang | 0 | proven | value: en, en-GB, de, fr | 4 same, 1 refused, as it should be |
| miterLimit | 0 | proven | value: 1 to 20 | 8 same, 1 refused, as it should be |
| textRendering | 0 | proven | value: optimizeSpeed, optimizeLegibility | 2 same |
