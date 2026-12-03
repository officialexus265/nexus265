"use client";

import { useRef, useState, Suspense, useMemo, useEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ScrollControls,
  useScroll,
  Text,
  RoundedBox,
  Image as DreiImage,
  Environment,
  ContactShadows,
} from "@react-three/drei";
import * as THREE from "three";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { ArrowRight, Briefcase, Loader2 } from "lucide-react";
import { Website } from "@/types";
import { useSettings } from "@/lib/settings";
import { usePublicWebsites } from "@/hooks/usePublicWebsites";
import { useIsMobile } from "@/hooks/useIsMobile";

// ----------------------------------------------------------------------
// Project screen mounted on the wall of the shaft
// ----------------------------------------------------------------------
function ProjectScreen({
  website,
  position,
  index,
  total,
  onSelect,
  isMobile,
}: {
  website: Website;
  position: [number, number, number];
  index: number;
  total: number;
  onSelect: (w: Website) => void;
  isMobile: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const scroll = useScroll();

  useFrame(() => {
    if (!ref.current) return;
    // Soft react as the screen approaches the center of the viewport
    const range = 1 / total;
    const start = index * range;
    const visible = scroll.range(start, range * 1.4);
    const scale = 0.92 + visible * 0.12 + (hovered ? 0.06 : 0);
    ref.current.scale.setScalar(THREE.MathUtils.lerp(ref.current.scale.x, scale, 0.08));
  });

  return (
    <group ref={ref} position={position}>
      <mesh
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
          onSelect(website);
        }}
      >
        <RoundedBox
          args={isMobile ? [2.4, 1.5, 0.06] : [2.8, 1.7, 0.07]}
          radius={0.06}
          smoothness={isMobile ? 2 : 4}
        >
          <meshStandardMaterial
            color={hovered ? "#1a1830" : "#0c0c14"}
            metalness={0.4}
            roughness={0.3}
            emissive={hovered ? "#312e81" : "#0a0a12"}
            emissiveIntensity={hovered ? 0.45 : 0.12}
          />
        </RoundedBox>

        <DreiImage
          url={website.thumbnail}
          scale={isMobile ? [2.2, 1.25] : [2.55, 1.4]}
          position={[0, 0.08, 0.04]}
          transparent
          opacity={0.95}
        />

        <Text
          position={[0, isMobile ? -0.65 : -0.75, 0.05]}
          fontSize={isMobile ? 0.09 : 0.1}
          color="#e0e7ff"
          anchorX="center"
          anchorY="middle"
          maxWidth={2.4}
        >
          {website.title}
        </Text>
      </mesh>
    </group>
  );
}

// ----------------------------------------------------------------------
// Shaft walls + project arrangement
// ----------------------------------------------------------------------
function ArchiveShaft({
  websites,
  onSelect,
  isMobile,
}: {
  websites: Website[];
  onSelect: (w: Website) => void;
  isMobile: boolean;
}) {
  const maxItems = isMobile ? 8 : 14;
  const items = websites.slice(0, maxItems);
  const spacing = isMobile ? 3.2 : 3.8;

  return (
    <group>
      {/* Subtle vertical structure lines */}
      {!isMobile && (
        <>
          <mesh position={[-4.2, -items.length * spacing * 0.5, 0]}>
            <boxGeometry args={[0.03, items.length * spacing + 8, 0.03]} />
            <meshStandardMaterial color="#1e1b4b" emissive="#312e81" emissiveIntensity={0.3} />
          </mesh>
          <mesh position={[4.2, -items.length * spacing * 0.5, 0]}>
            <boxGeometry args={[0.03, items.length * spacing + 8, 0.03]} />
            <meshStandardMaterial color="#1e1b4b" emissive="#312e81" emissiveIntensity={0.3} />
          </mesh>
        </>
      )}

      {items.map((website, i) => {
        const y = -i * spacing - 2;
        // Alternate left / right / slight depth variation
        const side = i % 2 === 0 ? -1 : 1;
        const x = side * (isMobile ? 1.6 : 2.4);
        const z = (i % 3) * 0.35 - 0.35;

        return (
          <ProjectScreen
            key={website.id}
            website={website}
            position={[x, y, z]}
            index={i}
            total={items.length}
            onSelect={onSelect}
            isMobile={isMobile}
          />
        );
      })}
    </group>
  );
}

