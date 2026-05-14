# Zero-Cost Automation Recipes

A public, interactive catalog of automations that run on **free tiers** of
tools you already have. Search, filter by goal/stack/difficulty, and copy
runnable starter code straight into your editor.

Each recipe targets one of:

- **GitHub Actions** — 2,000 free minutes/month (unlimited on public repos)
- **Google Apps Script** — built into every Google account
- **Vercel Cron** — Hobby tier, one daily cron per project
- **n8n** (self-hosted Community edition) — free on your own box / a $5 VPS
- **Val.town** — paste JS/TS in the browser, instant public URLs and cron
- **iOS Shortcuts** — built into iOS, no account needed

No backend, no database, no telemetry. The whole site is a single static
bundle.

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static output -> dist/
```

## Deploy

This is a plain static site (Vite output in `dist/`). Build command:
`npm run build`, output directory: `dist`.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Falexwagman3%2FPublic-Work-Automation-Catalogue)
[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/alexwagman3/Public-Work-Automation-Catalogue)
[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/alexwagman3/Public-Work-Automation-Catalogue)

### GitHub Pages

Add this workflow as `.github/workflows/pages.yml`:

```yaml
name: Deploy to Pages
on:
  push:
    branches: [main]
permissions:
  contents: read
  pages: write
  id-token: write
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: "20" }
      - run: npm ci
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with: { path: dist }
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

Then enable Pages → "GitHub Actions" in the repo settings.

## Add a recipe

Recipes live in `src/data/recipes.ts` as a typed array. Append an object that
matches the `Recipe` interface — `id`, `title`, `goal`, `stack`,
`free_tier_limit`, `paid_alt`, `setup_minutes`, `difficulty`, `description`,
`starter_code`, and `docs_url` — and submit a PR. The starter code must be
real and runnable; no hallucinated APIs.

## Stack

Vite · React 18 · TypeScript · Tailwind CSS · Fuse.js.

## License

MIT. See [LICENSE](./LICENSE).
