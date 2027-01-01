# Ahmed Rajab, portfolio

Static portfolio site built with [Astro](https://astro.build) 7, Tailwind CSS 4 and TypeScript.
Dark, terminal-flavoured design using system font stacks only (no external font CDN).

## Run

Requires Node 22.23.4 or newer.

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # static output in dist/
npm run preview   # serve dist/ locally
npm run check     # astro check (types in .astro files and TS)
```

## Where things live

| Path | Purpose |
| --- | --- |
| `src/data/site.ts` | Site config: name, tagline, email, nav, social links, featured slugs. **CV data (summary, experience, shipped work, skills, award) and socials live here.** |
| `src/data/projects.json`, `templates.json` | Content. Their shape is relied on by `src/lib/content.ts`; do not change it casually. |
| `src/lib/content.ts` | Typed access to the JSON files, featured selection, technology counts. |
| `src/layouts/Base.astro` | `<head>`, SEO/OG tags, skip link, nav, footer. |
| `src/components/` | `Nav`, `Footer`, `SocialLinks`, `Section`, `ProjectCard`, `TemplateCard`, `TagChip`. |
| `src/content/blog/*.md` | Blog posts. Schema in `src/content.config.ts`: `title`, `description`, `date`, `tags`, `image`, `draft`. |
| `src/lib/blog.ts` | Published posts (drafts excluded), newest first; used by the index, post pages and RSS. |
| `src/styles/global.css` | Tailwind import, colour tokens (CSS variables), cursor, focus, skip link. |
| `src/pages/` | `index`, `projects`, `templates`, `blog/` (index and `[slug]`), `contact`, `resume`, `rss.xml`, `404`. |

Tailwind 4 is configured in CSS (`@theme` in `global.css`), so there is no `tailwind.config.js`.
Colours are defined once as variables on `:root`; Tailwind utilities such as `bg-surface` and
`text-accent` read them.

## AI assistant (optional)

A floating "ask-ai" chat that answers questions about Ahmed from this site and his GitHub READMEs
(`src/components/AskAssistant.astro`, logic in `src/lib/assistant.ts`). It talks to a separate RAG API
([yaeouk-rajab/portfolio-assistant](https://github.com/yaeouk-rajab/portfolio-assistant), which has a deploy guide), because this site is static and cannot run it.

- **Off by default.** Without `PUBLIC_ASSISTANT_URL` the widget is neither rendered nor imported: no markup, no extra JavaScript.
- **Turn it on** by building with the API's base URL: `PUBLIC_ASSISTANT_URL=https://assistant.example.com npm run build`.
  In `.github/workflows/deploy.yml` that means an `env:` entry on the build step, for example
  `PUBLIC_ASSISTANT_URL: ${{ vars.PUBLIC_ASSISTANT_URL }}` (a repository variable).
- **The API must allow this origin** (`RAG_ALLOWED_ORIGINS=https://ahmed-rajab-developer.com`).
- **Safe by construction:** model output is rendered with `textContent` only, links are limited to http(s), and the widget is
  marked `data-rag-ignore` so its own text is never indexed by the assistant.
- **Privacy:** questions are sent to the API and on to an AI provider; the panel says so. Nothing is stored in the browser.
- Needs no new dependencies.

## Writing a blog post

Add `src/content/blog/<slug>.md` with the frontmatter above. The file name becomes the URL
(`/blog/<slug>/`). Set `draft: true` to keep a post out of the index, its page, the sitemap and
the RSS feed. Build and check with `npm run build` and `npm run check`.

## Owner content and generated assets

Content the owner must supply:

- **Resume PDF:** `Ahmed-Rajab-CV.pdf` is generated from `/resume` by the deploy workflow on every
  deploy (`scripts/build-resume-pdf.mjs`); nothing to commit. The "Last updated" date comes from git.
  Playwright is not a site dependency: CI installs it on the fly, and for a local preview
  (`npm run resume:pdf`) the script uses an already-installed `playwright` (e.g. global, via `NODE_PATH`).
- **Hidden socials:** X is in `src/data/site.ts` with `enabled: false`; it appears nowhere until a URL
  is filled in and `enabled` is set to `true`. There is no YouTube entry.
- **Languages spoken, location, availability:** not in the CV, so not shown.
- **Privacy:** the owner approved publishing the phone number (+963 962 296 144, also WhatsApp) and the
  email ahmad.rajab@windowslive.com (now the only public email; the former info@ address was removed).
  They appear on /contact, /resume, the footer and the JSON-LD Person.
- **OG image:** `public/og.png` (1200x630) is rendered from `scripts/og.html` with `npm run og:image`.
- **Blog content:** two starter posts are written from `projects.json`/`templates.json` facts.
  Replace or extend them as needed.

## Deploy

The build is plain static files in `dist/`, so any static host works.

For the actual day-to-day process right now (manual upload), see **DEPLOY.md**.

- **Cloudflare Pages / Netlify / Vercel:** build command `npm run build`, output directory `dist`.
  Set `SITE_URL` to the production origin so canonical, OG and sitemap URLs are correct.
- **GitHub Pages:** publish `dist/` with the `withastro/action` workflow. For a project page
  (not a user/custom-domain root) also set `base` in `astro.config.mjs`.
- `robots.txt`, `sitemap-index.xml` and `rss.xml` are generated at build time from `site`.

## Deploy (FTP via GitHub Actions) — currently on hold, see DEPLOY.md

`.github/workflows/deploy.yml` type-checks and builds on every push and pull request,
and on pushes to `main` uploads `dist/` to your host over FTP. Only changed files are
uploaded. Set these in the repo under Settings > Secrets and variables > Actions:

| Name | Kind | Value |
|---|---|---|
| `FTP_SERVER` | secret | FTP host, e.g. `ftp.example.com` |
| `FTP_USERNAME` | secret | FTP user |
| `FTP_PASSWORD` | secret | FTP password |
| `FTP_SERVER_DIR` | secret (optional) | Web root with trailing slash. Default `/public_html/` |
| `FTP_PROTOCOL` | variable (optional) | `ftps` (default), `ftp` or `ftps-legacy` |

Use a dedicated FTP account limited to the web root. Without `FTP_SERVER` the deploy job
is skipped and only the build runs. Prefer `ftps`; plain `ftp` sends the password unencrypted.
Manual alternative: `npm run build`, then upload the contents of `dist/`.
