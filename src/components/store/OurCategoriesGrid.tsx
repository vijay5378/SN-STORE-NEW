'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { HOMEPAGE_CATEGORY_TILES } from '@/lib/categories';

export function OurCategoriesGrid() {
  const [expanded, setExpanded] = useState(false);
  const visibleTiles = expanded ? HOMEPAGE_CATEGORY_TILES : HOMEPAGE_CATEGORY_TILES.slice(0, 9);

  return (
    <section
      aria-labelledby="our-categories-heading"
      className="bg-surface-container-lowest border-y border-outline-variant py-section-md"
    >
      <div className="max-w-5xl mx-auto px-3 sm:px-gutter-md lg:px-gutter-lg">
        <div className="text-center mb-gutter-lg sm:mb-gutter-xl">
          <h2
            id="our-categories-heading"
            className="font-headline text-headline-lg-mobile lg:text-headline-lg text-deep-brown tracking-wide"
          >
            Our Categories
          </h2>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:gap-5 lg:gap-7">
          {visibleTiles.map((tile) => (
            <Link
              key={tile.label}
              href={tile.href}
              className="group flex flex-col items-center text-center"
            >
              <div className="w-full aspect-square overflow-hidden rounded-[10px] border border-outline-variant/70 bg-soft-beige">
                <img
                  src={tile.image}
                  alt={tile.alt}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-[1.05] transition-transform duration-300 ease-out"
                />
              </div>
              <span className="mt-2 sm:mt-3 font-label text-[10px] sm:text-xs lg:text-sm font-bold tracking-wider uppercase text-deep-brown group-hover:text-primary transition-colors leading-tight">
                {tile.label}
              </span>
            </Link>
          ))}
        </div>

        {HOMEPAGE_CATEGORY_TILES.length > 9 && (
          <div className="mt-8 sm:mt-10 flex justify-center">
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              aria-expanded={expanded}
              className="inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-none border border-deep-brown bg-transparent text-deep-brown hover:bg-deep-brown hover:text-pure-white transition-colors font-label text-xs sm:text-sm font-semibold tracking-widest uppercase"
            >
              <span>{expanded ? 'VIEW LESS' : 'VIEW ALL'}</span>
              {expanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
