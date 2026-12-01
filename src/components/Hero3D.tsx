"use client";

import { useRef, useMemo, useState, Suspense, useEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Text,
  Float,
  RoundedBox,
  Image as DreiImage,
  Environment,
  ContactShadows,
  OrbitControls,
} from "@react-three/drei";
import * as THREE from "three";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { ArrowRight, Briefcase, Loader2 } from "lucide-react";
import { Website } from "@/types";
import { getPublicWebsites } from "@/data/websites";
import { useSettings } from "@/lib/settings";

// ----------------------------------------------------------------------
// Project Card in 3D space
// ----------------------------------------------------------------------
function ProjectCard({
  website,
  position,
  rotation,
  index,
  onClick,
}: {
  website: Website;
  position: [number, number, number];
  rotation: [number, number, number];
  index: number;
  onClick: (w: Website) => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  useFrame((state) => {
    if (!meshRef.current) return;
    const t = state.clock.elapsedTime;
    const baseScale = hovered ? 1.13 : 1;
    const breathe = 1 + Math.sin(t * 1.4 + index * 0.35) * 0.018;
    meshRef.current.scale.setScalar(baseScale * breathe);
  });

  return (
    <group position={position} rotation={rotation}>
      <Float speed={1.4} rotationIntensity={0.12} floatIntensity={0.35}>
        <mesh
          ref={meshRef}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            setHovered(false);
            document.body.style.cursor = "auto";
          }}
          onClick={(e) => {
            e.stopPropagation();
            onClick(website);
          }}
        >
          <RoundedBox args={[1.85, 1.18, 0.07]} radius={0.07} smoothness={4}>
            <meshStandardMaterial
              color={hovered ? "#1e1b4b" : "#0c0c14"}
              metalness={0.45}
              roughness={0.25}
              emissive={hovered ? "#3730a3" : "#0a0a12"}
              emissiveIntensity={hovered ? 0.55 : 0.15}
            />
          </RoundedBox>

          <DreiImage
            url={website.thumbnail}
            scale={[1.68, 0.88]}
            position={[0, 0.09, 0.04]}
            transparent
            opacity={0.97}
          />

          <Text
            position={[0, -0.49, 0.045]}
            fontSize={0.085}
            color="#e0e7ff"
            anchorX="center"
            anchorY="middle"
            maxWidth={1.65}
          >
            {website.title}
          </Text>
        </mesh>
      </Float>
    </group>
  );
}

// ----------------------------------------------------------------------
// Rotating ring of projects
// ----------------------------------------------------------------------
function ProjectRing({
  websites,
  onSelect,
  isDragging,
}: {
  websites: Website[];
  onSelect: (w: Website) => void;
  isDragging: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const rotationY = useRef(0);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    // Auto-rotate only when not dragging
    if (!isDragging) {
      rotationY.current += delta * 0.18;
    }

    groupRef.current.rotation.y = rotationY.current;

    // Subtle mouse tilt
    const mx = state.pointer.x * 0.12;
    const my = state.pointer.y * 0.07;
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      my,
      0.06
    );
    groupRef.current.rotation.z = THREE.MathUtils.lerp(
      groupRef.current.rotation.z,
      -mx * 0.25,
      0.06
    );
  });

  const radius = 3.75;
  const items = websites.slice(0, 10);

  return (
    <group ref={groupRef}>
      {items.map((website, i) => {
        const angle = (i / items.length) * Math.PI * 2;
        const x = Math.sin(angle) * radius;
        const z = Math.cos(angle) * radius;
        const y = Math.sin(angle * 2.2) * 0.18;

        const rotY = angle + Math.PI;

        return (
          <ProjectCard
            key={website.id}
            website={website}
            position={[x, y, z]}
            rotation={[0, rotY, 0]}
            index={i}
            onClick={onSelect}
          />
        );
      })}
    </group>
  );
}

// ----------------------------------------------------------------------
// Center text
// ----------------------------------------------------------------------
function CenterContent({ siteName, tagline }: { siteName: string; tagline: string }) {
  return (
    <group position={[0, 0.15, 0]}>
      <Text
        position={[0, 0.38, 0]}
        fontSize={0.2}
        color="#a5b4fc"
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.04}
      >
        {`I'm ${siteName}`}
      </Text>
      <Text
        position={[0, 0.05, 0]}
        fontSize={0.34}
        color="#f8fafc"
        anchorX="center"
        anchorY="middle"
        maxWidth={4.2}
      >
        A web designer.
      </Text>
      <Text
        position={[0, -0.32, 0]}
        fontSize={0.105}
        color="#94a3b8"
        anchorX="center"
        anchorY="middle"
        maxWidth={3.6}
      >
        {tagline}
      </Text>
    </group>
  );
}

