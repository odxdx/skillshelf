import { useEffect, useMemo, useState } from 'react'
import { fetchedAt, installCommand, rank, skills, source, type Skill } from './match'
import { Explorer } from './Explorer'
import { Guide } from './guide/Guide'
import { Logo } from './Logo'
import { omarSays } from './livingPortrait'
import { Signature, type SignatureLines } from './Signature'
import './signature.css'
import { useCopy } from './useCopy'

type Tab = 'find' | 'github' | 'build'
const TABS: Tab[] = ['find', 'github', 'build']
const tabFromHash = (): Tab => (TABS.find((t) => `#${t}` === location.hash) ?? 'find')
/** What Omar says in the corner. He wears the librarian look here: tweed, a cream knit and round glasses. */
const OMAR: SignatureLines = {
  greet: 'Hi, I’m Omar. I built Skillshelf. Say what you want Claude to do and it finds the skill for it.',
  idle: [
    'Stuck? Click one of the example jobs under the search box.',
    'No skill for your job? The Write your own tab turns your description into a SKILL.md.',
    'Browse GitHub sorts community skills by stars. Read one before you install it.',
  ],
  about: [
    'Skillshelf ranks the public Claude skills against your words, then hands you the install command.',
    'The GitHub tab lists community skill repos by topic, with a short brief of every skill inside.',
    'It is a static site: the skill lists are fetched at build time, so searching never waits on a server.',
  ],
}
const TAB_NOTES: Record<Tab, string> = {
  find: 'Back to the official skills. Describe the job in plain words.',
  github: 'Community repos, most stars first. Pick a topic up top.',
  build: 'Describe the job and I’ll draft the SKILL.md. The preview updates as you type.',
}

const IDEAS = ['make a slide deck from my notes', 'fill in a PDF form', 'build a landing page that looks designed', 'test my web app in a browser', 'write an MCP server', 'an Excel budget with formulas']


