# Skillshelf

Find the right Claude skill: search the official skills by describing the job, browse the most-starred community skill repos on GitHub by topic, or write your own `SKILL.md` with a live preview.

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

**Browse GitHub**
- Topics: Frontend, Backend, Security, Design and Marketing
- For each topic, the 8 most-starred repos tagged `claude-skills`, with star count, license and last update
- A one-line brief of every skill in the repo, expandable to the full description, linked to its `SKILL.md`
- The `/plugin marketplace add` command when the repo is a Claude Code plugin marketplace
- Live search of all of GitHub for anything outside the five topics; skills of a result load on demand

**Write your own**
- Form for name, what it does, when to use it, steps and rules
- Checks the rules of the format as you type: lowercase hyphenated name up to 64 characters, description up to 1024 characters
- Live `SKILL.md` preview, copy or download

**Dewey, the guide**
- A small walking bookcase in the bottom-left corner that follows the pointer, blinks, and hands you a book when clicked
- Short lines in English and Egyptian Arabic (`src/guide/lines.ts`)
- No voice: soft wood-block knocks made with Web Audio, silent until you interact, with a mute button
- The 3D loads only once the page is idle, and holds still with `prefers-reduced-motion`

## Where the data comes from

`scripts/fetch-skills.mjs` runs before every build (`npm run build` triggers it through `prebuild`). It reads the public [anthropics/skills](https://github.com/anthropics/skills) repository through the GitHub API, parses each `SKILL.md` front matter, maps skills to plugins with the repo's `.claude-plugin/marketplace.json`, and writes `src/skills.json`. If GitHub can't be reached, the committed JSON is used, so builds never break because of the network.

`scripts/fetch-github-skills.mjs` also runs before every build. It searches GitHub for repos tagged `claude-skills` per topic, sorted by stars, lists each repo's `SKILL.md` files and reads their front matter for the briefs, then writes `src/github-skills.json`. A repo is listed under one topic only. Repos that haven't changed since the last run are reused from the committed JSON, so a build fits in GitHub's 60 unauthenticated calls an hour; set `GITHUB_TOKEN` for more. If the limit is hit, the committed JSON is kept.

Matching runs entirely in the browser: a small tokenizer, a light stemmer, a synonym table for everyday words (PowerPoint → pptx, Excel → xlsx, website → frontend) and rarity weighting, so specific words count more than common ones.

Not affiliated with Anthropic.

## Tech stack

- React 19 + TypeScript, Vite
- Node script for build-time data
- three.js for the guide, built from primitives in code
- No backend, no API keys

## Run it locally

```bash
git clone https://github.com/odxdx/skillshelf.git
cd skillshelf
npm install
npm run dev            # uses the committed src/skills.json
node scripts/fetch-skills.mjs         # refresh the official skills
node scripts/fetch-github-skills.mjs  # refresh the GitHub topics
npm run build
```

## Environment variables

- `GITHUB_TOKEN` (optional): raises GitHub's API limit when refreshing the GitHub data at build time.

## Credits

Dewey is modelled in code from three.js primitives (`src/guide/dewey3d.ts`): no third-party model, texture or sound files. [three.js](https://threejs.org) is MIT licensed.

## License

[MIT](LICENSE) © Omar Waleed

---

Built by [Omar Waleed](https://omar-waleed-beta.vercel.app).
