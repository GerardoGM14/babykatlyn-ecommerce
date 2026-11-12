import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

type Tone = 'crema' | 'rosa' | 'cacao' | 'rosa-logo';

const tones: Record<Tone, string> = {
  crema: 'bg-crema text-cacao border-cacao',
  rosa: 'bg-rosa text-white border-rosa',
  cacao: 'bg-cacao text-white border-cacao',
  'rosa-logo': 'bg-rosa-logo text-rosa-oscuro border-rosa-logo',
};

/** Etiqueta tipo sticker, ligeramente girada. */
export function Sticker({ children, tone = 'crema', className }: { children: ReactNode; tone?: Tone; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex -rotate-3 items-center gap-1.5 rounded-full border-[1.5px] px-3 py-1 text-[12.5px] font-semibold',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
