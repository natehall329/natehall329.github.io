import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

// Paper pages from the old site, sent to the matching entry on the new list.
const oldPapers = {
  'allen-2020-description': 'allen2020description',
  'allen-2022-explanatory': 'allen2022explanatory',
  'allen-2025-hitop': 'allen2026hitop',
  'hall-2020-taxonomy': 'hall2020taxonomy',
  'hall-2021-disentangling': 'hall2021disentangling',
  'hall-2023-amygdala': 'hall2023amygdala',
  'hall-2023-insula': 'hall2023insula',
  'hall-2024-automating': 'hall2024automating',
  'hallquist-2018-interpersonal': 'hallquist2018interpersonal',
  'james-2018-parental': 'james2018parental',
  'sands-2025-positivity': 'sands2026positivity',
  'schreiber-2017-prototype': 'schreiber2017prototype',
  'schreiber-2025-impulsive': 'schreiber2025impulsive',
};

export default defineConfig({
  site: 'https://natehall329.github.io',
  trailingSlash: 'always',
  integrations: [sitemap()],
  markdown: {
    processor: unified({ remarkPlugins: [remarkMath], rehypePlugins: [rehypeKatex] }),
    shikiConfig: { themes: { light: 'github-light', dark: 'github-dark' }, defaultColor: 'light-dark()' },
  },
  redirects: {
    '/clinical-decision/': '/about/',
    '/publications/': '/publication/',
    ...Object.fromEntries(Object.entries(oldPapers).map(([slug, key]) => [`/publication/${slug}/`, `/publication/#${key}`])),
  },
});
