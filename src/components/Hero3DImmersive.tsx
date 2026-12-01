"use client";

import { useRef, useState, Suspense, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Text,
  RoundedBox,
  Image as DreiImage,
  Environment,
  ContactShadows,
  OrbitControls,
  MeshReflectorMaterial,
  Sparkles,
} from "@react-three/drei";
import * as THREE from "three";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Briefcase } from "lucide-react";
import { Website } from "@/types";
import { usePublicWebsites } from "@/hooks/usePublicWebsites";
import { useIsMobile } from "@/hooks/useIsMobile";

function WallCard({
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
  const ref = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  useFrame((state) => {
    if (!ref.current || isMobile) return;
    const t = state.clock.elapsedTime;
    const s = hovered ? 1.07 : 1 + Math.sin(t * 1.1 + index) * 0.008;
    ref.current.scale.setScalar(s);
  });

  return (
    <group position={position} rotation={rotation}>
      <mesh
        ref={ref}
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
        <RoundedBox args={[2.05, 1.3, 0.08]} radius={0.07} smoothness={isMobile ? 2 : 4}>
          <meshStandardMaterial
            color={hovered ? "#1e1b4b" : "#0f0f18"}
            metalness={0.45}
            roughness={0.25}
            emissive={hovered ? "#4c1d95" : "#0a0a12"}
            emissiveIntensity={hovered ? 0.55 : 0.18}
          />
        </RoundedBox>

        <DreiImage
          url={website.thumbnail}
          scale={[1.85, 1.0]}
          position={[0, 0.08, 0.05]}
          transparent
          opacity={0.95}
        />

        <Text
          position={[0, -0.55, 0.05]}
          fontSize={0.085}
          color="#e0e7ff"
          anchorX="center"
          anchorY="middle"
          maxWidth={1.85}
        >
          {website.title}
        </Text>
      </mesh>
    </group>
  );
}

function CurvedWall({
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
  const radius = isMobile ? 6.2 : 7.5;
  const startAngle = -Math.PI * 0.5;
  const endAngle = Math.PI * 0.5;

  return (
    <group position={[0, isMobile ? 1.1 : 1.4, -1]}>
      {items.map((website, i) => {
        const t = items.length > 1 ? i / (items.length - 1) : 0.5;
        const angle = startAngle + t * (endAngle - startAngle);
        const x = Math.sin(angle) * radius;
        const z = Math.cos(angle) * radius - radius;
        const y = (i % 3) * 0.12 - 0.12;

        return (
          <WallCard
            key={website.id}
            website={website}
            position={[x, y, z]}
            rotation={[0, -angle, 0]}
            index={i}
            onClick={onSelect}
            isMobile={isMobile}
          />
        );
      })}
    </group>
  );
}

/** Better stylized character */
function Character({ isMobile }: { isMobile: boolean }) {
  const group = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!group.current) return;
    const t = state.clock.elapsedTime;
    // Idle breathing + slight sway
    group.current.position.y = Math.sin(t * 1.05) * 0.03 - 0.82;
    group.current.rotation.y = Math.sin(t * 0.4) * 0.04;

    if (headRef.current && !isMobile) {
      headRef.current.rotation.y = Math.sin(t * 0.6) * 0.08;
    }
  });

  return (
    <group ref={group} position={[0, 0, 1.85]}>
      {/* Legs */}
      <mesh position={[-0.13, 0.28, 0]}>
        <capsuleGeometry args={[0.085, 0.38, 6, 12]} />
        <meshStandardMaterial color="#1e293b" roughness={0.75} />
      </mesh>
      <mesh position={[0.13, 0.28, 0]}>
        <capsuleGeometry args={[0.085, 0.38, 6, 12]} />
        <meshStandardMaterial color="#1e293b" roughness={0.75} />
      </mesh>

      {/* Torso / hoodie */}
      <mesh position={[0, 0.88, 0]}>
        <capsuleGeometry args={[0.27, 0.58, 8, 16]} />
        <meshStandardMaterial color="#f1f5f9" metalness={0.05} roughness={0.55} />
      </mesh>

      {/* Shoulders hint */}
      <mesh position={[-0.32, 1.05, 0]} rotation={[0, 0, 0.3]}>
        <capsuleGeometry args={[0.08, 0.18, 4, 8]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.6} />
      </mesh>
      <mesh position={[0.32, 1.05, 0]} rotation={[0, 0, -0.3]}>
        <capsuleGeometry args={[0.08, 0.18, 4, 8]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.6} />
      </mesh>

      {/* Head */}
      <mesh ref={headRef} position={[0, 1.52, 0]}>
        <sphereGeometry args={[0.23, 24, 24]} />
        <meshStandardMaterial color="#f8fafc" metalness={0.04} roughness={0.45} />
      </mesh>

      {/* Soft under-glow */}
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.5, 24]} />
        <meshBasicMaterial color="#6366f1" transparent opacity={0.2} />
      </mesh>
    </group>
  );
}