// ----------------------------------------------------------------------
// Camera + scroll-driven movement
// ----------------------------------------------------------------------
function ScrollCamera({ pages }: { pages: number }) {
  const { camera } = useThree();
  const scroll = useScroll();

  useFrame(() => {
    const offset = scroll.offset; // 0 → 1
    // Start high, move down through the shaft
    camera.position.y = THREE.MathUtils.lerp(2.5, -pages * 3.2 + 4, offset);
    camera.position.z = THREE.MathUtils.lerp(8.5, 7.2, offset);
    camera.lookAt(0, camera.position.y - 1.2, 0);
  });

  return null;
}

// ----------------------------------------------------------------------
// Opening typography (fades as you enter the shaft)
// ----------------------------------------------------------------------
function OpeningTitle({
  siteName,
  tagline,
  isMobile,
}: {
  siteName: string;
  tagline: string;
  isMobile: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const scroll = useScroll();

  useFrame(() => {
    if (!group.current) return;
    const opacity = 1 - Math.min(scroll.offset * 2.8, 1);
    group.current.visible = opacity > 0.02;
    // Fade + slight rise
    group.current.position.y = THREE.MathUtils.lerp(1.4, 2.8, scroll.offset);
  });

  return (
    <group ref={group} position={[0, 1.4, 0]}>
      <Text
        position={[0, 0.55, 0]}
        fontSize={isMobile ? 0.22 : 0.28}
        color="#a5b4fc"
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.04}
      >
        {`I'm ${siteName}`}
      </Text>
      <Text
        position={[0, 0.05, 0]}
        fontSize={isMobile ? 0.38 : 0.52}
        color="#f8fafc"
        anchorX="center"
        anchorY="middle"
        maxWidth={6}
      >
        A web designer.
      </Text>
      <Text
        position={[0, -0.45, 0]}
        fontSize={isMobile ? 0.11 : 0.13}
        color="#94a3b8"
        anchorX="center"
        anchorY="middle"
        maxWidth={5}
      >
        {tagline}
      </Text>
    </group>
  );
}

// ----------------------------------------------------------------------
// Main 3D scene
// ----------------------------------------------------------------------
function ArchiveScene({
  websites,
  siteName,
  tagline,
  onSelect,
  isMobile,
  pages,
}: {
  websites: Website[];
  siteName: string;
  tagline: string;
  onSelect: (w: Website) => void;
  isMobile: boolean;
  pages: number;
}) {
  return (
    <>
      <color attach="background" args={["#05050a"]} />
      <fog attach="fog" args={["#05050a", 6, 22]} />

      <ambientLight intensity={0.28} />
      <directionalLight position={[4, 8, 6]} intensity={0.9} color="#c7d2fe" />
      {!isMobile && (
        <>
          <pointLight position={[-5, 2, 3]} intensity={0.5} color="#818cf8" />
          <pointLight position={[5, -4, 2]} intensity={0.35} color="#22d3ee" />
        </>
      )}

      <OpeningTitle siteName={siteName} tagline={tagline} isMobile={isMobile} />
      <ArchiveShaft websites={websites} onSelect={onSelect} isMobile={isMobile} />

      <ContactShadows
        position={[0, -pages * 3.5, 0]}
        opacity={0.35}
        scale={20}
        blur={2}
        far={8}
      />

      {!isMobile && <Environment preset="night" />}

      <ScrollCamera pages={pages} />
    </>
  );
}

