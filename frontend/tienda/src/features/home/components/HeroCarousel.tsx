import { useEffect, useRef, useState } from 'react';
import { ArrowBubble, ArrowLeftIcon, ArrowRightIcon, buttonClasses, cn } from '@bk/ui';
import type { HeroSlide } from '@/features/store/model/types';

const INTERVAL_MS = 6000;

/** Isla: banner principal bajo el menú. Avanza solo; se pausa al pasar el mouse, al enfocar o con movimiento reducido. */
export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const reducedMotion = useRef(false);
  const count = slides.length;

  useEffect(() => {
    reducedMotion.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  useEffect(() => {
    if (paused || reducedMotion.current || count < 2) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [paused, count]);

  const go = (i: number) => setIndex((i + count) % count);
  const slide = slides[index];
  if (!slide) return null;

  return (
    <section
      aria-roledescription="carrusel"
      aria-label="Destacados"
      className="relative h-[clamp(440px,40vw,540px)] w-full overflow-hidden bg-rosa-logo"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {slides.map((s, i) => (
        <img
          key={s.id}
          src={s.image.url}
          alt={i === index ? s.image.alt : ''}
          aria-hidden={i !== index}
          loading={i === 0 ? 'eager' : 'lazy'}
          decoding="async"
          className={cn(
            'absolute inset-0 size-full object-cover transition-opacity duration-700',
            i === index ? 'opacity-100' : 'opacity-0',
          )}
          style={{ objectPosition: s.image.position }}
        />
      ))}

      <div
        aria-live={paused ? 'polite' : 'off'}
        className="absolute bottom-[clamp(16px,4vw,56px)] left-[clamp(16px,5vw,72px)] flex w-[440px] max-w-[calc(100%-32px)] flex-col items-start gap-3 rounded-[26px] bg-crema px-7 pt-7 pb-6"
      >
        <span className="-rotate-3 rounded-full bg-rosa-logo px-3 py-1 text-xs font-bold tracking-[0.08em] text-rosa-oscuro uppercase">
          {slide.tag}
        </span>
        <h1 className="text-[clamp(28px,3.2vw,40px)] leading-[1.1] font-semibold tracking-[-0.01em]">{slide.title}</h1>
        <p className="text-[15.5px] text-cacao-suave max-sm:hidden">{slide.text}</p>
        <a href={slide.cta.href} className={buttonClasses({ withArrow: true, className: 'mt-1' })}>
          {slide.cta.label}
          <ArrowBubble />
        </a>
      </div>

      {count > 1 && (
        <div className="absolute right-[clamp(16px,4vw,56px)] bottom-[clamp(16px,4vw,56px)] flex items-center gap-2.5 max-sm:top-4 max-sm:bottom-auto">
          <div className="hidden gap-1.5 rounded-full bg-crema px-3 py-2.5 sm:flex">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => go(i)}
                aria-label={`Ir al destacado ${i + 1}: ${s.tag}`}
                aria-current={i === index}
                className={cn(
                  'h-2 rounded-full transition-all',
                  i === index ? 'w-[22px] bg-rosa' : 'w-2 bg-rosa-corazon hover:bg-rosa',
                )}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label="Destacado anterior"
            className="grid size-[46px] place-items-center rounded-full bg-crema text-cacao hover:bg-rosa-niebla"
          >
            <ArrowLeftIcon size={18} strokeWidth={2} />
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            aria-label="Destacado siguiente"
            className="grid size-[46px] place-items-center rounded-full bg-cacao text-crema hover:bg-rosa-oscuro"
          >
            <ArrowRightIcon size={18} strokeWidth={2} />
          </button>
        </div>
      )}
    </section>
  );
}