export default function App() {
  const [tab, setTab] = useState<Tab>(tabFromHash)
  const [draftDescription, setDraftDescription] = useState('')

  useEffect(() => {
    history.replaceState(null, "", `${location.pathname}${location.search}#${tab}`)
  }, [tab])
  const pick = (t: Tab) => {
    if (t !== tab) omarSays(TAB_NOTES[t])
    setTab(t)
  }

  return (
    <div className="page">
      <header className="top">
        <a className="brand" href="/" aria-label="Skillshelf home">
          <Logo />
          <span>
            Skill<b>shelf</b>
          </span>
        </a>
        <nav className="tabs" role="tablist" aria-label="Tools">
          <button role="tab" aria-selected={tab === 'find'} onClick={() => pick('find')}>
            Official skills
          </button>
          <button role="tab" aria-selected={tab === 'github'} onClick={() => pick('github')}>
            Browse GitHub
          </button>
          <button role="tab" aria-selected={tab === 'build'} onClick={() => pick('build')}>
            Write your own
          </button>
        </nav>
      </header>

      {tab === 'github' ? (
        <Explorer />
      ) : tab === 'find' ? (
        <Finder
          onBuild={(desc) => {
            setDraftDescription(desc)
            pick('build')
          }}
        />
      ) : (
        <Builder initialDescription={draftDescription} />
      )}

      <footer className="foot">
        <p>
          Skills come from the public{' '}
          <a href={`https://github.com/${source}`} target="_blank" rel="noreferrer">
            {source}
          </a>{' '}
          repository and from public GitHub repos tagged claude-skills, refreshed on every deploy (last: {new Date(fetchedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}).
          Not affiliated with Anthropic.
        </p>
        <p>
          Built by{' '}
          <a href="https://github.com/odxdx" target="_blank" rel="noreferrer">
            Omar Waleed
          </a>
          .{' '}
          <a href="https://github.com/odxdx/skillshelf" target="_blank" rel="noreferrer">
            Source code
          </a>{' '}
          (MIT). Dewey, the bookcase in the corner, is built in code with{' '}
          <a href="https://threejs.org" target="_blank" rel="noreferrer">
            three.js
          </a>{' '}
          (MIT): no third-party model.
        </p>
      </footer>
      <Signature lines={OMAR} profile="https://github.com/odxdx" />
      <Guide />
    </div>
  )
}

/* ---------------- Finder ---------------- */

function Finder({ onBuild }: { onBuild: (description: string) => void }) {
  const [query, setQuery] = useState(() => new URLSearchParams(location.search).get('q') ?? '')
  const [plugin, setPlugin] = useState('all')
  const matches = useMemo(() => rank(query), [query])
  const plugins = useMemo(() => ['all', ...new Set(skills.map((s) => s.plugin ?? 'other'))], [])
  const searching = query.trim().length > 0

  useEffect(() => {
    const url = new URL(location.href)
    if (query.trim()) url.searchParams.set('q', query.trim())
    else url.searchParams.delete('q')
    history.replaceState(null, '', url)
  }, [query])

  const list: { skill: Skill; hits: string[] }[] = searching
    ? matches
    : skills.filter((s) => plugin === 'all' || (s.plugin ?? 'other') === plugin).map((s) => ({ skill: s, hits: [] }))

  return (
    <main>
      <section className="hero">
        <h1>Describe the job. Get the Claude skill for it.</h1>
        <p>
          Skills are folders of instructions Claude loads when a task needs them. Say what you want done and Skillshelf
          finds the matching one, with the command to install it in Claude Code.
        </p>
        <label htmlFor="q" className="sr-only">
          What do you want Claude to do?
        </label>
        <textarea
          id="q"
          rows={2}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. turn my meeting notes into a slide deck"
          autoFocus
        />
        <div className="ideas">
          {IDEAS.map((i) => (
            <button key={i} onClick={() => setQuery(i)}>
              {i}
            </button>
          ))}
        </div>
      </section>

      <section aria-live="polite">
        <div className="list-head">
          <h2>
            {searching
              ? matches.length
                ? `${matches.length} skill${matches.length > 1 ? 's' : ''} match`
                : 'No skill matches yet'
              : `All ${skills.length} skills`}
          </h2>
          {!searching && (
            <div className="filter" role="group" aria-label="Filter by plugin">
              {plugins.map((p) => (
                <button key={p} aria-pressed={plugin === p} onClick={() => setPlugin(p)}>
                  {p === 'all' ? 'All' : p}
                </button>
              ))}
            </div>
          )}
        </div>

        {searching && matches.length === 0 ? (
          <div className="empty">
            <p>
              Nothing on the shelf covers <strong>“{query.trim()}”</strong>. Try simpler words like “pdf”, “slides” or
              “website”, or write a skill for it yourself.
            </p>
            <button className="primary" onClick={() => onBuild(query.trim())}>
              Write a skill for this
            </button>
          </div>
        ) : (
          <ol className="results">
            {list.map(({ skill, hits }, i) => (
              <SkillRow key={skill.id} skill={skill} hits={hits} best={searching && i === 0} />
            ))}
          </ol>
        )}
      </section>
    </main>
  )
}

function highlight(text: string, hits: string[]) {
  if (!hits.length) return text
  const re = new RegExp(`\\b(${hits.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, Math.max(3, h.length - 2))).join('|')})\\w*`, 'gi')
  const parts: (string | React.ReactElement)[] = []
  let last = 0
  for (const m of text.matchAll(re)) {
    parts.push(text.slice(last, m.index))
    parts.push(<mark key={m.index}>{m[0]}</mark>)
    last = (m.index ?? 0) + m[0].length
  }
  parts.push(text.slice(last))
  return parts
}

function SkillRow({ skill, hits, best }: { skill: Skill; hits: string[]; best: boolean }) {
  const [open, setOpen] = useState(false)
  const { copied, copy } = useCopy()
  const cmd = installCommand(skill)
  const long = skill.description.length > 220
  return (
    <li className={`skill ${best ? 'best' : ''}`}>
      <div className="skill-main">
        <div className="skill-title">
          <h3>{skill.name}</h3>
          {best && <span className="best-tag">Best match</span>}
        </div>
        <p className="desc">
          {highlight(open || !long ? skill.description : `${skill.description.slice(0, 220).trimEnd()}…`, hits)}
        </p>
        {long && (
          <button className="text-btn" onClick={() => setOpen(!open)} aria-expanded={open}>
            {open ? 'Show less' : 'Read full description'}
          </button>
        )}
        <p className="meta">
          {skill.lines} lines of instructions{skill.files ? `, plus ${skill.files} supporting file${skill.files > 1 ? 's' : ''}` : ''}
          {skill.license ? ` · ${skill.license.length > 40 ? 'see license' : skill.license}` : ''}
        </p>
      </div>
      <div className="skill-side">
        {cmd ? (
          <>
            <span className="side-label">Install in Claude Code</span>
            <button className="cmd" onClick={() => copy(cmd, skill.id)} aria-label={`Copy install command for ${skill.name}`}>
              <code>{cmd}</code>
              <span className="cmd-state">{copied === skill.id ? 'Copied' : 'Copy'}</span>
            </button>
            <span className="hint">
              Run <code>/plugin marketplace add anthropics/skills</code> once first.
            </span>
          </>
        ) : (
          <span className="hint">Not part of a plugin yet. Copy the folder into ~/.claude/skills/.</span>
        )}
        <a href={skill.url} target="_blank" rel="noreferrer">
          Read the SKILL.md
        </a>
      </div>
    </li>
  )
}

/* ---------------- Builder ---------------- */

const NAME_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/

function Builder({ initialDescription }: { initialDescription: string }) {
  const [name, setName] = useState('')
  const [what, setWhat] = useState(initialDescription)
  const [when, setWhen] = useState('')
  const [steps, setSteps] = useState('1. \n2. \n3. ')
  const [rules, setRules] = useState('')
  const [touched, setTouched] = useState(false)
  const { copied, copy } = useCopy()

  const whatText = what.trim().replace(/\.$/, '')
  const description = [whatText.charAt(0).toUpperCase() + whatText.slice(1), when.trim() && `Use when ${when.trim().replace(/^use when\s*/i, '').replace(/\.$/, '')}`]
    .filter(Boolean)
    .join('. ')
    .concat(what.trim() || when.trim() ? '.' : '')

  const errors: Record<string, string> = {}
  if (!name) errors.name = 'Give the skill a name.'
  else if (name.length > 64) errors.name = 'Keep the name to 64 characters or fewer.'
  else if (!NAME_RE.test(name)) errors.name = 'Use lowercase letters, numbers and single hyphens, like weekly-report.'
  if (!what.trim()) errors.what = 'Say what the skill does in one sentence.'
  if (!when.trim()) errors.when = 'Say when Claude should reach for it. This is how Claude decides to load the skill.'
  if (description.length > 1024) errors.what = `The description is ${description.length} characters. The limit is 1024.`
  if (/[<>]/.test(description)) errors.what = 'Remove < and > from the description.'
  const valid = Object.keys(errors).length === 0

  const title = name ? name.split('-').map((w) => w[0]?.toUpperCase() + w.slice(1)).join(' ') : 'My skill'
  const stepLines = steps
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l) => l.replace(/^\d+\.\s*/, '').trim())
  const ruleLines = rules
    .split('\n')
    .map((l) => l.trim().replace(/^[-*]\s*/, ''))
    .filter(Boolean)

  const md = [
    '---',
    `name: ${name || 'my-skill'}`,
    `description: ${description || 'What this skill does. Use when …'}`,
    '---',
    '',
    `# ${title}`,
    '',
    '## Steps',
    '',
    ...(stepLines.length ? stepLines : ['1. Describe the first step.']),
    ...(ruleLines.length ? ['', '## Rules', '', ...ruleLines.map((r) => `- ${r}`)] : []),
    '',
  ].join('\n')

  const download = () => {
    const url = URL.createObjectURL(new Blob([md], { type: 'text/markdown' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: 'SKILL.md' })
    a.click()
    URL.revokeObjectURL(url)
  }

  const show = (k: string) => (touched || k === 'name' ? errors[k] : undefined)

  return (
    <main className="builder">
      <section className="hero">
        <h1>Write a SKILL.md in two minutes.</h1>
        <p>
          Fill in the form and the file builds itself on the right, following the{' '}
          <a href="https://github.com/anthropics/skills/tree/main/spec" target="_blank" rel="noreferrer">
            Agent Skills format
          </a>
          . Save it as <code>~/.claude/skills/{name || 'your-skill'}/SKILL.md</code> and Claude Code picks it up.
        </p>
      </section>
      <div className="build-grid">
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault()
            setTouched(true)
          }}
          noValidate
        >
          <label className="field">
            <span>Name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
              placeholder="weekly-report"
              aria-invalid={!!show('name') && !!name}
              maxLength={70}
            />
            <small className={name && errors.name ? 'err' : 'help'}>
              {name && errors.name ? errors.name : 'Lowercase with hyphens. Also the folder name.'}
            </small>
          </label>
          <label className="field">
            <span>What does it do?</span>
            <textarea rows={2} value={what} onChange={(e) => setWhat(e.target.value)} placeholder="Turns raw sales numbers into a one-page weekly report" aria-invalid={!!show('what')} />
            {show('what') && <small className="err">{show('what')}</small>}
          </label>
          <label className="field">
            <span>When should Claude use it?</span>
            <textarea rows={2} value={when} onChange={(e) => setWhen(e.target.value)} placeholder="the user shares a CSV of sales or asks for a weekly summary" aria-invalid={!!show('when')} />
            {show('when') ? <small className="err">{show('when')}</small> : <small className="help">Name the words and files that should trigger it.</small>}
          </label>
          <label className="field">
            <span>Steps Claude should follow</span>
            <textarea rows={5} value={steps} onChange={(e) => setSteps(e.target.value)} />
          </label>
          <label className="field">
            <span>Rules (optional, one per line)</span>
            <textarea rows={3} value={rules} onChange={(e) => setRules(e.target.value)} placeholder={'Always show totals in EGP\nNever invent numbers that are not in the file'} />
          </label>
          <p className="counter">
            Description: {description.length} / 1024 characters
          </p>
        </form>

        <section className="preview" aria-label="SKILL.md preview">
          <div className="preview-head">
            <span>SKILL.md</span>
            <div>
              <button
                className="text-btn"
                onClick={() => {
                  setTouched(true)
                  if (valid) copy(md, 'md')
                }}
              >
                {copied === 'md' ? 'Copied' : 'Copy'}
              </button>
              <button
                className="primary small"
                onClick={() => {
                  setTouched(true)
                  if (valid) download()
                }}
              >
                Download
              </button>
            </div>
          </div>
          {touched && !valid && <p className="preview-err">Fix the highlighted fields before saving the file.</p>}
          <pre>
            <code>{md}</code>
          </pre>
        </section>
      </div>
    </main>
  )
}
