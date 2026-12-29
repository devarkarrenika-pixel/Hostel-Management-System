import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';

export interface CarouselSlide {
  id: string;
  kicker: string;
  title: string;
  description: string;
  metric?: string;
  metricLabel?: string;
  image: string;
  imagePosition?: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  accent?: 'navy' | 'teal' | 'crimson';
}

export function HighlightCarousel({
  slides,
  autoPlayMs = 6000,
}: {
  slides: CarouselSlide[];
  autoPlayMs?: number;
}) {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const id = window.setInterval(() => {
      setIdx((prev) => (prev + 1) % slides.length);
    }, autoPlayMs);
    return () => window.clearInterval(id);
  }, [paused, slides.length, autoPlayMs]);

  const active = slides[idx] || slides[0];
  if (!active) return null;

  const scrimGradient =
    active.accent === 'crimson'
      ? 'from-[#2F110B]/94 via-[#1C2421]/82 to-[#1A382B]/48'
      : active.accent === 'teal'
      ? 'from-[#12271E]/94 via-[#1A382B]/80 to-[#1C2421]/45'
      : 'from-[#12271E]/95 via-[#1A382B]/80 to-[#1C2421]/42';

  return (
    <div
      className="relative overflow-hidden rounded-[3px] border border-[#DED8CA] bg-[#1A382B] min-h-[250px] sm:min-h-[270px] flex flex-col justify-between animate-card"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') setIdx((idx - 1 + slides.length) % slides.length);
        if (e.key === 'ArrowRight') setIdx((idx + 1) % slides.length);
      }}
      tabIndex={0}
      role="region"
      aria-roledescription="carousel"
      aria-label="Portal highlights"
    >
      {/* Background Photography with subtle zoom animation */}
      {slides.map((slide, i) => (
        <img
          key={slide.id}
          src={slide.image}
          alt={slide.title}
          referrerPolicy="no-referrer"
          className={`absolute inset-0 h-full w-full object-cover ${slide.imagePosition || 'object-center'} transition-opacity duration-700 ${
            i === idx ? 'opacity-100 carousel-zoom' : 'opacity-0 pointer-events-none'
          }`}
        />
      ))}

      {/* Measured Editorial Scrim */}
      <div className={`absolute inset-0 bg-gradient-to-r ${scrimGradient}`} />

      {/* Main Content */}
      <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 flex-1">
        <div key={active.id} className="max-w-2xl animate-view">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#E6B89C]">
            {active.kicker}
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-[2.45rem] font-bold text-[#F9F7F2] leading-[1.02] tracking-[-0.02em]">
            {active.title}
          </h2>
          <p className="mt-3 text-[15px] sm:text-[15.5px] text-[#E6E2D8] leading-relaxed max-w-xl">
            {active.description}
          </p>

          {(active.actionLabel || active.secondaryLabel) && (
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {active.actionLabel && active.onAction && (
                <button
                  type="button"
                  onClick={active.onAction}
                  className="group inline-flex items-center gap-2 px-5 py-2.5 text-[13.5px] font-semibold text-[#1A382B] bg-[#F9F7F2] hover:bg-white rounded-[2px] transition-colors whitespace-nowrap"
                >
                  <span>{active.actionLabel}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </button>
              )}
              {active.secondaryLabel && active.onSecondary && (
                <button
                  type="button"
                  onClick={active.onSecondary}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-[13.5px] font-semibold text-[#F9F7F2] bg-white/10 hover:bg-white/20 border border-[#DED8CA]/40 rounded-[2px] transition-colors whitespace-nowrap"
                >
                  {active.secondaryLabel}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Live Metric Readout */}
        {active.metric !== undefined && (
          <div className="hidden md:flex flex-col items-end justify-center shrink-0 text-right border-l border-[#DED8CA]/30 pl-8 py-2">
            <span className="font-mono tabular-nums text-5xl font-bold text-[#F9F7F2] tracking-tight">
              {active.metric}
            </span>
            {active.metricLabel && (
              <span className="mt-1 font-mono text-[11px] uppercase tracking-[0.1em] text-[#E6B89C] whitespace-nowrap">
                {active.metricLabel}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Bottom Line Stepper & Square Hairline Arrows */}
      <div className="relative z-10 px-6 sm:px-8 pb-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setIdx(i)}
              aria-label={`Go to slide ${i + 1}: ${s.title}`}
              className={`h-[2px] border-0 transition-all duration-300 ${
                i === idx ? 'w-11 bg-[#E6B89C]' : 'w-6 bg-white/35 hover:bg-white/65'
              }`}
            />
          ))}
          <span className="ml-2 font-mono text-[11px] text-[#DED8CA] tabular-nums">
            {String(idx + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIdx((idx - 1 + slides.length) % slides.length)}
            aria-label="Previous highlight"
            className="h-9 w-9 rounded-[2px] border border-white/30 bg-white/10 hover:bg-white/20 text-[#F9F7F2] grid place-items-center transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setIdx((idx + 1) % slides.length)}
            aria-label="Next highlight"
            className="h-9 w-9 rounded-[2px] border border-white/30 bg-white/10 hover:bg-white/20 text-[#F9F7F2] grid place-items-center transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Subtle Progress Bar */}
      {!paused && slides.length > 1 && (
        <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-white/10">
          <div key={idx} className="h-full bg-[#9A3412] carousel-progress" />
        </div>
      )}
    </div>
  );
}
