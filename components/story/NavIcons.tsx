/** Compact SVG icons for the wrap top bar. */

export function IconStory({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M5 4.5h10.5a2 2 0 0 1 2 2V19l-3-1.5L11.5 19 8.5 17.5 5.5 19V6.5a2 2 0 0 1 2-2" strokeLinejoin="round" />
      <path d="M9 8.5h6M9 12h4" strokeLinecap="round" />
    </svg>
  );
}

export function IconAnalytics({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M5 19V10M10.5 19V6M16 19v-8M21 19H3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconSpeaker({
  on,
  className = "h-4 w-4",
}: {
  on: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M4.5 9.5v5h3.2L13 19V5L7.7 9.5H4.5z" strokeLinejoin="round" />
      {on ? (
        <>
          <path d="M16 9.2a3.2 3.2 0 0 1 0 5.6" strokeLinecap="round" />
          <path d="M18.2 7a5.6 5.6 0 0 1 0 10" strokeLinecap="round" />
        </>
      ) : (
        <path d="M16.5 9.5 20 13m0-3.5L16.5 13" strokeLinecap="round" />
      )}
    </svg>
  );
}

export function IconPause({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="currentColor">
      <rect x="7" y="6" width="3.5" height="12" rx="0.6" />
      <rect x="13.5" y="6" width="3.5" height="12" rx="0.6" />
    </svg>
  );
}

export function IconPlay({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="currentColor">
      <path d="M8 5.8v12.4L18.2 12 8 5.8z" />
    </svg>
  );
}

export function IconShare({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="18" cy="5.5" r="2.2" />
      <circle cx="6" cy="12" r="2.2" />
      <circle cx="18" cy="18.5" r="2.2" />
      <path d="M8.1 11.1 15.8 6.9M8.1 12.9l7.7 4.2" strokeLinecap="round" />
    </svg>
  );
}
