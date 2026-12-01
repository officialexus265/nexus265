"use client";

import { Canvas } from "@react-three/fiber";

export function Hero3DCoreTest() {
  return (
    <section className="relative h-[80vh] min-h-[520px] w-full overflow-hidden bg-[#05050a]">
      <div className="absolute inset-0">
        <Canvas camera={{ position: [0, 0, 4], fov: 45 }}>
          <ambientLight intensity={0.8} />
          <directionalLight position={[3, 4, 5]} intensity={1.2} />
          <mesh rotation={[0.4, 0.6, 0]}>
            <boxGeometry args={[1.5, 1.5, 1.5]} />
            <meshStandardMaterial color="#6366f1" metalness={0.25} roughness={0.35} />
          </mesh>
        </Canvas>
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-8 z-10 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-indigo-200">
          Nexus265 renderer test
        </p>
        <p className="mt-2 text-xs text-slate-400">
          Minimal React Three Fiber scene — no Drei, motion, or application hooks
        </p>
      </div>
    </section>
  );
}
