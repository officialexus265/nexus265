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
// Framed project screen
// ----------------------------------------------------------------------
function ProjectFrame({
  website,
  position,
  rotation = [0, 0, 0],
  index,
  total,
  onSelect,
  isMobile,
}: {
  website: Website;
  position: [number, number, number];
  rotation?: [number, number, number];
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
    const range = 1 / Math.max(total, 1);
    const start = index * range * 0.7;
    const visible = scroll.range(start, range * 1.6);
    const target = 0.9 + visible * 0.14 + (hovered ? 0.05 : 0);
    ref.current.scale.setScalar(
      THREE.MathUtils.lerp(ref.current.scale.x, target, 0.07)
    );
  });

  const w = isMobile ? 2.1 : 2.55;
  const h = isMobile ? 1.35 : 1.6;

  return (
    <group ref={ref} position={position} rotation={rotation}>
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
        {/* Outer frame */}
        <RoundedBox args={[w + 0.12, h + 0.12, 0.06]} radius={0.04} smoothness={3}>
          <meshStandardMaterial
            color={hovered ? "#1e1b4b" : "#12121c"}
            metalness={0.5}
            roughness={0.35}
            emissive={hovered ? "#3730a3" : "#0a0a14"}
            emissiveIntensity={hovered ? 0.35 : 0.08}
          />
        </RoundedBox>

        {/* Inner screen */}
        <RoundedBox args={[w, h, 0.04]} radius={0.03} smoothness={3} position={[0, 0, 0.04]}>
          <meshStandardMaterial color="#08080f" metalness={0.2} roughness={0.6} />
        </RoundedBox>

        <DreiImage
          url={website.thumbnail}
          scale={[w * 0.92, h * 0.78]}
          position={[0, 0.06, 0.07]}
          transparent
          opacity={0.96}
        />

        <Text
          position={[0, -h * 0.42, 0.08]}
          fontSize={isMobile ? 0.08 : 0.095}
          color="#e0e7ff"
          anchorX="center"
          anchorY="middle"
          maxWidth={w * 0.9}
        >
          {website.title}
        </Text>
      </mesh>
    </group>
  );
}

// ----------------------------------------------------------------------
// Room geometry + project arrangement
// ----------------------------------------------------------------------
function StudioRoom({
  websites,
  onSelect,
  isMobile,
}: {
  websites: Website[];
  onSelect: (w: Website) => void;
  isMobile: boolean;
}) {
  const maxItems = isMobile ? 7 : 12;
  const items = websites.slice(0, maxItems);

  // Positions: left wall, right wall, and a few floating in the center path
  const layouts = useMemo(() => {
    return items.map((_, i) => {
      const row = Math.floor(i / 2);
      const isLeft = i % 2 === 0;
      const z = -3.5 - row * (isMobile ? 3.4 : 4.0);

      if (i % 5 === 2) {
        // Occasional floating center piece
        return {
          position: [0, isMobile ? 0.3 : 0.5, z - 0.8] as [number, number, number],
          rotation: [0, 0, 0] as [number, number, number],
        };
      }

      return {
        position: [
          isLeft ? (isMobile ? -2.1 : -3.0) : isMobile ? 2.1 : 3.0,
          isMobile ? 0.15 : 0.25,
          z,
        ] as [number, number, number],
        rotation: [0, isLeft ? 0.35 : -0.35, 0] as [number, number, number],
      };
    });
  }, [items, isMobile]);

  return (
    <group>
      {/* Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.4, -8]}>
        <planeGeometry args={[18, 28]} />
        <meshStandardMaterial color="#08080f" metalness={0.15} roughness={0.9} />
      </mesh>

      {/* Back wall hint */}
      <mesh position={[0, 1.2, -18]}>
        <planeGeometry args={[16, 8]} />
        <meshStandardMaterial color="#0a0a12" metalness={0.1} roughness={0.95} />
      </mesh>

      {/* Soft side planes */}
      {!isMobile && (
        <>
          <mesh position={[-5.5, 1, -8]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[24, 7]} />
            <meshStandardMaterial color="#09090f" metalness={0.1} roughness={0.95} />
          </mesh>
          <mesh position={[5.5, 1, -8]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[24, 7]} />
            <meshStandardMaterial color="#09090f" metalness={0.1} roughness={0.95} />
          </mesh>
        </>
      )}

      {items.map((website, i) => (
        <ProjectFrame
          key={website.id}
          website={website}
          position={layouts[i].position}
          rotation={layouts[i].rotation}
          index={i}
          total={items.length}
          onSelect={onSelect}
          isMobile={isMobile}
        />
      ))}
    </group>
  );
}

// ----------------------------------------------------------------------
// Camera that walks into the room
// ----------------------------------------------------------------------
function RoomCamera() {
  const { camera } = useThree();
  const scroll = useScroll();

  useFrame(() => {
    const t = scroll.offset; // 0 → 1

    // Start outside looking in, then move forward and slightly down
    camera.position.z = THREE.MathUtils.lerp(9.5, -11, t);
    camera.position.y = THREE.MathUtils.lerp(1.6, 0.9, t);
    camera.position.x = THREE.MathUtils.lerp(0, Math.sin(t * Math.PI) * 0.35, t);

    // Gentle look-around
    const lookZ = camera.position.z - 4.5;
    const lookY = THREE.MathUtils.lerp(1.1, 0.6, t);
    camera.lookAt(0, lookY, lookZ);
  });

  return null;
}

