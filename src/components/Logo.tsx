/**
 * Logo do Pesquisômetro: um medidor (gauge) de opinião — arco em três
 * faixas (vermelho, âmbar e verde) com a agulha perto do centro.
 */
export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label="Pesquisômetro">
      <path d="M6.5 35.2 A18 18 0 0 1 14.6 20.9" fill="none" stroke="#e11d48" strokeWidth="5" strokeLinecap="round" />
      <path d="M17.2 19.4 A18 18 0 0 1 30.8 19.4" fill="none" stroke="#d97706" strokeWidth="5" strokeLinecap="round" />
      <path d="M33.4 20.9 A18 18 0 0 1 41.5 35.2" fill="none" stroke="#047857" strokeWidth="5" strokeLinecap="round" />
      <line x1="24" y1="36" x2="22.9" y2="23.4" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <circle cx="24" cy="36" r="3.4" fill="currentColor" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5 text-slate-900 dark:text-white">
      <LogoMark className="h-9 w-9 shrink-0" />
      <span className="text-xl font-extrabold tracking-tight">
        Pesquis<span className="text-emerald-700 dark:text-emerald-400">ô</span>metro
      </span>
    </span>
  );
}
