"use client";

import React, { useState } from "react";

type ReactInternals = {
  ReactCurrentBatchConfig?: unknown;
  [key: string]: unknown;
};

type DiagnosticCanvasProps = React.PropsWithChildren<{
  camera?: {
    position: [number, number, number];
    fov: number;
  };
}>;

export function Hero3DCoreTest() {
  const [CanvasComponent, setCanvasComponent] =
    useState<React.ComponentType<DiagnosticCanvasProps> | null>(null);
  const [loadError, setLoadError] = useState("");

  const internals = (
    React as unknown as {
      __SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED?: ReactInternals;
    }
  ).__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED;

  const report = {
    reactVersion: React.version,
    hasReactInternals: Boolean(internals),
    internalKeys: internals ? Object.keys(internals) : [],
    hasReactCurrentBatchConfig: Boolean(internals?.ReactCurrentBatchConfig),
  };

  async function loadRenderer() {
    setLoadError("");
    try {
      const fiber = await import("@react-three/fiber");
      setCanvasComponent(
        () => fiber.Canvas as unknown as React.ComponentType<DiagnosticCanvasProps>,
      );
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : String(error));
    }
  }

  return (
    <main className="min-h-screen bg-[#05050a] p-6 text-white">
      <h1 className="text-xl font-semibold">Nexus265 React diagnostics</h1>
      <p className="mt-2 text-sm text-slate-300">
        React internals are inspected before React Three Fiber is loaded.
      </p>
      <pre className="mt-5 overflow-auto rounded-lg bg-slate-900 p-4 text-xs">
        {JSON.stringify(report, null, 2)}
      </pre>
      <button
        type="button"
        onClick={loadRenderer}
        className="mt-5 rounded-lg bg-indigo-600 px-4 py-3 font-semibold"
      >
        Load React Three Fiber test
      </button>
      {loadError ? (
        <pre className="mt-4 whitespace-pre-wrap text-sm text-red-300">
          Renderer import failed: {loadError}
        </pre>
      ) : null}
      {CanvasComponent ? (
        <div className="mt-6 h-[60vh] overflow-hidden rounded-lg">
          <CanvasComponent camera={{ position: [0, 0, 4], fov: 45 }}>
            <ambientLight intensity={0.8} />
            <directionalLight position={[3, 4, 5]} intensity={1.2} />
            <mesh rotation={[0.4, 0.6, 0]}>
              <boxGeometry args={[1.5, 1.5, 1.5]} />
              <meshStandardMaterial
                color="#6366f1"
                metalness={0.25}
                roughness={0.35}
              />
            </mesh>
          </CanvasComponent>
        </div>
      ) : null}
    </main>
  );
}
