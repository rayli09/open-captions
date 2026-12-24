70 calls and settings, 63 of them used by 100 pages: 42 proven, 28 refused. 29 pages use none that is refused outright; their values, and what they do besides drawing on a canvas, are not looked at here.

| canvas call or setting | pages | state | what of it | tests of its values |
|---|---|---|---|---|
| fillStyle | 86 | proven | form: hex, rgb, name | 3 same, 1 refused, as it should be |
| font | 77 | proven | family: 20 of them: Helvetica, Helvetica Neue, Avenir Next, STIX Two Text, Georgia, Superclarendon, Futura, Times New Roman, Gill Sans, Bodoni 72, Hoefler Text, Charter, Baskerville, Didot, Rockwell, Iowan Old Style, Optima, Cochin, Arial, Menlo; weight: 9 of them: 100, 200, 300, 400, 500, 600, 700, 800, 900; slant: upright, italic; weight of italics: 100, 200, 400; size: 4 to 2,200 | 43 same, 3 refused, as it should be |
| fillText | 74 | proven | size: 4 to 2,200; matrix: plain, uneven, mirrored, turned, skewed; reach: 0 to 4,000; letters: 114 letters and signs; mixing: 17 of them: source-over, destination-out, source-atop, destination-over, lighter, xor, multiply, screen, overlay, darken, lighten, color-dodge, color-burn, hard-light, soft-light, difference, exclusion | 50 same, 5 refused, as it should be |
| fillRect | 66 | proven | width: 0 to 4,096; height: 0 to 4,096; matrix: plain, uneven, mirrored, turned, skewed | 25 same, 2 refused, as it should be |
| beginPath | 62 | proven | any value | 1 same |
| fill | 61 | proven | rule: nonzero, evenodd; reach: 0 to 27,000,000.0 | 12 same, 3 refused, as it should be |
| measureText | 58 | proven | any value | 1 same |
| lineWidth | 53 | proven | pixels: 0.05 to 300 | 9 same, 1 refused, as it should be |
| strokeStyle | 52 | proven | form: hex, rgb, name | 3 edges |
| clearRect | 49 | proven | width: 0 to 4,096; height: 0 to 4,096; matrix: plain, uneven, mirrored | 23 same, 3 refused, as it should be |
| lineTo | 49 | proven | any value | 1 same |
| restore | 49 | proven | any value | 1 same |
| save | 49 | proven | depth: 1 to 40 | 9 same, 1 refused, as it should be |
| stroke | 49 | proven | width round one rectangle, circle or line: 2 to 40; width along a curve: 1.5 to 300; radius of a circle's line: 1.5 to 2,000; matrix round one rectangle, circle or line: plain, uneven, mirrored, turned; reach: 0 to 100,000.0; matrix: plain, uneven, mirrored, turned, skewed | 43 same, 4 edges, 11 refused, as it should be |
| moveTo | 47 | proven | any value | 1 same |
| textAlign | 46 | proven | value: start, left, center, right, end | 5 same |
| translate | 46 | proven | any value | 1 same |
| scale | 44 | proven | factor: 0.01 to 100 | 9 same, 1 refused, as it should be |
| globalAlpha | 41 | proven | value: 0 to 1 | 10 same, 1 refused, as it should be |
| letterSpacing | 38 | proven | em: -0.2 to 1 | 9 same, 2 refused, as it should be |
| drawImage | 37 | proven | size: as it is; place: whole pixels; width: 1 to 4,096; height: 1 to 4,096; mixing: 17 of them: source-over, destination-out, destination-in, source-in, source-atop, destination-over, lighter, xor, copy, source-out, destination-atop, multiply, screen, darken, lighten, difference, exclusion | 37 same, 7 refused, as it should be |
| lineCap | 37 | proven | value: butt, round, square | 3 same |
| setTransform | 37 | proven | any value | 1 same |
| arc | 36 | proven | radius: 0 to 13,000,000.0; turn: 0.05 to 7; matrix: plain, uneven, mirrored, turned, skewed | 22 same, 1 refused, as it should be, 2 edges |
| filter | 35 | refused | not built | 1 refused, as it should be |
| globalCompositeOperation | 35 | proven | value: 22 of them: source-over, destination-out, destination-in, source-in, source-atop, destination-over, lighter, xor, copy, source-out, destination-atop, multiply, screen, overlay, darken, lighten, color-dodge, color-burn, hard-light, soft-light, difference, exclusion | 22 same |
| textBaseline | 34 | proven | value: alphabetic, top, middle, bottom, hanging, ideographic | 6 same |
| rotate | 33 | proven | any value | 1 same |
| clip | 32 | proven | rule: nonzero, evenodd; reach: 0 to 27,000,000.0; not rectangles: 0 to 4 | 22 same, 3 refused, as it should be |
| lineJoin | 31 | proven | value: miter, round, bevel | 3 same |
| closePath | 27 | proven | any value | 1 same |
| rect | 23 | proven | any value | 1 same |
| createLinearGradient | 19 | refused | not built | 1 refused, as it should be |
| quadraticCurveTo | 18 | proven | size: 5 to 4,000 | 9 same, 1 refused, as it should be |
| createRadialGradient | 17 | refused | not built | 1 refused, as it should be |
| roundRect | 17 | proven | width: 0.05 to 4,000; height: 0.05 to 4,000; corner: 0 to 2,000; matrix: plain, uneven, mirrored, turned, skewed | 34 same, 4 refused, as it should be |
| ellipse | 16 | proven | radius: 0.06 to 4,000; smaller radius: 0.02 to 4,000; turn: 0.05 to 7; matrix: plain, uneven, mirrored, turned, skewed | 31 same, 1 edges, 2 refused, as it should be |
| getImageData | 16 | refused | not built | 1 refused, as it should be |
| shadowBlur | 16 | refused | not built | 1 refused, as it should be |
| shadowColor | 16 | refused | not built | 1 refused, as it should be |
| putImageData | 12 | refused | not built | 1 refused, as it should be |
| shadowOffsetY | 12 | refused | not built | 1 refused, as it should be |
| bezierCurveTo | 11 | proven | size: 5 to 4,000 | 6 same, 3 edges, 1 refused, as it should be |
| setLineDash | 10 | refused | differs from Chrome's | 1 refused, as it should be |
| strokeRect | 10 | proven | width: 0.6 to 4,096; height: 0.6 to 4,096; matrix: plain, uneven, mirrored, turned | 22 same, 3 refused, as it should be |
| createImageData | 8 | refused | not built | 1 refused, as it should be |
| strokeText | 8 | refused | differs from Chrome's | 1 refused, as it should be |
| resetTransform | 6 | proven | any value | 1 same |
| shadowOffsetX | 6 | refused | not built | 1 refused, as it should be |
| createPattern | 5 | refused | not built | 1 refused, as it should be |
| reset | 4 | proven | any value | 1 same |
| transform | 4 | proven | any value | 1 same |
| imageSmoothingQuality | 3 | refused | not built | 1 refused, as it should be |
| wordSpacing | 3 | refused | not built | 1 refused, as it should be |
| fontKerning | 2 | refused | not built | 1 refused, as it should be |
| fontStretch | 2 | refused | not built | 1 refused, as it should be |
| getTransform | 2 | proven | any value | 1 same |
| imageSmoothingEnabled | 2 | refused | not built | 1 refused, as it should be |
| createConicGradient | 1 | refused | not built | 1 refused, as it should be |
| direction | 1 | refused | not built | 1 refused, as it should be |
| fontVariantCaps | 1 | refused | not built | 1 refused, as it should be |
| isPointInPath | 1 | refused | not built | 1 refused, as it should be |
| lineDashOffset | 1 | refused | differs from Chrome's | 1 refused, as it should be |
| Path2D | 0 | refused | not built | 1 refused, as it should be |
| arcTo | 0 | refused | not built | 1 refused, as it should be |
| canvas | 0 | proven | width: 1 to 4,096; height: 1 to 4,096 | 18 same, 2 refused, as it should be |
| isPointInStroke | 0 | refused | not built | 1 refused, as it should be |
| lang | 0 | refused | not built | 1 refused, as it should be |
| miterLimit | 0 | proven | value: 1 to 20 | 8 same, 1 refused, as it should be |
| textRendering | 0 | refused | not built | 1 refused, as it should be |