// ----------------------------------------------------------------------
// Opening title that dissolves as you enter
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
    const t = scroll.offset;
    const fade = 1 - Math.min(t * 2.4, 1);
    group.current.visible = fade > 0.03;
    group.current.position.z = THREE.MathUtils.lerp(2.5, 5.5, t);
    group.current.position.y = THREE.MathUtils.lerp(1.5, 2.2, t);
  });

  return (
    <group ref={group} position={[0, 1.5, 2.5]}>
      <Text
        position={[0, 0.5, 0]}
        fontSize={isMobile ? 0.2 : 0.26}
        color="#a5b4fc"
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.04}
      >
        {`I'm ${siteName}`}
      </Text>
      <Text
        position={[0, 0.02, 0]}
        fontSize={isMobile ? 0.34 : 0.48}
        color="#f8fafc"
        anchorX="center"
        anchorY="middle"
        maxWidth={6}
      >
        A web designer.
      </Text>
      <Text
        position={[0, -0.42, 0]}
        fontSize={isMobile ? 0.1 : 0.12}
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
// Main scene
// ----------------------------------------------------------------------
function RoomScene({
  websites,
  siteName,
  tagline,
  onSelect,
  isMobile,
}: {
  websites: Website[];
  siteName: string;
  tagline: string;
  onSelect: (w: Website) => void;
  isMobile: boolean;
}) {
  return (
    <>
      <color attach="background" args={["#05050a"]} />
      <fog attach="fog" args={["#05050a", 8, 26]} />

      <ambientLight intensity={0.25} />
      <directionalLight position={[5, 8, 4]} intensity={0.85} color="#c7d2fe" />
      {!isMobile && (
        <>
          <pointLight position={[-4, 3, 2]} intensity={0.45} color="#818cf8" />
          <pointLight position={[4, 2, -6]} intensity={0.35} color="#22d3ee" />
          <spotLight
            position={[0, 6, -2]}
            angle={0.5}
            penumbra={0.6}
            intensity={0.7}
            color="#a5b4fc"
          />
        </>
      )}

      <OpeningTitle siteName={siteName} tagline={tagline} isMobile={isMobile} />
      <StudioRoom websites={websites} onSelect={onSelect} isMobile={isMobile} />

      <ContactShadows
        position={[0, -1.38, -6]}
        opacity={0.4}
        scale={22}
        blur={2.2}
        far={10}
      />

      {!isMobile && <Environment preset="night" />}

      <RoomCamera />
    </>
  );
}

// ----------------------------------------------------------------------
// Exported component
// ----------------------------------------------------------------------
export function CuratedRoom() {
  const { settings, ready } = useSettings();
  const isMobile = useIsMobile();
  const { websites, loading } = usePublicWebsites(isMobile ? 7 : 12);
  const [selected, setSelected] = useState<Website | null>(null);
  const [canvasReady, setCanvasReady] = useState(false);

  const siteName = settings.siteName?.replace(/\.$/, "") || "Nexus";
  const tagline = settings.tagline || "where ideas connect.";

  // How many "pages" of scroll the room needs
  const pages = useMemo(() => {
    const count = Math.max(websites.length, 4);
    return isMobile ? 1.6 + count * 0.38 : 1.9 + count * 0.42;
  }, [websites.length, isMobile]);

  useEffect(() => {
    const t = setTimeout(() => setCanvasReady(true), 80);
    return () => clearTimeout(t);
  }, []);

  const showLoader = !ready || !canvasReady || loading;
  const dpr = isMobile ? ([1, 1.25] as [number, number]) : ([1, 1.55] as [number, number]);

  return (
    <section className="relative w-full bg-[#05050a]">
      <div className="relative w-full" style={{ height: `${pages * 100}vh` }}>
        <div className="sticky top-0 h-screen w-full overflow-hidden">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-1/4 left-1/3 w-[400px] h-[400px] rounded-full bg-indigo-600/12 blur-[110px]" />
            <div className="absolute bottom-1/3 right-1/4 w-[300px] h-[300px] rounded-full bg-violet-600/10 blur-[90px]" />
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
                  <p className="text-sm text-slate-400">Entering the room…</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="absolute inset-0 z-10">
            <Canvas
              camera={{ position: [0, 1.6, 9.5], fov: isMobile ? 50 : 42 }}
              dpr={dpr}
              gl={{
                antialias: !isMobile,
                alpha: true,
                powerPreference: isMobile ? "low-power" : "high-performance",
              }}
              onCreated={() => setCanvasReady(true)}
            >
              <Suspense fallback={null}>
                <ScrollControls pages={pages} damping={0.2}>
                  <RoomScene
                    websites={websites}
                    siteName={siteName}
                    tagline={tagline}
                    onSelect={setSelected}
                    isMobile={isMobile}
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
                Scroll to enter the room
              </div>
            </div>

            <div className="pb-8 sm:pb-10 px-4 flex flex-col items-center gap-3">
              <p className="text-xs sm:text-sm text-slate-500">
                {isMobile ? "Scroll · Tap a project" : "Scroll to move through · Click any project"}
              </p>
            </div>
          </div>

          {/* Selected project panel */}
          <AnimatePresence>
            {selected && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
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

      {/* Landing after the room */}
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