// ----------------------------------------------------------------------
// Exported component
// ----------------------------------------------------------------------
export function VerticalArchive() {
  const { settings, ready } = useSettings();
  const isMobile = useIsMobile();
  const { websites, loading } = usePublicWebsites(isMobile ? 8 : 14);
  const [selected, setSelected] = useState<Website | null>(null);
  const [canvasReady, setCanvasReady] = useState(false);

  const siteName = settings.siteName?.replace(/\.$/, "") || "Nexus";
  const tagline = settings.tagline || "where ideas connect.";

  const pages = useMemo(() => {
    const count = Math.max(websites.length, 4);
    return isMobile ? count * 0.55 + 1.8 : count * 0.65 + 2.2;
  }, [websites.length, isMobile]);

  useEffect(() => {
    const t = setTimeout(() => setCanvasReady(true), 80);
    return () => clearTimeout(t);
  }, []);

  const showLoader = !ready || !canvasReady || loading;
  const dpr = isMobile ? ([1, 1.25] as [number, number]) : ([1, 1.6] as [number, number]);

  return (
    <section className="relative w-full bg-[#05050a]">
      {/* Tall scroll container — height driven by pages */}
      <div
        className="relative w-full"
        style={{ height: `${pages * 100}vh` }}
      >
        <div className="sticky top-0 h-screen w-full overflow-hidden">
          {/* Ambient orbs */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-1/4 left-1/3 w-[420px] h-[420px] rounded-full bg-indigo-600/15 blur-[120px]" />
            <div className="absolute bottom-1/3 right-1/4 w-[320px] h-[320px] rounded-full bg-violet-600/10 blur-[100px]" />
          </div>

          <AnimatePresence>
            {showLoader && (
              <motion.div
                initial={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-30 flex items-center justify-center bg-[#05050a]"
              >
                <div className="flex flex-col items-center gap-3">
                  <Loader2 className="w-7 h-7 text-indigo-400 animate-spin" />
                  <p className="text-sm text-slate-400">Loading archive…</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="absolute inset-0 z-10">
            <Canvas
              camera={{ position: [0, 2.5, 8.5], fov: isMobile ? 48 : 42 }}
              dpr={dpr}
              gl={{
                antialias: !isMobile,
                alpha: true,
                powerPreference: isMobile ? "low-power" : "high-performance",
              }}
              onCreated={() => setCanvasReady(true)}
            >
              <Suspense fallback={null}>
                <ScrollControls pages={pages} damping={0.18}>
                  <ArchiveScene
                    websites={websites}
                    siteName={siteName}
                    tagline={tagline}
                    onSelect={setSelected}
                    isMobile={isMobile}
                    pages={pages}
                  />
                </ScrollControls>
              </Suspense>
            </Canvas>
          </div>

          {/* Overlay UI */}
          <div className="absolute inset-0 z-20 pointer-events-none flex flex-col justify-between">
            <div className="pt-6 sm:pt-8 px-4 flex justify-center">
              <div className="pointer-events-auto inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-md text-xs sm:text-sm text-indigo-200">
                <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-400 animate-pulse" />
                Scroll to enter the archive
              </div>
            </div>

            <div className="pb-8 sm:pb-10 px-4 flex flex-col items-center gap-3">
              <p className="text-xs sm:text-sm text-slate-500">
                {isMobile ? "Scroll · Tap a project" : "Scroll to descend · Click any project"}
              </p>
            </div>
          </div>

          {/* Selected project panel */}
          <AnimatePresence>
            {selected && (
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 16 }}
                className="absolute bottom-24 sm:bottom-28 left-1/2 -translate-x-1/2 z-30 w-full max-w-sm sm:max-w-md px-4"
              >
                <div className="bg-[#0f0f1a]/95 border border-white/10 rounded-2xl p-4 sm:p-5 backdrop-blur-xl shadow-2xl">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-base sm:text-lg text-white">
                        {selected.title}
                      </h3>
                      <p className="mt-1 text-xs sm:text-sm text-slate-400 line-clamp-2">
                        {selected.description}
                      </p>
                    </div>
                    <button
                      onClick={() => setSelected(null)}
                      className="text-slate-500 hover:text-white transition text-lg leading-none"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="mt-3 sm:mt-4 flex gap-2">
                    {selected.liveUrl && (
                      <a
                        href={selected.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-primary text-xs py-2 px-3 sm:px-4"
                      >
                        View live
                      </a>
                    )}
                    <Link
                      href="#websites"
                      className="btn-outline text-xs py-2 px-3 sm:px-4"
                      onClick={() => setSelected(null)}
                    >
                      All projects
                    </Link>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Landing zone after the shaft */}
      <div className="relative z-10 bg-[#05050a] border-t border-white/5">
        <div className="max-w-3xl mx-auto px-4 py-20 sm:py-28 text-center">
          <p className="text-indigo-300/80 text-sm tracking-wide uppercase mb-4">
            The work continues below
          </p>
          <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold text-white mb-4">
            Every project is live.
          </h2>
          <p className="text-slate-400 text-base sm:text-lg mb-8 max-w-xl mx-auto">
            Explore the full directory, or get in touch if you want something built for you.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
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
    </section>
  );
}
