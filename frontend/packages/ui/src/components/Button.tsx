import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../lib/cn';
import { ArrowRightIcon } from '../icons';

export type ButtonVariant = 'primary' | 'outline' | 'dark' | 'ghost';
export type ButtonSize = 'md' | 'sm';

const base =
  'inline-flex items-center justify-center rounded-full font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60';

const sizes: Record<ButtonSize, string> = {
  md: 'min-h-[50px] text-[15px]',
  sm: 'min-h-[42px] text-[14px]',
};

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-rosa text-white hover:bg-rosa-oscuro',
  outline: 'border-[1.5px] border-cacao text-cacao hover:bg-rosa-niebla',
  dark: 'bg-cacao text-crema hover:bg-rosa-oscuro',
  ghost: 'text-cacao hover:bg-rosa-niebla',
};

/**
 * Clases del botón píldora de la marca. Úsalas en un `<a>`, `<Link>` de react-router o `<button>`.
 * `withArrow`: el CTA principal lleva la flecha dentro de un círculo crema (ver `ArrowBubble`).
 */
export function buttonClasses({
  variant = 'primary',
  size = 'md',
  withArrow = false,
  className,
}: { variant?: ButtonVariant; size?: ButtonSize; withArrow?: boolean; className?: string } = {}) {
  const padding = withArrow ? 'gap-3.5 py-1.5 pr-1.5 pl-6' : size === 'sm' ? 'gap-2 px-4' : 'gap-2 px-[22px]';
  return cn(base, sizes[size], variants[variant], padding, className);
}

/** Círculo con flecha para el CTA principal. */
export function ArrowBubble({ tone = 'light' }: { tone?: 'light' | 'rosa' }) {
  return (
    <span
      className={cn(
        'grid size-10 shrink-0 place-items-center rounded-full',
        tone === 'light' ? 'bg-crema text-rosa' : 'bg-rosa text-white',
      )}
    >
      <ArrowRightIcon size={18} />
    </span>
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  withArrow?: boolean;
  icon?: ReactNode;
};

export function Button({ variant, size, withArrow, icon, className, children, type = 'button', ...rest }: ButtonProps) {
  return (
    <button type={type} className={buttonClasses({ variant, size, withArrow, className })} {...rest}>
      {icon}
      {children}
      {withArrow && <ArrowBubble />}
    </button>
  );
}
