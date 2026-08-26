# poscotso.com

Personal academic website of Fung Po (Posco) Tso. Built with [Astro](https://astro.build) as a plain
static site — no Ruby, no Docker, no theme to fight. Everything you normally edit lives in three places:

| What              | Where                                   |
| ----------------- | --------------------------------------- |
| Publications      | `src/content/publications.bib`          |
| Projects          | `src/content/projects/<name>.md`        |
| About / bio       | `src/content/about.md`                  |
| Name, email, links| `src/data/site.ts`                      |
| Photo             | `public/profile.jpg`                    |
| Paper PDFs        | `public/papers/`                        |

Push to `main` and GitHub Actions builds and publishes the site to GitHub Pages (`www.poscotso.com`).

## Adding a publication

1. Export BibTeX from Google Scholar / IEEE Xplore / ACM DL / ScienceDirect / Zotero.
2. Paste it at the top of `src/content/publications.bib`.
3. Commit and push. Done.

The site reads the standard fields (`title`, `author`, `year`, `journal`/`booktitle`, `volume`,
`number`, `pages`, `doi`, `url`, `abstract`) and groups entries by year and type. Optional extras:

```bibtex
@inproceedings{tso2026example,
  title     = {...},
  author    = {Tso, Fung Po and Cui, Lin},
  booktitle = {...},
  year      = {2026},
  doi       = {10.1109/XXXX},
  selected  = {true},                 % show on the home page
  award     = {Best Paper Award},     % shows a badge
  pdf       = {tso2026example.pdf},   % file placed in public/papers/ → "PDF" link
  code      = {https://github.com/...},
  slides    = {https://...},
  video     = {https://...},
}
```

Notes:

- **PDFs:** drop a file named after the BibTeX key (e.g. `public/papers/tso2026example.pdf`) and a
  "PDF" link appears automatically; or point to any file name with `pdf = {...}`. A link is only
  produced if the file really exists, so a missing PDF never creates a broken link. Entries whose `url` points at the old `poscotso.com/wp-content/...`
  uploads work the same way: drop a file with that name into `public/papers/` and the link appears.
- Entries with no DOI/URL/PDF get a Google Scholar search link instead.
- Your surname (see `familyNames` in `src/data/site.ts`) is highlighted in author lists.
- Entry type → label: `@article` = Journal, `@inproceedings` = Conference, `@incollection` = Chapter,
  `@techreport` = Report, `@phdthesis` = Thesis.

## Adding a project

Create `src/content/projects/my-project.md` (the file name becomes the URL `/projects/my-project/`):

```markdown
---
title: Full project title
short: ACRONYM            # optional, used as the card heading
summary: One or two sentences for the project list.
funder: EPSRC             # optional
reference: EP/X000000/1   # optional
amount: £1,000,000        # optional
role: PI                  # optional
start: 2026-01            # YYYY-MM
end: 2028-12              # YYYY-MM, omit if open-ended
link: https://project-site.example   # optional
image: /projects/my-project.png      # optional, file in public/projects/
featured: true            # optional, show on the home page
---

Longer description in Markdown. Headings, lists, links and images all work.
```

Status (active / completed / upcoming) is worked out automatically from the dates; set `status:`
explicitly to override. The home page shows `featured` projects, or the active ones if none are featured.

## Editing the About page

`src/content/about.md` is plain Markdown. Name, position, office, email and the header/footer links
are in `src/data/site.ts`.

## Running locally (optional)

Requires Node.js 18.17+ (20 or 22 recommended).

```sh
npm install      # first time only
npm run dev      # live preview at http://localhost:4321
npm run build    # production build into dist/
```

You do not need to run anything locally to publish — pushing to GitHub is enough.

## One-time GitHub Pages setup

1. Push this folder to the `posco/poscotsocom` repository (replacing the old Jekyll site) or to a new repo.
2. In the repository **Settings → Pages**, set **Source** to **GitHub Actions**.
3. Under **Custom domain** enter `www.poscotso.com` (the `public/CNAME` file keeps it across deploys).
   Existing DNS records for the old GitHub Pages site keep working unchanged.

## Layout of the code (for when you want to change the design)

```
src/
  data/site.ts            name, contact, nav, social links
  content/                ← your content (bib, projects, about)
  lib/bibtex.ts           small BibTeX parser (no dependencies)
  lib/publications.ts     turns .bib entries into the objects the pages render
  lib/projects.ts         project sorting / status helpers
  layouts/Base.astro      HTML shell: header, nav, footer, <head>
  components/             PubItem (one publication), ProjectCard
  pages/                  index, publications, projects/, 404
  styles/global.css       all styling; colours are CSS variables at the top (light + dark)
public/                   copied verbatim: photo, favicon, CNAME, papers/, robots.txt
```
