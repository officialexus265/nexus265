"use client";

/**
 * Temporary isolation-test hero.
 * React Three Fiber and Drei are intentionally not imported here so the
 * homepage can be tested without loading the 3D renderer or its dependencies.
 * Restore the 3D experience after the runtime incompatibility is identified.
 */
export function Hero3DExperience() {
  return (
    <section className="relative isolate flex min-h-[560px] w-full items-center justify-center overflow-hidden bg-[#05050a] px-6 py-24 text-center sm:min-h-[680px]">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(99,102,241,0.24),transparent_60%)]"
      />
      <div className="relative mx-auto max-w-4xl">
        <p className="mb-5 text-sm font-semibold uppercase tracking-[0.28em] text-indigo-300">
          Nexus265
        </p>
        <h1 className="text-4xl font-bold tracking-tight text-white sm:text-6xl">
          Where ideas connect.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-slate-300 sm:text-lg">
          Explore digital products, websites and experiences built to turn ideas into reality.
        </p>
        <a
          href="#websites"
          className="mt-9 inline-flex items-center rounded-full border border-indigo-400/40 bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500"
        >
          Explore my work
        </a>
        <p className="mt-8 text-xs text-slate-500">
          Temporary non-3D diagnostic preview
        </p>
      </div>
    </section>
  );
}