function Ground({ isMobile }: { isMobile: boolean }) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.2, 0]}>
        <planeGeometry args={[30, 30]} />
        {isMobile ? (
          <meshStandardMaterial color="#08080f" metalness={0.2} roughness={0.9} />
        ) : (
          <MeshReflectorMaterial
            blur={[280, 90]}
            resolution={512}
            mixBlur={1}
            mixStrength={0.5}
            roughness={0.9}
            depthScale={1.1}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color="#08080f"
            metalness={0.25}
            mirror={0.5}
          />
        )}
      </mesh>

      {/* Rock platform */}
      <mesh position={[0, -1.0, 1.65]}>
        <cylinderGeometry args={[1.5, 1.8, 0.4, isMobile ? 16 : 32]} />
        <meshStandardMaterial
          color="#1e1b4b"
          metalness={0.3}
          roughness={0.75}
          emissive="#312e81"
          emissiveIntensity={0.12}
        />
      </mesh>
      <mesh position={[0, -1.15, 1.65]}>
        <cylinderGeometry args={[1.85, 2.1, 0.16, isMobile ? 16 : 32]} />
        <meshStandardMaterial color="#0f0f1a" roughness={0.9} />
      </mesh>
    </group>
  );
}

function ImmersiveScene({
  websites,
  onSelect,
  isMobile,
}: {
  websites: Website[];
  onSelect: (w: Website) => void;
  isMobile: boolean;
}) {
  return (
    <>
      <color attach="background" args={["#05050a"]} />
      <fog attach="fog" args={["#05050a", isMobile ? 10 : 9, isMobile ? 20 : 24]} />

      <ambientLight intensity={0.28} />
      <directionalLight position={[5, 10, 5]} intensity={1.0} color="#c7d2fe" />
      {!isMobile && (
        <>
          <pointLight position={[-6, 4, 2]} intensity={0.7} color="#818cf8" />
          <pointLight position={[4, 2, 6]} intensity={0.4} color="#22d3ee" />
          <spotLight position={[0, 9, 1]} angle={0.35} penumbra={0.5} intensity={1.2} color="#a5b4fc" />
        </>
      )}

      <Ground isMobile={isMobile} />
      <Character isMobile={isMobile} />
      <CurvedWall websites={websites} onSelect={onSelect} isMobile={isMobile} />

      {!isMobile && (
        <Sparkles count={40} scale={13} size={2} speed={0.25} opacity={0.3} color="#a5b4fc" />
      )}

      <ContactShadows
        position={[0, -1.18, 0]}
        opacity={isMobile ? 0.35 : 0.5}
        scale={20}
        blur={isMobile ? 1.5 : 2.5}
        far={6}
      />

      {!isMobile && <Environment preset="night" />}

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        minPolarAngle={Math.PI / 2.7}
        maxPolarAngle={Math.PI / 1.85}
        minAzimuthAngle={-Math.PI / 3}
        maxAzimuthAngle={Math.PI / 3}
        target={[0, 0.65, 0]}
        rotateSpeed={isMobile ? 0.55 : 0.38}
      />
    </>
  );
}

export function Hero3DImmersive({ onBack }: { onBack?: () => void }) {
  const isMobile = useIsMobile();
  const { websites } = usePublicWebsites(isMobile ? 7 : 12);
  const [selected, setSelected] = useState<Website | null>(null);

  const dpr = useMemo(() => {
    if (isMobile) return [1, 1.2] as [number, number];
    return [1, 1.5] as [number, number];
  }, [isMobile]);

  return (
    <section className="relative w-full h-[85vh] sm:h-[90vh] min-h-[560px] sm:min-h-[680px] overflow-hidden bg-[#05050a]">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] sm:w-[700px] h-[300px] sm:h-[400px] rounded-full bg-indigo-600/15 blur-[100px] sm:blur-[140px]" />
      </div>

      <div className="absolute inset-0 z-10">
        <Canvas
          camera={{
            position: isMobile ? [0, 1.6, 8.2] : [0, 1.9, 9.8],
            fov: isMobile ? 42 : 37,
          }}
          dpr={dpr}
          gl={{
            antialias: !isMobile,
            alpha: true,
            powerPreference: isMobile ? "low-power" : "high-performance",
          }}
        >
          <Suspense fallback={null}>
            <ImmersiveScene websites={websites} onSelect={setSelected} isMobile={isMobile} />
          </Suspense>
        </Canvas>
      </div>

      <div className="absolute inset-0 z-20 pointer-events-none flex flex-col justify-between">
        <div className="pt-5 sm:pt-6 px-4 flex items-center justify-between gap-3">
          {onBack && (
            <button
              onClick={onBack}
              className="pointer-events-auto inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs sm:text-sm text-slate-300 hover:text-white hover:bg-white/10 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              Back
            </button>
          )}
          <div className="pointer-events-auto inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-md text-xs sm:text-sm text-indigo-200 ml-auto">
            <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-violet-400 animate-pulse" />
            Immersive
          </div>
        </div>

        <div className="pb-8 sm:pb-10 px-4 flex flex-col items-center gap-3 sm:gap-4">
          <p className="text-xs sm:text-sm text-slate-400">
            {isMobile ? "Swipe to look · Tap projects" : "Drag to look around · Click projects"}
          </p>
          <div className="pointer-events-auto flex flex-wrap gap-2 sm:gap-3 justify-center">
            <Link
              href="#websites"
              className="btn-primary text-xs sm:text-sm py-2 sm:py-2.5 px-4 sm:px-5 inline-flex items-center gap-2"
            >
              All projects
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
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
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
                  className="text-slate-500 hover:text-white transition"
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
                <button
                  onClick={() => setSelected(null)}
                  className="btn-outline text-xs py-2 px-3 sm:px-4"
                >
                  Close
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
