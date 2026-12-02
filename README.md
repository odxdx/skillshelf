# Skillshelf

Find the right Claude skill by describing the job, or write your own `SKILL.md` with a live preview.

**Live:** https://skillshelf-indol.vercel.app

![Skillshelf search for "turn my meeting notes into a slide deck"](docs/screenshot.png)

## What it does

**Find a skill**
- Type what you want done in plain words ("fill in a PDF form", "an Excel budget with formulas")
- Skills are ranked by how well their name and description match, with matched words highlighted
- Each result shows the exact `/plugin install …` command for Claude Code, copied with one click
- Browse all skills and filter them by plugin
- The search is kept in the URL (`?q=…`), so results can be shared
- No match? One click carries your description into the builder

**Write your own**
- Form for name, what it does, when to use it, steps and rules
- Checks the rules of the format as you type: lowercase hyphenated name up to 64 characters, description up to 1024 characters
- Live `SKILL.md` preview, copy or download

## Where the data comes from

`scripts/fetch-skills.mjs` runs before every build (`npm run build` triggers it through `prebuild`). It reads the public [anthropics/skills](https://github.com/anthropics/skills) repository through the GitHub API, parses each `SKILL.md` front matter, maps skills to plugins with the repo's `.claude-plugin/marketplace.json`, and writes `src/skills.json`. If GitHub can't be reached, the committed JSON is used, so builds never break because of the network.

Matching runs entirely in the browser: a small tokenizer, a light stemmer, a synonym table for everyday words (PowerPoint → pptx, Excel → xlsx, website → frontend) and rarity weighting, so specific words count more than common ones.

Not affiliated with Anthropic.

## Tech stack

- React 19 + TypeScript, Vite
- Node script for build-time data
- No backend, no API keys

## Run it locally

```bash
git clone https://github.com/odxdx/skillshelf.git
cd skillshelf
npm install
npm run dev            # uses the committed src/skills.json
node scripts/fetch-skills.mjs   # refresh the data
npm run build
```

## Environment variables

None.

---

Built by [Omar Waleed](https://omar-waleed-beta.vercel.app).
