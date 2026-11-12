import type { ReactNode } from 'react';

/** Subraya una palabra del título con el trazo tipo plumón de la marca. */
export function Highlight({ children }: { children: ReactNode }) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      {children}
      <svg
        viewBox="0 0 200 14"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="absolute -bottom-1.5 -left-[2%] h-3 w-[104%] text-rosa-corazon"
      >
        <path d="M3 9c40-6 90-7 194-3" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
      </svg>
    </span>
  );
}
