// Ace: eine lebendige Spielkarte mit Gesicht und Stern – eigene Figur.
export default function AceFigur({ klein }) {
  return (
    <svg className="ace" viewBox="0 0 200 200" role="img" aria-label="Ace, dein Lerncoach" style={klein ? { maxWidth: 40 } : undefined}>
      <ellipse cx="100" cy="190" rx="62" ry="8" fill="var(--line)" />
      <g transform="rotate(-6 100 100)">
        <rect x="38" y="22" width="124" height="160" rx="22" fill="var(--blue)" />
        <rect x="48" y="32" width="104" height="140" rx="16" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="3" />
        <path d="M62 44l5 10 11 1.5-8 7.5 2 11-10-5.5-10 5.5 2-11-8-7.5 11-1.5z" fill="var(--yel)" />
        <circle cx="76" cy="104" r="16" fill="#fff" /><circle cx="124" cy="104" r="16" fill="#fff" />
        <circle cx="80" cy="107" r="7.5" fill="#18203a" /><circle cx="128" cy="107" r="7.5" fill="#18203a" />
        <circle cx="83" cy="104" r="2.4" fill="#fff" /><circle cx="131" cy="104" r="2.4" fill="#fff" />
        <path d="M60 84q16-10 30 0M110 84q16-10 30 0" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" />
        <ellipse className="mund" cx="100" cy="138" rx="15" ry="9" fill="#18203a" />
        <path d="M136 160l4 8 9 1-6.5 6 1.5 9-8-4.5-8 4.5 1.5-9-6.5-6 9-1z" fill="var(--yel)" transform="rotate(180 140 170)" />
      </g>
    </svg>
  );
}
