import { useEffect, useState } from 'react'
import { useCopy } from './useCopy'
import { brief, formatStars, githubFetchedAt, installFor, loadRepoSkills, searchGithub, topics, type GhRepo, type LiveRepo } from './github'

const topicFromUrl = () => {
  const t = new URLSearchParams(location.search).get('topic')
  return topics.some((x) => x.id === t) ? t! : topics[0].id
}

const since = (iso: string) => {
  const days = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 86_400_000))
  return days < 1 ? 'today' : days < 30 ? `${days}d ago` : days < 365 ? `${Math.round(days / 30)}mo ago` : `${Math.round(days / 365)}y ago`
}

type Live = { query: string; state: 'loading' } | { query: string; state: 'error'; message: string } | { query: string; state: 'done'; total: number; repos: LiveRepo[] }

export function Explorer() {
  const [topicId, setTopicId] = useState(topicFromUrl)
  const [query, setQuery] = useState('')
  const [live, setLive] = useState<Live | null>(null)
  const topic = topics.find((t) => t.id === topicId)!

  useEffect(() => {
    const url = new URL(location.href)
    url.searchParams.set('topic', topicId)
    history.replaceState(null, '', url)
  }, [topicId])

  const run = async (q: string) => {
    if (!q.trim()) return setLive(null)
    setLive({ query: q.trim(), state: 'loading' })
    try {
      const res = await searchGithub(q.trim())
      setLive({ query: q.trim(), state: 'done', ...res })
    } catch (e) {
      setLive({ query: q.trim(), state: 'error', message: (e as Error).message })
    }
  }

  return (
    <main>
      <section className="hero">
        <h1>Community skills on GitHub, sorted by stars.</h1>
        <p>
          Pick a field to see the most-starred Claude skill repos for it, with a one-line brief of every skill inside. Or
          search all of GitHub for something more specific.
        </p>
        <form
          className="gh-search"
          role="search"
          onSubmit={(e) => {
            e.preventDefault()
            run(query)
          }}
        >
          <label htmlFor="gh-q" className="sr-only">
            Search GitHub for Claude skills
          </label>
          <input id="gh-q" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search GitHub, e.g. stripe, n8n, accessibility" />
          <button className="primary" type="submit">
            Search
          </button>
        </form>
      </section>

      {live ? (
        <section aria-live="polite">
          <div className="list-head">
            <h2>
              {live.state === 'loading'
                ? `Searching GitHub for “${live.query}”…`
                : live.state === 'error'
                  ? `Couldn't search for “${live.query}”`
                  : `${live.total.toLocaleString()} repo${live.total === 1 ? '' : 's'} for “${live.query}”`}
            </h2>
            <button
              className="text-btn"
              onClick={() => {
                setLive(null)
                setQuery('')
              }}
            >
              Back to topics
            </button>
          </div>
          {live.state === 'error' && <p className="empty">{live.message}</p>}
          {live.state === 'done' && !live.repos.length && (
            <p className="empty">No skill repo on GitHub matches that yet. Try a broader word, or write the skill yourself in the Write your own tab.</p>
          )}
          {live.state === 'done' && (
            <ol className="repos">
              {live.repos.map((r) => (
                <LiveRepoCard key={r.repo} repo={r} />
              ))}
            </ol>
          )}
        </section>
      ) : (
        <section aria-live="polite">
          <div className="topic-bar" role="group" aria-label="Topic">
            {topics.map((t) => (
              <button key={t.id} aria-pressed={t.id === topicId} onClick={() => setTopicId(t.id)}>
                {t.label}
                <span title={`${t.repos.reduce((n, r) => n + r.skillCount, 0).toLocaleString()} skills`}>{t.repos.reduce((n, r) => n + r.skillCount, 0).toLocaleString()}</span>
              </button>
            ))}
          </div>
          <div className="list-head">
            <h2>
              Top {topic.label.toLowerCase()} skill repos
              <small>
                {topic.repos.reduce((n, r) => n + r.skillCount, 0).toLocaleString()} skills in {topic.repos.length} repos, out of{' '}
                {topic.total.toLocaleString()} tagged repos
              </small>
            </h2>
            <button className="text-btn" onClick={() => run(topic.label)}>
              Search GitHub live for “{topic.label}”
            </button>
          </div>
          <ol className="repos" key={topicId}>
            {topic.repos.map((r, i) => (
              <RepoCard key={r.repo} repo={r} rank={i + 1} />
            ))}
          </ol>
          <p className="fineprint">
            Stars and skills as of{' '}
            {new Date(githubFetchedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}. These are community repos, not
            reviewed by Anthropic or Skillshelf: read a skill before you install it.
          </p>
        </section>
      )}
    </main>
  )
}

function RepoHead({ repo, rank }: { repo: Pick<GhRepo, 'repo' | 'url' | 'stars' | 'description' | 'updatedAt' | 'license'>; rank?: number }) {
  const [owner, name] = repo.repo.split('/')
  return (
    <div className="repo-head">
      {rank && <span className="rank">{rank}</span>}
      <div>
        <h3>
          <a href={repo.url} target="_blank" rel="noreferrer">
            <span className="owner">{owner}/</span>
            {name}
          </a>
        </h3>
        {repo.description && <p className="desc">{repo.description}</p>}
        <p className="meta">
          Updated {since(repo.updatedAt)}
          {repo.license ? ` · ${repo.license}` : ''}
        </p>
      </div>
      <span className="stars" aria-label={`${repo.stars.toLocaleString()} stars on GitHub`} title={`${repo.stars.toLocaleString()} stars`}>
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path d="M8 .8l2.2 4.6 5 .7-3.6 3.5.9 5L8 12.2 3.5 14.6l.9-5L.8 6.1l5-.7z" fill="currentColor" />
        </svg>
        {formatStars(repo.stars)}
      </span>
    </div>
  )
}

function Install({ repo }: { repo: Pick<GhRepo, 'repo' | 'marketplace'> }) {
  const { copied, copy } = useCopy()
  const cmd = installFor(repo)
  if (!cmd)
    return (
      <p className="hint">
        No plugin marketplace in this repo. To install a skill, copy its folder into <code>~/.claude/skills/</code>.
      </p>
    )
  return (
    <div className="install">
      <button className="cmd" onClick={() => copy(cmd, repo.repo)} aria-label={`Copy command to add ${repo.repo} to Claude Code`}>
        <code>{cmd}</code>
        <span className="cmd-state">{copied === repo.repo ? 'Copied' : 'Copy'}</span>
      </button>
      <span className="hint">Adds the repo to Claude Code. Then install its plugins with /plugin.</span>
    </div>
  )
}

function SkillList({ repo }: { repo: Pick<GhRepo, 'repo' | 'url' | 'skills' | 'skillCount'> }) {
  const [open, setOpen] = useState<string | null>(null)
  const more = repo.skillCount - repo.skills.length
  return (
    <>
      <ul className="gh-skills">
        {repo.skills.map((s) => {
          const short = brief(s.description)
          const isOpen = open === s.url
          return (
            <li key={s.url}>
              <a className="gh-skill-name" href={s.url} target="_blank" rel="noreferrer">
                {s.name}
              </a>
              <p>{isOpen ? s.description : short}</p>
              {short !== s.description.replace(/\s+/g, ' ').trim() && (
                <button className="text-btn" onClick={() => setOpen(isOpen ? null : s.url)} aria-expanded={isOpen}>
                  {isOpen ? 'Less' : 'More'}
                </button>
              )}
            </li>
          )
        })}
      </ul>
      {more > 0 && (
        <a className="more" href={repo.url} target="_blank" rel="noreferrer">
          + {more.toLocaleString()} more skill{more === 1 ? '' : 's'} in this repo
        </a>
      )}
    </>
  )
}

function RepoCard({ repo, rank }: { repo: GhRepo; rank: number }) {
  return (
    <li className="repo">
      <RepoHead repo={repo} rank={rank} />
      <Install repo={repo} />
      <SkillList repo={repo} />
    </li>
  )
}

function LiveRepoCard({ repo }: { repo: LiveRepo }) {
  const [state, setState] = useState<'idle' | 'loading' | 'error' | Awaited<ReturnType<typeof loadRepoSkills>>>('idle')
  const [error, setError] = useState('')
  const load = async () => {
    setState('loading')
    try {
      setState(await loadRepoSkills(repo))
    } catch (e) {
      setError((e as Error).message)
      setState('error')
    }
  }
  return (
    <li className="repo">
      <RepoHead repo={repo} />
      {typeof state === 'object' ? (
        <>
          <Install repo={{ repo: repo.repo, marketplace: state.marketplace }} />
          {state.skills.length ? (
            <SkillList repo={{ ...repo, ...state }} />
          ) : (
            <p className="hint">No SKILL.md files found in this repo.</p>
          )}
        </>
      ) : (
        <div>
          <button className="ghost" onClick={load} disabled={state === 'loading'}>
            {state === 'loading' ? 'Reading skills…' : 'Show skills and briefs'}
          </button>
          {state === 'error' && <p className="err">{error}</p>}
        </div>
      )}
    </li>
  )
}