// ----------------------------------------------------------------------
// Scene
// ----------------------------------------------------------------------
function Scene({
  websites,
  siteName,
  tagline,
  onSelect,
  isDragging,
  setIsDragging,
}: {
  websites: Website[];
  siteName: string;
  tagline: string;
  onSelect: (w: Website) => void;
  isDragging: boolean;
  setIsDragging: (v: boolean) => void;
}) {
  return (
    <>
      <ambientLight intensity={0.32} />
      <directionalLight position={[6, 9, 5]} intensity={1.15} color="#c7d2fe" />
      <pointLight position={[-5, 3, -3]} intensity={0.7} color="#818cf8" />
      <pointLight position={[4, -1, 5]} intensity={0.45} color="#22d3ee" />

      <CenterContent siteName={siteName} tagline={tagline} />
      <ProjectRing websites={websites} onSelect={onSelect} isDragging={isDragging} />

      <ContactShadows
        position={[0, -1.85, 0]}
        opacity={0.5}
        scale={14}
        blur={2.8}
        far={4.5}
      />

      <Environment preset="city" />

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        minPolarAngle={Math.PI / 2.6}
        maxPolarAngle={Math.PI / 1.85}
        onStart={() => setIsDragging(true)}
        onEnd={() => setIsDragging(false)}
        rotateSpeed={0.55}
      />
    </>
  );
}

// ----------------------------------------------------------------------
// Main exported component
// ----------------------------------------------------------------------
export function Hero3D() {
  const { settings, ready } = useSettings();
  const websites = useMemo(() => getPublicWebsites(), []);
  const [selected, setSelected] = useState<Website | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);

  const siteName = settings.siteName?.replace(/\.$/, "") || "Nexus";
  const tagline = settings.tagline || "where ideas connect.";

  // Small delay so the canvas doesn't flash white
  useEffect(() => {
    const t = setTimeout(() => setCanvasReady(true), 120);
    return () => clearTimeout(t);
  }, []);

  return (
    <section className="relative w-full h-[85vh] min-h-[640px] overflow-hidden bg-[#05050a]">
      {/* Background orbs */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-[520px] h-[520px] rounded-full bg-indigo-600/20 blur-[130px]" />
        <div className="absolute bottom-1/3 right-1/4 w-[420px] h-[420px] rounded-full bg-cyan-500/15 blur-[110px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] rounded-full bg-violet-500/10 blur-[90px]" />
      </div>

      {/* Loading indicator */}
      <AnimatePresence>
        {(!ready || !canvasReady) && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-30 flex items-center justify-center bg-[#05050a]"
          >
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
              <p className="text-sm text-slate-400">Loading 3D experience…</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3D Canvas */}
      <div className="absolute inset-0 z-10">
        <Canvas
          camera={{ position: [0, 0.9, 7.8], fov: 40 }}
          dpr={[1, 1.6]}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
          }}
          onCreated={() => setCanvasReady(true)}
        >
          <Suspense fallback={null}>
            <Scene
              websites={websites}
              siteName={siteName}
              tagline={tagline}
              onSelect={setSelected}
              isDragging={isDragging}
              setIsDragging={setIsDragging}
            />
          </Suspense>
        </Canvas>
      </div>

      {/* Overlay UI */}
      <div className="absolute inset-0 z-20 pointer-events-none flex flex-col justify-between">
        {/* Top badge */}
        <div className="pt-8 px-4 flex justify-center">
          <div className="pointer-events-auto inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-md text-sm text-indigo-200">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Portfolio websites in 2027
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="pb-10 px-4 flex flex-col items-center gap-4">
          <p className="text-sm text-slate-400 pointer-events-none">
            Drag to explore · Click any project
          </p>
          <div className="pointer-events-auto flex flex-wrap gap-3 justify-center">
            <Link
              href="#websites"
              className="btn-primary text-sm py-2.5 px-5 inline-flex items-center gap-2"
            >
              Browse all projects
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/contact#hire"
              className="btn-accent text-sm py-2.5 px-5 inline-flex items-center gap-2"
            >
              <Briefcase className="w-4 h-4" />
              Hire Me
            </Link>
          </div>
        </div>
      </div>

      {/* Selected project panel */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="absolute bottom-28 left-1/2 -translate-x-1/2 z-30 w-full max-w-md px-4"
          >
            <div className="bg-[#0f0f1a]/95 border border-white/10 rounded-2xl p-5 backdrop-blur-xl shadow-2xl">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-lg text-white">{selected.title}</h3>
                  <p className="mt-1 text-sm text-slate-400 line-clamp-2">
                    {selected.description}
                  </p>
                  {selected.tags && selected.tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {selected.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => setSelected(null)}
                  className="text-slate-500 hover:text-white transition text-lg leading-none"
                >
                  ✕
                </button>
              </div>
              <div className="mt-4 flex gap-2">
                {selected.liveUrl && (
                  <a
                    href={selected.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary text-xs py-2 px-4"
                  >
                    View live
                  </a>
                )}
                <Link
                  href="#websites"
                  className="btn-outline text-xs py-2 px-4"
                  onClick={() => setSelected(null)}
                >
                  More projects
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
