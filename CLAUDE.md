# Working on this site

Static Astro site, custom layouts, no theme. README.md explains how content is edited; keep it accurate when that changes.

- `content/` is the only source of facts. Do not hard-code papers, titles or dates in pages, and never invent any. `content/publications.bib` is authoritative over the CV.
- `src/lib/bibtex.mjs` parses the .bib strictly. Errors must name the entry and say how to fix it. `src/lib/site.ts` loads and checks the YAML.
- `src/components/Figure.astro` draws the research schematics at build time. The amygdala figure reports a real result; the others are illustrations and their captions say so.
- Styles are in `src/styles/site.css`: one accent color, light and dark from `light-dark()`, STIX Two Text for reading and Libre Franklin for interface text.
- Keep these addresses working: `/publication/`, `/research/`, `/uploads/cv_current.pdf`, and the redirects in `astro.config.mjs`.
- Markdown plugins go through `unified()` in `astro.config.mjs`.

Before calling a change done: run `npm run build`, then look at the affected pages in a browser at phone and desktop widths in light and dark. After a push to `main`, confirm the Deploy site workflow passed and the change is on https://natehall329.github.io.
Never report work as finished without that check; if the live site cannot be reached, say so.

- The previous Hugo site is on the `hugo-archive` branch.
- On Nate's Mac, play `afplay /System/Library/Sounds/Glass.aiff` when a task is finished.
