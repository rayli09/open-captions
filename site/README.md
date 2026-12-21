# open-captions docs site

Astro + Nimbus (@cloudflare/nimbus-docs) documentation for open-captions,
scaffolded with @cloudflare/create-nimbus-docs and reworked into the
open-captions pages. Content lives in src/content/docs/ (index = home,
guide/ = Getting started, Styles & presets, Architecture; api.mdx and
cli.mdx = reference).

## Commands

```bash
bun install
bun run dev      # astro dev
bun run build    # cf build (Cloudflare)
bun run preview  # astro preview
```

## Before deploying

- Set the production origin (site:) in astro.config.ts — it drives
  canonical URLs, the sitemap, robots.txt, and /llms.txt links.
- Logo: copied from ../assets/logo.svg into public/logo.svg (and used as
  the favicon). src/components/logo.ts holds the same drawing converted
  to per-shape paths for the header and OG cards; keep the two in sync
  if the logo changes.