"use client";

import { useRef, useMemo, useState, Suspense } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Text,
  Float,
  RoundedBox,
  Image as DreiImage,
  Environment,
  ContactShadows,
  Html,
} from "@react-three/drei";
import * as THREE from "three";
import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowRight, Briefcase } from "lucide-react";
import { Website } from "@/types";
import { getPublicWebsites } from "@/data/websites";

// ----------------------------------------------------------------------
// Project Card in 3D space
// ----------------------------------------------------------------------
function ProjectCard({
  website,
  position,
  rotation,
  index,
  total,
  onClick,
}: {
  website: Website;
  position: [number, number, number];
  rotation: [number, number, number];
  index: number;
  total: number;
  onClick: (w: Website) => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  useFrame((state) => {
    if (!meshRef.current) return;
    // Subtle breathing scale
    const t = state.clock.elapsedTime;
    const baseScale = hovered ? 1.12 : 1;
    const breathe = 1 + Math.sin(t * 1.5 + index * 0.4) * 0.015;
    meshRef.current.scale.setScalar(baseScale * breathe);
  });

  return (
    <group position={position} rotation={rotation}>
      <Float speed={1.5} rotationIntensity={0.15} floatIntensity={0.4}>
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
          {/* Card background */}
          <RoundedBox args={[1.8, 1.15, 0.06]} radius={0.06} smoothness={4}>
            <meshStandardMaterial
              color={hovered ? "#1e1b4b" : "#0f0f1a"}
              metalness={0.4}
              roughness={0.3}
              emissive={hovered ? "#312e81" : "#000000"}
              emissiveIntensity={hovered ? 0.4 : 0}
            />
          </RoundedBox>

          {/* Thumbnail */}
          <DreiImage
            url={website.thumbnail}
            scale={[1.65, 0.85]}
            position={[0, 0.08, 0.035]}
            transparent
            opacity={0.95}
          />

          {/* Title label */}
          <Text
            position={[0, -0.48, 0.04]}
            fontSize={0.09}
            color="#e0e7ff"
            anchorX="center"
            anchorY="middle"
            maxWidth={1.6}
            font="/fonts/inter-medium.woff" // fallback will use default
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
}: {
  websites: Website[];
  onSelect: (w: Website) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const { viewport } = useThree();

  // Auto-rotate slowly + respond to mouse
  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;

    // Continuous slow rotation
    groupRef.current.rotation.y = t * 0.12;

    // Subtle tilt based on mouse
    const mx = state.pointer.x * 0.15;
    const my = state.pointer.y * 0.08;
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      my,
      0.05
    );
    groupRef.current.rotation.z = THREE.MathUtils.lerp(
      groupRef.current.rotation.z,
      -mx * 0.3,
      0.05
    );
  });

  const radius = 3.6;
  const items = websites.slice(0, 10); // max 10 for performance

  return (
    <group ref={groupRef}>
      {items.map((website, i) => {
        const angle = (i / items.length) * Math.PI * 2;
        const x = Math.sin(angle) * radius;
        const z = Math.cos(angle) * radius;
        const y = Math.sin(angle * 2) * 0.15; // slight wave

        // Face the center
        const rotY = angle + Math.PI;

        return (
          <ProjectCard
            key={website.id}
            website={website}
            position={[x, y, z]}
            rotation={[0, rotY, 0]}
            index={i}
            total={items.length}
            onClick={onSelect}
          />
        );
      })}
    </group>
  );
}

// ----------------------------------------------------------------------
// Center text + ambient
// ----------------------------------------------------------------------
function CenterContent({ siteName, tagline }: { siteName: string; tagline: string }) {
  return (
    <group position={[0, 0.2, 0]}>
      <Text
        position={[0, 0.35, 0]}
        fontSize={0.22}
        color="#a5b4fc"
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.05}
      >
        {`I'm ${siteName}`}
      </Text>
      <Text
        position={[0, 0.05, 0]}
        fontSize={0.32}
        color="#f8fafc"
        anchorX="center"
        anchorY="middle"
        maxWidth={4}
      >
        A web designer.
      </Text>
      <Text
        position={[0, -0.28, 0]}
        fontSize={0.11}
        color="#94a3b8"
        anchorX="center"
        anchorY="middle"
        maxWidth={3.5}
      >
        {tagline}
      </Text>
    </group>
  );
}

// ----------------------------------------------------------------------
// Main Scene
// ----------------------------------------------------------------------
function Scene({
  websites,
  siteName,
  tagline,
  onSelect,
}: {
  websites: Website[];
  siteName: string;
  tagline: string;
  onSelect: (w: Website) => void;
}) {
  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.35} />
      <directionalLight position={[5, 8, 5]} intensity={1.2} color="#c7d2fe" />
      <pointLight position={[-4, 3, -2]} intensity={0.8} color="#818cf8" />
      <pointLight position={[3, -2, 4]} intensity={0.5} color="#22d3ee" />

      <CenterContent siteName={siteName} tagline={tagline} />
      <ProjectRing websites={websites} onSelect={onSelect} />

      {/* Soft ground shadow */}
      <ContactShadows
        position={[0, -1.8, 0]}
        opacity={0.45}
        scale={12}
        blur={2.5}
        far={4}
      />

      {/* Subtle environment for reflections */}
      <Environment preset="city" />
    </>
  );
}

// ----------------------------------------------------------------------
// Exported Hero3D component
// ----------------------------------------------------------------------
export function Hero3D() {
  const websites = useMemo(() => getPublicWebsites(), []);
  const [selected, setSelected] = useState<Website | null>(null);

  // Fallbacks matching current site
  const siteName = "Nexus";
  const tagline = "where ideas connect.";

  return (
    <section className="relative w-full h-[85vh] min-h-[620px] overflow-hidden bg-[#05050a]">
      {/* Background gradient orbs */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full bg-indigo-600/20 blur-[120px]" />
        <div className="absolute bottom-1/3 right-1/4 w-[400px] h-[400px] rounded-full bg-cyan-500/15 blur-[100px]" />
      </div>

      {/* 3D Canvas */}
      <div className="absolute inset-0 z-10">
        <Canvas
          camera={{ position: [0, 0.8, 7.5], fov: 42 }}
          dpr={[1, 1.75]}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
          }}
        >
          <Suspense fallback={null}>
            <Scene
              websites={websites}
              siteName={siteName}
              tagline={tagline}
              onSelect={setSelected}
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
            Drag to explore · Click a project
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

      {/* Selected project modal / detail (simple for now) */}
      {selected && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute bottom-28 left-1/2 -translate-x-1/2 z-30 w-full max-w-md px-4"
        >
          <div className="bg-[#0f0f1a]/95 border border-white/10 rounded-2xl p-5 backdrop-blur-xl shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-lg text-white">{selected.title}</h3>
                <p className="mt-1 text-sm text-slate-400 line-clamp-2">
                  {selected.description}
                </p>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="text-slate-500 hover:text-white transition"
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
                href={`#websites`}
                className="btn-outline text-xs py-2 px-4"
                onClick={() => setSelected(null)}
              >
                More projects
              </Link>
            </div>
          </div>
        </motion.div>
      )}
    </section>
  );
}
