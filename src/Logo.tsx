/** The Skillshelf mark: an S built from shelf boards, with a spark for the skill. Same drawing as public/favicon.svg. */
export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="15" fill="var(--amber)" />
      <g transform="translate(0 2)" fill="none" stroke="var(--amber-ink)" strokeLinecap="round" strokeLinejoin="round">
        <path d="M41 19H23.5a4.5 4.5 0 0 0-4.5 4.5v1a4.5 4.5 0 0 0 4.5 4.5h17a4.5 4.5 0 0 1 4.5 4.5v1a4.5 4.5 0 0 1-4.5 4.5H19" strokeWidth="7" />
        <path d="M15 48h34" strokeWidth="4" opacity=".45" />
        <path className="logo-spark" d="M50 9c.7 3.6 1.4 4.3 5 5-3.6.7-4.3 1.4-5 5-.7-3.6-1.4-4.3-5-5 3.6-.7 4.3-1.4 5-5z" fill="var(--amber-ink)" stroke="none" />
      </g>
    </svg>
  )
}
