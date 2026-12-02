// Pulls every SKILL.md from the public anthropics/skills repo and writes src/skills.json.
// Runs before each build. If GitHub can't be reached, the committed skills.json is kept.
import { writeFile, readFile } from 'node:fs/promises'

const REPO = 'anthropics/skills'
const RAW = `https://raw.githubusercontent.com/${REPO}/HEAD/`
const OUT = new URL('../src/skills.json', import.meta.url)

// Retry flaky network calls a couple of times before giving up.
const nativeFetch = globalThis.fetch
globalThis.fetch = async (url, opts) => {
  for (let attempt = 1; ; attempt++) {
    try {
      return await nativeFetch(url, opts)
    } catch (e) {
      if (attempt >= 3) throw e
      await new Promise((r) => setTimeout(r, 500 * attempt))
    }
  }
}

/** Minimal YAML front matter reader: handles plain, quoted and folded (> or |) values. */
function frontMatter(md) {
  const m = md.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!m) return {}
  const out = {}
  const lines = m[1].split(/\r?\n/)
  for (let i = 0; i < lines.length; i++) {
    const kv = lines[i].match(/^([A-Za-z_-]+):\s*(.*)$/)
    if (!kv) continue
    let [, key, value] = kv
    if (/^[>|][-+]?$/.test(value)) {
      const block = []
      while (i + 1 < lines.length && /^\s+\S|^\s*$/.test(lines[i + 1])) block.push(lines[++i].trim())
      value = block.join(value.startsWith('|') ? '\n' : ' ').trim()
    }
    out[key] = value.replace(/^["']|["']$/g, '')
  }
  return out
}

async function main() {
  const [tree, market] = await Promise.all([
    fetch(`https://api.github.com/repos/${REPO}/git/trees/HEAD?recursive=1`).then((r) => {
      if (!r.ok) throw new Error(`GitHub API ${r.status}`)
      return r.json()
    }),
    fetch(`${RAW}.claude-plugin/marketplace.json`).then((r) => r.json()),
  ])

  const pluginOf = {}
  for (const p of market.plugins) for (const s of p.skills) pluginOf[s.replace(/^\.\//, '')] = p.name

  const paths = tree.tree.map((t) => t.path).filter((p) => /^skills\/[^/]+\/SKILL\.md$/.test(p))
  const files = new Set(tree.tree.map((t) => t.path))

  const skills = await Promise.all(
    paths.map(async (path) => {
      const md = await fetch(RAW + path).then((r) => r.text())
      const fm = frontMatter(md)
      const dir = path.replace(/\/SKILL\.md$/, '')
      const extra = [...files].filter((f) => f.startsWith(`${dir}/`) && f !== path && !f.endsWith('/')).length
      return {
        id: dir.split('/')[1],
        name: fm.name ?? dir.split('/')[1],
        description: fm.description ?? '',
        license: fm.license ?? null,
        plugin: pluginOf[dir] ?? null,
        url: `https://github.com/${REPO}/tree/main/${dir}`,
        lines: md.split('\n').length,
        files: extra,
      }
    }),
  )

  skills.sort((a, b) => a.name.localeCompare(b.name))
  await writeFile(OUT, JSON.stringify({ source: REPO, fetchedAt: new Date().toISOString(), skills }, null, 2))
  console.log(`skills.json: ${skills.length} skills from ${REPO}`)
}

main().catch(async (e) => {
  try {
    await readFile(OUT)
    console.warn(`Couldn't refresh skills (${e.message}). Keeping the existing skills.json.`)
  } catch {
    console.error(`Couldn't fetch skills and no skills.json exists: ${e.message}`)
    process.exit(1)
  }
})
