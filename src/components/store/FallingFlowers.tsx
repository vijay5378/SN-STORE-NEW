'use client';

import { useEffect, useState } from 'react';

interface Petal {
  id: number;
  left: string;
  size: number;
  duration: string;
  delay: string;
  drift: string;
  color: string;
  opacity: number;
}

const PETAL_COLORS = ['#F7C5D3', '#E6D6F5', '#FCE4EC', '#F3D1DC', '#EADCF8'];

export function FallingFlowers() {
  const [petals, setPetals] = useState<Petal[]>([]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const generated: Petal[] = Array.from({ length: 16 }, (_, i) => ({
      id: i,
      left: `${(i * 6.3 + (i % 3) * 2.1) % 98}%`,
      size: 12 + (i % 4) * 3,
      duration: `${9 + (i % 5) * 2.2}s`,
      delay: `${-(i * 1.3)}s`,
      drift: `${(i % 2 === 0 ? 1 : -1) * (18 + (i % 3) * 10)}px`,
      color: PETAL_COLORS[i % PETAL_COLORS.length],
      opacity: 0.45 + (i % 3) * 0.12,
    }));
    setPetals(generated);
  }, []);

  if (petals.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden select-none"
    >
      {petals.map((petal) => (
        <span
          key={petal.id}
          className="sn-falling-petal absolute -top-8"
          style={
            {
              left: petal.left,
              width: `${petal.size}px`,
              height: `${petal.size}px`,
              opacity: petal.opacity,
              animationDuration: petal.duration,
              animationDelay: petal.delay,
              '--petal-drift': petal.drift,
            } as React.CSSProperties
          }
        >
          <svg viewBox="0 0 24 24" fill="none" className="w-full h-full drop-shadow-xs">
            <path
              d="M12 2C14.2 5.5 18 7.5 21 9.5C18.5 12 16.5 15.5 15 19.5C12.5 17 9.5 17 7 19.5C5.5 15.5 3.5 12 1 9.5C4 7.5 7.8 5.5 12 2Z"
              fill={petal.color}
            />
            <circle cx="12" cy="11.5" r="2" fill="#FFF7F2" fillOpacity="0.85" />
          </svg>
        </span>
      ))}
    </div>
  );
}
