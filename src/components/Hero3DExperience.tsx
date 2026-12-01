"use client";

import dynamic from "next/dynamic";

// Diagnostic only: test the React Three Fiber renderer without Drei or
// application-specific hooks. This file must not be merged to production.
const Hero3DCoreTest = dynamic(
  () => import("./Hero3DCoreTest").then((module) => module.Hero3DCoreTest),
  { ssr: false }
);

export function Hero3DExperience() {
  return <Hero3DCoreTest />;
}
