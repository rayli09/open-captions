/**
 * The site's logo, drawn once for every place it appears: the header and the
 * docs layout (Logo.astro) and the social cards (src/pages/og/_card.ts).
 * Converted from ../assets/logo.svg (amber caption bar with play triangle,
 * caption lines, and timing dots); each shape keeps its own fill and
 * opacity. Keep in sync with public/logo.svg.
 */
export const logo = {
  /** The drawing's box; callers size it by height and keep the ratio. */
  width: 128,
  height: 128,
  paths: [
    { d: "M24 34h80a16 16 0 0 1 16 16v28a16 16 0 0 1-16 16H24a16 16 0 0 1-16-16V50a16 16 0 0 1 16-16Z", fill: "#F5C542", opacity: 1 },
    { d: "M27 50v28l22-14z", fill: "#15171C", opacity: 1 },
    { d: "M60.5 50h37a4.5 4.5 0 0 1 4.5 4.5 4.5 4.5 0 0 1-4.5 4.5h-37a4.5 4.5 0 0 1-4.5-4.5 4.5 4.5 0 0 1 4.5-4.5Z", fill: "#15171C", opacity: 1 },
    { d: "M60.5 69h17a4.5 4.5 0 0 1 4.5 4.5 4.5 4.5 0 0 1-4.5 4.5h-17a4.5 4.5 0 0 1-4.5-4.5 4.5 4.5 0 0 1 4.5-4.5Z", fill: "#15171C", opacity: 0.45 },
    { d: "M90.5 69h7a4.5 4.5 0 0 1 4.5 4.5 4.5 4.5 0 0 1-4.5 4.5h-7a4.5 4.5 0 0 1-4.5-4.5 4.5 4.5 0 0 1 4.5-4.5Z", fill: "#15171C", opacity: 1 },
    { d: "M45 108a5 5 0 1 0 10 0a5 5 0 1 0-10 0Z", fill: "#F5C542", opacity: 1 },
    { d: "M59 108a5 5 0 1 0 10 0a5 5 0 1 0-10 0Z", fill: "#F5C542", opacity: 0.65 },
    { d: "M73 108a5 5 0 1 0 10 0a5 5 0 1 0-10 0Z", fill: "#F5C542", opacity: 0.4 },
  ],
};