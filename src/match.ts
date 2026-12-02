import data from './skills.json'

export type Skill = (typeof data.skills)[number]
export const skills: Skill[] = data.skills
export const fetchedAt = data.fetchedAt
export const source = data.source

const STOP = new Set(
  'a an and are as at be but by can do for from get how i if in into is it its me my need of on or please so some that the their them then this to use using want we what when which with you your make create help build write turn'.split(
    ' ',
  ),
)

// Very small stemmer: enough to match "slides" with "slide" and "testing" with "test".
const stem = (w: string) => w.replace(/(ing|ers|er|es|s|ed)$/, '').replace(/(.)\1$/, '$1')

export const tokens = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/[\s-]+/)
    .filter((w) => w.length > 1 && !STOP.has(w))

// A few everyday words people type that the skill descriptions phrase differently.
const SYNONYMS: Record<string, string[]> = {
  powerpoint: ['pptx', 'presentation', 'slide', 'deck'],
  deck: ['pptx', 'presentation', 'slide'],
  presentation: ['pptx', 'slide', 'deck'],
  excel: ['xlsx', 'spreadsheet'],
  spreadsheet: ['xlsx', 'excel'],
  sheet: ['xlsx', 'spreadsheet'],
  word: ['docx', 'document'],
  website: ['frontend', 'web', 'html'],
  site: ['frontend', 'web'],
  landing: ['frontend', 'web'],
  ui: ['frontend', 'interface', 'design'],
  poster: ['canvas', 'design', 'art'],
  logo: ['design', 'brand', 'canvas'],
  gif: ['slack', 'animated'],
  api: ['claude', 'sdk'],
  test: ['webapp', 'playwright'],
  email: ['internal', 'comms'],
  newsletter: ['internal', 'comms'],
  mcp: ['server', 'tool'],
  skill: ['creator'],
  color: ['theme'],
  colour: ['theme'],
}

export type Match = { skill: Skill; score: number; hits: string[] }

const index = skills.map((s) => {
  const nameTerms = new Set(tokens(s.name).map(stem))
  const descTerms = tokens(s.description).map(stem)
  const freq = new Map<string, number>()
  for (const t of descTerms) freq.set(t, (freq.get(t) ?? 0) + 1)
  return { s, nameTerms, freq }
})

// How many skills mention each term: rare words count for more.
const df = new Map<string, number>()
for (const { freq, nameTerms } of index) for (const t of new Set([...freq.keys(), ...nameTerms])) df.set(t, (df.get(t) ?? 0) + 1)
const idf = (t: string) => Math.log(1 + skills.length / (df.get(t) ?? skills.length))

export function rank(query: string): Match[] {
  const raw = tokens(query)
  const terms = new Map<string, string>() // stemmed -> word the user typed
  for (const w of raw) {
    terms.set(stem(w), w)
    for (const syn of SYNONYMS[w] ?? SYNONYMS[stem(w)] ?? []) if (!terms.has(stem(syn))) terms.set(stem(syn), w)
  }
  if (!terms.size) return []

  return index
    .map(({ s, nameTerms, freq }) => {
      let score = 0
      const hits = new Set<string>()
      for (const [t, typed] of terms) {
        const inName = nameTerms.has(t) || s.name.includes(t)
        const inDesc = freq.get(t) ?? 0
        if (inName || inDesc) {
          score += idf(t) * ((inName ? 3 : 0) + Math.min(inDesc, 3))
          hits.add(typed)
        }
      }
      return { skill: s, score, hits: [...hits] }
    })
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score)
}

export const installCommand = (s: Skill) =>
  s.plugin ? `/plugin install ${s.plugin}@anthropic-agent-skills` : null
