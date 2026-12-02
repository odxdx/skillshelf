// Finds Claude skill repositories on GitHub for each topic and writes src/github-skills.json.
// For every repo it records the star count and reads each SKILL.md for a short brief.
// Runs before each build. Set GITHUB_TOKEN for higher rate limits; without one, GitHub allows
// 60 API calls an hour, so if the limit is hit the committed github-skills.json is kept.
import { readFile, writeFile } from 'node:fs/promises'

const OUT = new URL('../src/github-skills.json', import.meta.url)
const REPOS_PER_TOPIC = 8
const SKILLS_PER_REPO = 12

// Searched in this order, and a repo is only listed under the first topic that finds it,
// so specific topics go first. `order` is the order they are shown in.
export const TOPICS = [
  { id: 'security', order: 2, label: 'Security', query: 'security OR pentest OR vulnerability OR compliance OR bugbounty' },
  { id: 'marketing', order: 4, label: 'Marketing', query: 'marketing OR seo OR copywriting OR ads OR growth' },
  { id: 'design', order: 3, label: 'Design', query: 'design OR logo OR figma OR brand OR ux' },
  { id: 'backend', order: 1, label: 'Backend', query: 'backend OR database OR postgres OR django OR fastapi' },
  { id: 'frontend', order: 0, label: 'Frontend', query: 'frontend OR react OR nextjs OR tailwind OR css' },
]

const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'skillshelf-build' }
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`

async function gh(path) {
  for (let attempt = 1; ; attempt++) {
    try {
      const r = await fetch(`https://api.github.com/${path}`, { headers, signal: AbortSignal.timeout(15000) })
      if (!r.ok) throw Object.assign(new Error(`GitHub API ${r.status} on ${path}`), { fatal: r.status === 403 || r.status === 429 })
      return r.json()
    } catch (e) {
      if (e.fatal || attempt >= 3) throw e
      await new Promise((res) => setTimeout(res, 600 * attempt))
    }
  }
}

/** Reads name and description from SKILL.md front matter, including folded (> or |) values. */
export function frontMatter(md) {
  const m = md.match(/^﻿?---\r?\n([\s\S]*?)\r?\n---/)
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
      value = block.join(' ').trim()
    }
    out[key] = value.replace(/^["']|["']$/g, '')
  }
  return out
}

async function readRepo(repo) {
  const tree = await gh(`repos/${repo.full_name}/git/trees/${encodeURIComponent(repo.default_branch)}?recursive=1`)
  const paths = tree.tree.map((t) => t.path)
  const skillPaths = paths.filter((p) => /(^|\/)SKILL\.md$/i.test(p) && !/(^|\/)(node_modules|\.git|test|tests|fixtures|examples?)\//i.test(p))
  if (!skillPaths.length) return null
  const marketplace = paths.includes('.claude-plugin/marketplace.json')
  const raw = `https://raw.githubusercontent.com/${repo.full_name}/${repo.default_branch}/`

  const skills = (
    await Promise.all(
      skillPaths.slice(0, SKILLS_PER_REPO).map(async (path) => {
        try {
          const md = await fetch(raw + path.split('/').map(encodeURIComponent).join("/"), { signal: AbortSignal.timeout(10000) }).then((r) => (r.ok ? r.text() : ''))
          const fm = frontMatter(md)
          const dir = path.replace(/\/?SKILL\.md$/i, '')
          return {
            name: fm.name || dir.split('/').pop() || repo.name,
            description: (fm.description || '').slice(0, 600),
            url: `https://github.com/${repo.full_name}/blob/${repo.default_branch}/${path}`,
          }
        } catch {
          return null
        }
      }),
    )
  ).filter((s) => s && s.description)

  return {
    repo: repo.full_name,
    url: repo.html_url,
    description: repo.description ?? '',
    stars: repo.stargazers_count,
    updatedAt: repo.pushed_at,
    license: repo.license?.spdx_id && repo.license.spdx_id !== 'NOASSERTION' ? repo.license.spdx_id : null,
    marketplace,
    skillCount: skillPaths.length,
    skills,
  }
}

async function main() {
  // Repos read on an earlier run are reused when nothing was pushed since, which keeps builds
  // inside the API limit. Star counts always come fresh from the search results.
  const cache = new Map()
  try {
    for (const t of JSON.parse(await readFile(OUT, 'utf8')).topics) for (const r of t.repos) cache.set(r.repo, r)
  } catch {}

  const topics = []
  const used = new Set()
  for (const t of TOPICS) {
    const q = encodeURIComponent(`(${t.query}) in:name,description,topics topic:claude-skills fork:false archived:false`)
    const found = await gh(`search/repositories?q=${q}&sort=stars&order=desc&per_page=${REPOS_PER_TOPIC * 2}`)
    const repos = []
    for (const r of found.items) {
      if (repos.length >= REPOS_PER_TOPIC) break
      if (used.has(r.full_name)) continue
      const old = cache.get(r.full_name)
      const data =
        old && old.updatedAt === r.pushed_at
          ? old
          : await readRepo(r).catch((e) => (e.fatal ? Promise.reject(e) : null))
      if (!data || !data.skills.length) continue
      used.add(r.full_name)
      repos.push({ ...data, stars: r.stargazers_count, description: r.description ?? '' })
    }
    topics.push({ id: t.id, order: t.order, label: t.label, total: found.total_count, repos })
    console.log(`${t.label}: ${repos.length} repos, ${repos.reduce((n, r) => n + r.skillCount, 0)} skills`)
  }
  topics.sort((a, b) => a.order - b.order)
  await writeFile(OUT, JSON.stringify({ fetchedAt: new Date().toISOString(), topics }, null, 2))
}

main().catch(async (e) => {
  try {
    await readFile(OUT)
    console.warn(`Couldn't refresh GitHub skills (${e.message}). Keeping the existing github-skills.json.`)
  } catch {
    console.error(`Couldn't fetch GitHub skills and no github-skills.json exists: ${e.message}`)
    process.exit(1)
  }
})
