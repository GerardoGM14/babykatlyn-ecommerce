import { cn } from '../lib/cn';

/** Bloque de carga: pulso de opacidad, sin degradados. Tamaño y forma vía className. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn('block animate-pulse-soft rounded-full bg-skeleton', className)} />;
}
