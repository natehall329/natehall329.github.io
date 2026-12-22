# natehall329.github.io

Source for Nate Hall's academic website, built with [Astro](https://astro.build). Everything you would normally edit is in `content/`.

| To change | Edit |
| --- | --- |
| Papers and preprints | `content/publications.bib` |
| CV | replace `public/uploads/cv_current.pdf`, keeping the filename |
| Biography | `content/about.md` |
| Research areas | the files in `content/research/` |
| Talks | `content/talks.yaml` |
| Title, email, links, education, awards, home page text | `content/profile.yaml` |
| Photo | replace `src/assets/nate-hall.jpg` (4:5 portrait works best) |

You can do all of this on github.com: open the file, click the pencil, and commit to `main`. The site rebuilds in a minute or two. If something is wrong, the build stops, the live site stays as it was, and the error in the **Actions** tab names the entry to fix.

## Adding a paper

Paste an entry anywhere in `content/publications.bib`. The site sorts by year and works out the section from the entry type.

```bibtex
@article{hall2027example,
  title   = {Title of the paper},
  author  = {Hall, Nathan T. and Hallquist, Michael N.},
  journal = {Psychological Medicine},
  volume  = {57},
  pages   = {1--12},
  year    = {2027},
  doi     = {10.1017/example}
}

@unpublished{hall2027preprint,
  title   = {Title of the preprint},
  author  = {Hall, Nathan T. and Hallquist, Michael N.},
  journal = {PsyArXiv},
  year    = {2027},
  doi     = {10.31234/osf.io/example}
}

@incollection{hall2027chapter,
  title     = {Title of the chapter},
  author    = {Hall, Nathan T.},
  booktitle = {Title of the Handbook},
  editor    = {Editor, Ann},
  publisher = {Cambridge University Press},
  year      = {2027}
}
```

**When a preprint is published,** edit that same entry: change `@unpublished` to `@article` and update the journal, year and DOI. To keep a link to the preprint, add `preprint = {https://...}`. If you change the key (`hall2027preprint`), change it in `content/research/` too.

Optional website-only fields, which are left out of the BibTeX visitors copy: `selected = {true}` (show on the home page), `pmcid = {PMC123}` (free full text link), and `pdf`, `code`, `data`, `preprint` (links).

Every paper gets a **Request full text** link that opens a pre-written email to the address in `content/profile.yaml`. Nothing needs setting up for new papers.

## Research areas

Each file in `content/research/` is one section, ordered by the number at the start of its filename. `papers:` lists keys from the .bib file. `figure:` and `caption:` are optional.

## Writing a post

Add a file such as `content/writing/drift-diffusion-intro.md`. A Writing link appears in the menu with the first post.

```markdown
---
title: An introduction to drift diffusion models
date: 2027-02-01
summary: One sentence for the list page.
---

Text, `code` and math like $v = a/t$.
```

Add `draft: true` to keep a post off the site.

## Previewing on your computer

Needs Node 22.23.4 or newer.

```bash
npm install
npm run dev
```

The previous Hugo version of the site is kept on the `hugo-archive` branch.
