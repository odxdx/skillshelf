import data from './github-skills.json'

export type GhSkill = { name: string; description: string; url: string }
export type GhRepo = {
  repo: string
  url: string
  description: string
  stars: number
  updatedAt: string
  license: string | null
  marketplace: boolean
  skillCount: number
  skills: GhSkill[]
}
export type Topic = { id: string; label: string; total: number; repos: GhRepo[] }

export const topics: Topic[] = data.topics
export const githubFetchedAt = data.fetchedAt

export const formatStars = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '')}k` : String(n))

/** First sentence of a skill description, so every skill gets a one-line brief. */
export function brief(text: string, max = 170) {
  const clean = text.replace(/\s+/g, ' ').trim()
  const first = clean.match(/^.+?[.!?。](\s|$)/)?.[0].trim() ?? clean
  return first.length > max ? `${first.slice(0, max).replace(/\s+\S*$/, '')}…` : first
}

export const installFor = (r: Pick<GhRepo, 'repo' | 'marketplace'>) =>
  r.marketplace ? `/plugin marketplace add ${r.repo}` : null

const API = 'https://api.github.com/'
const json = async <T,>(url: string): Promise<T> => {
  const r = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } })
  if (r.status === 403 || r.status === 429) throw new Error('GitHub is limiting searches from your network for a minute. Try again shortly.')
  if (!r.ok) throw new Error(`GitHub answered ${r.status}.`)
  return r.json()
}

type SearchItem = {
  full_name: string
  html_url: string
  description: string | null
  stargazers_count: number
  pushed_at: string
  default_branch: string
  license: { spdx_id: string } | null
}

export type LiveRepo = Omit<GhRepo, 'skills' | 'skillCount' | 'marketplace'> & { branch: string }

/** Live search for skill repos on GitHub, sorted by stars. */
export async function searchGithub(query: string, signal?: AbortSignal): Promise<{ total: number; repos: LiveRepo[] }> {
  const q = encodeURIComponent(`${query} topic:claude-skills fork:false archived:false`)
  const res = await json<{ total_count: number; items: SearchItem[] }>(`${API}search/repositories?q=${q}&sort=stars&order=desc&per_page=15`)
  signal?.throwIfAborted()
  return {
    total: res.total_count,
    repos: res.items.map((r) => ({
      repo: r.full_name,
      url: r.html_url,
      description: r.description ?? '',
      stars: r.stargazers_count,
      updatedAt: r.pushed_at,
      license: r.license?.spdx_id && r.license.spdx_id !== 'NOASSERTION' ? r.license.spdx_id : null,
      branch: r.default_branch,
    })),
  }
}

const frontMatterField = (md: string, key: string) => {
  const fm = md.match(/^﻿?---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? ''
  const lines = fm.split(/\r?\n/)
  const i = lines.findIndex((l) => l.startsWith(`${key}:`))
  if (i < 0) return ''
  let value = lines[i].slice(key.length + 1).trim()
  if (/^[>|][-+]?$/.test(value)) {
    const block: string[] = []
    for (let j = i + 1; j < lines.length && /^\s+\S|^\s*$/.test(lines[j]); j++) block.push(lines[j].trim())
    value = block.join(' ')
  }
  return value.replace(/^["']|["']$/g, '').trim()
}

/** Lists the SKILL.md files in a repo found by live search and reads their briefs. */
export async function loadRepoSkills(r: LiveRepo, limit = 12): Promise<Pick<GhRepo, 'skills' | 'skillCount' | 'marketplace'>> {
  const tree = await json<{ tree: { path: string }[] }>(`${API}repos/${r.repo}/git/trees/${encodeURIComponent(r.branch)}?recursive=1`)
  const paths = tree.tree.map((t) => t.path)
  const skillPaths = paths.filter((p) => /(^|\/)SKILL\.md$/i.test(p) && !/(^|\/)(node_modules|test|tests|fixtures|examples?)\//i.test(p))
  const raw = `https://raw.githubusercontent.com/${r.repo}/${r.branch}/`
  const skills = await Promise.all(
    skillPaths.slice(0, limit).map(async (path) => {
      const md = await fetch(raw + path.split('/').map(encodeURIComponent).join('/'))
        .then((x) => (x.ok ? x.text() : ''))
        .catch(() => '')
      return {
        name: frontMatterField(md, 'name') || path.replace(/\/?SKILL\.md$/i, '').split('/').pop() || r.repo.split('/')[1],
        description: frontMatterField(md, 'description'),
        url: `https://github.com/${r.repo}/blob/${r.branch}/${path}`,
      }
    }),
  )
  return { skills: skills.filter((s) => s.description), skillCount: skillPaths.length, marketplace: paths.includes('.claude-plugin/marketplace.json') }
}
