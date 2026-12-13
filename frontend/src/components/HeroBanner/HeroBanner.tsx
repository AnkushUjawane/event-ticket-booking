import type { ReactNode } from 'react';

export function HeroBanner({ children }: { children?: ReactNode }) {
  return (
    <section className="bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 text-white">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:py-20">
        <h1 className="max-w-2xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
          Find your next unforgettable event
        </h1>
        <p className="mt-4 max-w-xl text-lg text-indigo-100">
          Concerts, conferences, sports and theatre. Pick your seats and book in seconds.
        </p>
        {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
      </div>
    </section>
  );
}
