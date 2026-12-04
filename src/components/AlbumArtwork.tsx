/**
 * Bespoke vector album sleeves for the interactive Music & Lock Screen previews.
 * Replaces flat CSS gradients with photographic-feeling geometric record art.
 */
export function AlbumArtwork({
  trackId,
  className = "",
}: {
  trackId: string;
  className?: string;
}) {
  if (trackId === "cupertino-rain") {
    return (
      <svg
        viewBox="0 0 120 120"
        className={`block h-full w-full ${className}`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="cr-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0f2942" />
            <stop offset="52%" stopColor="#1b4d7a" />
            <stop offset="100%" stopColor="#070d17" />
          </linearGradient>
          <radialGradient id="cr-orb" cx="68%" cy="32%" r="45%">
            <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#0f2942" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="120" height="120" fill="url(#cr-bg)" />
        <circle cx="80" cy="40" r="46" fill="url(#cr-orb)" />
        <path
          d="M0 78 Q34 62 66 78 T120 74 L120 120 L0 120 Z"
          fill="#050810"
          fillOpacity="0.62"
        />
        <line x1="22" y1="18" x2="16" y2="54" stroke="#bae6fd" strokeOpacity="0.22" strokeWidth="1" />
        <line x1="48" y1="12" x2="42" y2="62" stroke="#bae6fd" strokeOpacity="0.16" strokeWidth="1" />
        <line x1="94" y1="24" x2="88" y2="68" stroke="#bae6fd" strokeOpacity="0.2" strokeWidth="1" />
        <circle cx="80" cy="40" r="14" fill="none" stroke="#e0f2fe" strokeOpacity="0.35" strokeWidth="0.9" />
      </svg>
    );
  }

  if (trackId === "amber-focus") {
    return (
      <svg
        viewBox="0 0 120 120"
        className={`block h-full w-full ${className}`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="af-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#451a03" />
            <stop offset="48%" stopColor="#9a3412" />
            <stop offset="100%" stopColor="#140702" />
          </linearGradient>
          <radialGradient id="af-sun" cx="50%" cy="54%" r="42%">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#f59e0b" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#7c2d12" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="120" height="120" fill="url(#af-bg)" />
        <circle cx="60" cy="64" r="44" fill="url(#af-sun)" />
        <rect x="0" y="72" width="120" height="48" fill="#0d0502" fillOpacity="0.58" />
        <line x1="18" y1="72" x2="102" y2="72" stroke="#fed7aa" strokeOpacity="0.4" strokeWidth="1" />
        <line x1="28" y1="80" x2="92" y2="80" stroke="#fed7aa" strokeOpacity="0.24" strokeWidth="1" />
        <line x1="40" y1="88" x2="80" y2="88" stroke="#fed7aa" strokeOpacity="0.16" strokeWidth="1" />
      </svg>
    );
  }

  // Default: Midnight Refraction
  return (
    <svg
      viewBox="0 0 120 120"
      className={`block h-full w-full ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="mr-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e1b4b" />
          <stop offset="50%" stopColor="#581c87" />
          <stop offset="100%" stopColor="#090714" />
        </linearGradient>
        <radialGradient id="mr-glow" cx="34%" cy="34%" r="54%">
          <stop offset="0%" stopColor="#f472b6" stopOpacity="0.92" />
          <stop offset="48%" stopColor="#818cf8" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#1e1b4b" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="120" height="120" fill="url(#mr-bg)" />
      <circle cx="44" cy="44" r="52" fill="url(#mr-glow)" />
      <circle cx="60" cy="60" r="36" fill="none" stroke="#ffffff" strokeOpacity="0.24" strokeWidth="1" />
      <circle cx="60" cy="60" r="22" fill="none" stroke="#ffffff" strokeOpacity="0.34" strokeWidth="0.9" />
      <circle cx="60" cy="60" r="7" fill="#ffffff" fillOpacity="0.88" />
    </svg>
  );
}
