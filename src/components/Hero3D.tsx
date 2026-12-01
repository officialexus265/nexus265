"use client";

import { useRef, useState, Suspense, useEffect, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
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
import { useSettings } from "@/lib/settings";
import { usePublicWebsites } from "@/hooks/usePublicWebsites";
import { useIsMobile, useReducedMotion } from "@/hooks/useIsMobile";

function ProjectCard({
  website,
  position,
  rotation,
  index,
  onClick,
  isMobile,
}: {
  website: Website;
  position: [number, number, number];
  rotation: [number, number, number];
  index: number;
  onClick: (w: Website) => void;
  isMobile: boolean;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  useFrame((state) => {
    if (!meshRef.current || isMobile) return;
    const t = state.clock.elapsedTime;
    const baseScale = hovered ? 1.12 : 1;
    const breathe = 1 + Math.sin(t * 1.3 + index * 0.35) * 0.015;
    meshRef.current.scale.setScalar(baseScale * breathe);
  });

  return (
    <group position={position} rotation={rotation}>
      <Float
        speed={isMobile ? 0.6 : 1.3}
        rotationIntensity={isMobile ? 0.05 : 0.12}
        floatIntensity={isMobile ? 0.15 : 0.35}
      >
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
          <RoundedBox args={[1.85, 1.18, 0.07]} radius={0.07} smoothness={isMobile ? 2 : 4}>
            <meshStandardMaterial
              color={hovered ? "#1e1b4b" : "#0c0c14"}
              metalness={0.4}
              roughness={0.3}
              emissive={hovered ? "#3730a3" : "#0a0a12"}
              emissiveIntensity={hovered ? 0.5 : 0.12}
            />
          </RoundedBox>

          <DreiImage
            url={website.thumbnail}
            scale={[1.68, 0.88]}
            position={[0, 0.09, 0.04]}
            transparent
            opacity={0.96}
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

function ProjectRing({
  websites,
  onSelect,
  isDragging,
  isMobile,
}: {
  websites: Website[];
  onSelect: (w: Website) => void;
  isDragging: boolean;
  isMobile: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const rotationY = useRef(0);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    if (!isDragging) {
      rotationY.current += delta * (isMobile ? 0.12 : 0.18);
    }

    groupRef.current.rotation.y = rotationY.current;

    if (!isMobile) {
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
    }
  });

  const radius = isMobile ? 3.2 : 3.75;
  const maxItems = isMobile ? 6 : 10;
  const items = websites.slice(0, maxItems);

  return (
    <group ref={groupRef}>
      {items.map((website, i) => {
        const angle = (i / items.length) * Math.PI * 2;
        const x = Math.sin(angle) * radius;
        const z = Math.cos(angle) * radius;
        const y = Math.sin(angle * 2.2) * (isMobile ? 0.1 : 0.18);
        const rotY = angle + Math.PI;

        return (
          <ProjectCard
            key={website.id}
            website={website}
            position={[x, y, z]}
            rotation={[0, rotY, 0]}
            index={i}
            onClick={onSelect}
            isMobile={isMobile}
          />
        );
      })}
    </group>
  );
}

function CenterContent({
  siteName,
  tagline,
  isMobile,
}: {
  siteName: string;
  tagline: string;
  isMobile: boolean;
}) {
  return (
    <group position={[0, isMobile ? 0.05 : 0.15, 0]}>
      <Text
        position={[0, isMobile ? 0.28 : 0.38, 0]}
        fontSize={isMobile ? 0.16 : 0.2}
        color="#a5b4fc"
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.04}
      >
        {`I'm ${siteName}`}
      </Text>
      <Text
        position={[0, isMobile ? 0 : 0.05, 0]}
        fontSize={isMobile ? 0.26 : 0.34}
        color="#f8fafc"
        anchorX="center"
        anchorY="middle"
        maxWidth={4.2}
      >
        A web designer.
      </Text>
      {!isMobile && (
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
      )}
    </group>
  );
}

function Scene({
  websites,
  siteName,
  tagline,
  onSelect,
  isDragging,
  setIsDragging,
  isMobile,
}: {
  websites: Website[];
  siteName: string;
  tagline: string;
  onSelect: (w: Website) => void;
  isDragging: boolean;
  setIsDragging: (v: boolean) => void;
  isMobile: boolean;
}) {
  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight position={[6, 9, 5]} intensity={1.1} color="#c7d2fe" />
      {!isMobile && (
        <>
          <pointLight position={[-5, 3, -3]} intensity={0.7} color="#818cf8" />
          <pointLight position={[4, -1, 5]} intensity={0.45} color="#22d3ee" />
        </>
      )}

      <CenterContent siteName={siteName} tagline={tagline} isMobile={isMobile} />
      <ProjectRing
        websites={websites}
        onSelect={onSelect}
        isDragging={isDragging}
        isMobile={isMobile}
      />

      <ContactShadows
        position={[0, -1.85, 0]}
        opacity={isMobile ? 0.35 : 0.5}
        scale={14}
        blur={isMobile ? 1.5 : 2.8}
        far={4.5}
      />

      {!isMobile && <Environment preset="city" />}

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        minPolarAngle={Math.PI / 2.6}
        maxPolarAngle={Math.PI / 1.85}
        onStart={() => setIsDragging(true)}
        onEnd={() => setIsDragging(false)}
        rotateSpeed={isMobile ? 0.7 : 0.55}
      />
    </>
  );
}

export function Hero3D() {
  const { settings, ready } = useSettings();
  const isMobile = useIsMobile();
  const reducedMotion = useReducedMotion();
  const { websites, loading: websitesLoading } = usePublicWebsites(isMobile ? 6 : 10);
  const [selected, setSelected] = useState<Website | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);

  const siteName = settings.siteName?.replace(/\.$/, "") || "Nexus";
  const tagline = settings.tagline || "where ideas connect.";

  useEffect(() => {
    const t = setTimeout(() => setCanvasReady(true), 80);
    return () => clearTimeout(t);
  }, []);

  const showLoader = !ready || !canvasReady || websitesLoading;
  const dpr = useMemo(() => {
    if (isMobile) return [1, 1.25] as [number, number];
    return [1, 1.6] as [number, number];
  }, [isMobile]);

  return (
    <section className="relative w-full h-[80vh] sm:h-[85vh] min-h-[520px] sm:min-h-[640px] overflow-hidden bg-[#05050a]">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-[400px] sm:w-[520px] h-[400px] sm:h-[520px] rounded-full bg-indigo-600/20 blur-[100px] sm:blur-[130px]" />
        <div className="absolute bottom-1/3 right-1/4 w-[320px] sm:w-[420px] h-[320px] sm:h-[420px] rounded-full bg-cyan-500/15 blur-[80px] sm:blur-[110px]" />
      </div>

      <AnimatePresence>
        {showLoader && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-30 flex items-center justify-center bg-[#05050a]"
          >
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="w-7 h-7 sm:w-8 sm:h-8 text-indigo-400 animate-spin" />
              <p className="text-sm text-slate-400">Loading 3D experience…</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="absolute inset-0 z-10">
        <Canvas
          camera={{
            position: isMobile ? [0, 0.6, 6.8] : [0, 0.9, 7.8],
            fov: isMobile ? 45 : 40,
          }}
          dpr={dpr}
          gl={{
            antialias: !isMobile,
            alpha: true,
            powerPreference: isMobile ? "low-power" : "high-performance",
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
              isMobile={isMobile}
            />
          </Suspense>
        </Canvas>
      </div>

      <div className="absolute inset-0 z-20 pointer-events-none flex flex-col justify-between">
        <div className="pt-6 sm:pt-8 px-4 flex justify-center">
          <div className="pointer-events-auto inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-md text-xs sm:text-sm text-indigo-200">
            <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-400 animate-pulse" />
            Portfolio websites in 2027
          </div>
        </div>

        <div className="pb-8 sm:pb-10 px-4 flex flex-col items-center gap-3 sm:gap-4">
          <p className="text-xs sm:text-sm text-slate-400 pointer-events-none">
            {isMobile ? "Swipe to explore · Tap a project" : "Drag to explore · Click any project"}
          </p>
          <div className="pointer-events-auto flex flex-wrap gap-2 sm:gap-3 justify-center">
            <Link
              href="#websites"
              className="btn-primary text-xs sm:text-sm py-2 sm:py-2.5 px-4 sm:px-5 inline-flex items-center gap-2"
            >
              Browse all
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </Link>
            <Link
              href="/contact#hire"
              className="btn-accent text-xs sm:text-sm py-2 sm:py-2.5 px-4 sm:px-5 inline-flex items-center gap-2"
            >
              <Briefcase className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              Hire Me
            </Link>
          </div>
        </div>
      </div>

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
                  <h3 className="font-semibold text-base sm:text-lg text-white">{selected.title}</h3>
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
