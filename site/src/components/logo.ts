/**
 * The site's logo, drawn once for every place it appears: the header and the
 * docs layout (Logo.astro) and the social cards (src/pages/og/_card.ts).
 * The same paths as ../assets/logo.svg: a caption box with a bright c standing
 * in front of an o. Keep in sync with public/logo.svg and public/favicon.svg.
 */
export const logo = {
  /** The drawing's box; callers size it by height and keep the ratio. */
  width: 128,
  height: 92,
  paths: [
    { d: "M26 0h76a26 26 0 0 1 26 26v40a26 26 0 0 1-26 26H26a26 26 0 0 1-26-26V26a26 26 0 0 1 26-26Z", fill: "#0F3B4A" },
    { d: "M10.5 46a29 29 0 1 0 58 0a29 29 0 1 0 -58 0ZM24.5 46a15 15 0 1 1 30 0a15 15 0 1 1 -30 0Z", fill: "#6FA3B0" },
    { d: "M59.5 46a32 32 0 1 0 64 0a32 32 0 1 0 -64 0Z", fill: "#0F3B4A" },
    { d: "M113.72 27.36A29 29 0 1 0 113.72 64.64L102.99 55.64A15 15 0 1 1 102.99 36.36Z", fill: "#FFECCB" },
  ],
};
