"use client";

import { useRef, useState, Suspense } from "react";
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

// ----------------------------------------------------------------------
// Single project card on the curved wall
// ----------------------------------------------------------------------
function WallCard({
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
  const ref = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    const s = hovered ? 1.08 : 1 + Math.sin(t * 1.2 + index) * 0.01;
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
        <RoundedBox args={[2.1, 1.35, 0.08]} radius={0.08} smoothness={4}>
          <meshStandardMaterial
            color={hovered ? "#1e1b4b" : "#0f0f18"}
            metalness={0.5}
            roughness={0.2}
            emissive={hovered ? "#4c1d95" : "#0a0a12"}
            emissiveIntensity={hovered ? 0.6 : 0.2}
          />
        </RoundedBox>

        <DreiImage
          url={website.thumbnail}
          scale={[1.9, 1.05]}
          position={[0, 0.08, 0.05]}
          transparent
          opacity={0.95}
        />

        <Text
          position={[0, -0.58, 0.05]}
          fontSize={0.09}
          color="#e0e7ff"
          anchorX="center"
          anchorY="middle"
          maxWidth={1.9}
        >
          {website.title}
        </Text>
      </mesh>
    </group>
  );
}

// ----------------------------------------------------------------------
// Curved wall of projects
// ----------------------------------------------------------------------
function CurvedWall({
  websites,
  onSelect,
}: {
  websites: Website[];
  onSelect: (w: Website) => void;
}) {
  const items = websites.slice(0, 12);
  const radius = 7.5;
  const startAngle = -Math.PI * 0.55;
  const endAngle = Math.PI * 0.55;

  return (
    <group position={[0, 1.4, -1]}>
      {items.map((website, i) => {
        const t = items.length > 1 ? i / (items.length - 1) : 0.5;
        const angle = startAngle + t * (endAngle - startAngle);
        const x = Math.sin(angle) * radius;
        const z = Math.cos(angle) * radius - radius;
        const y = (i % 3) * 0.15 - 0.15;

        return (
          <WallCard
            key={website.id}
            website={website}
            position={[x, y, z]}
            rotation={[0, -angle, 0]}
            index={i}
            onClick={onSelect}
          />
        );
      })}
    </group>
  );
}

// ----------------------------------------------------------------------
// Stylized figure standing on the rock
// ----------------------------------------------------------------------
function StylizedFigure() {
  const group = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!group.current) return;
    group.current.position.y = Math.sin(state.clock.elapsedTime * 1.1) * 0.035 - 0.85;
  });

  return (
    <group ref={group} position={[0, 0, 1.9]}>
      {/* Legs */}
      <mesh position={[-0.14, 0.25, 0]}>
        <capsuleGeometry args={[0.09, 0.35, 6, 12]} />
        <meshStandardMaterial color="#1e293b" roughness={0.7} />
      </mesh>
      <mesh position={[0.14, 0.25, 0]}>
        <capsuleGeometry args={[0.09, 0.35, 6, 12]} />
        <meshStandardMaterial color="#1e293b" roughness={0.7} />
      </mesh>

      {/* Torso */}
      <mesh position={[0, 0.85, 0]}>
        <capsuleGeometry args={[0.26, 0.55, 8, 16]} />
        <meshStandardMaterial color="#f1f5f9" metalness={0.05} roughness={0.55} />
      </mesh>

      {/* Head */}
      <mesh position={[0, 1.48, 0]}>
        <sphereGeometry args={[0.24, 32, 32]} />
        <meshStandardMaterial color="#f8fafc" metalness={0.05} roughness={0.45} />
      </mesh>

      {/* Soft under-glow */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.55, 32]} />
        <meshBasicMaterial color="#6366f1" transparent opacity={0.22} />
      </mesh>
    </group>
  );
}

// ----------------------------------------------------------------------
// Ground + rock platform
// ----------------------------------------------------------------------
function Ground() {
  return (
    <group>
      {/* Reflective floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.2, 0]}>
        <planeGeometry args={[32, 32]} />
        <MeshReflectorMaterial
          blur={[300, 100]}
          resolution={1024}
          mixBlur={1}
          mixStrength={0.55}
          roughness={0.9}
          depthScale={1.2}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          color="#08080f"
          metalness={0.25}
        />
      </mesh>

      {/* Central rock / platform */}
      <mesh position={[0, -1.0, 1.7]}>
        <cylinderGeometry args={[1.55, 1.85, 0.42, 32]} />
        <meshStandardMaterial
          color="#1e1b4b"
          metalness={0.35}
          roughness={0.75}
          emissive="#312e81"
          emissiveIntensity={0.12}
        />
      </mesh>

      {/* Secondary rock layer for depth */}
      <mesh position={[0, -1.15, 1.7]}>
        <cylinderGeometry args={[1.9, 2.15, 0.18, 32]} />
        <meshStandardMaterial color="#0f0f1a" roughness={0.9} />
      </mesh>
    </group>
  );
}

// ----------------------------------------------------------------------
// Main immersive scene
// ----------------------------------------------------------------------
function ImmersiveScene({
  websites,
  onSelect,
}: {
  websites: Website[];
  onSelect: (w: Website) => void;
}) {
  return (
    <>
      <color attach="background" args={["#05050a"]} />
      <fog attach="fog" args={["#05050a", 9, 24]} />

      <ambientLight intensity={0.22} />
      <directionalLight position={[5, 10, 5]} intensity={1.05} color="#c7d2fe" />
      <pointLight position={[-6, 4, 2]} intensity={0.75} color="#818cf8" />
      <pointLight position={[4, 2, 6]} intensity={0.45} color="#22d3ee" />
      <spotLight
        position={[0, 9, 1]}
        angle={0.35}
        penumbra={0.55}
        intensity={1.3}
        color="#a5b4fc"
      />

      <Ground />
      <StylizedFigure />
      <CurvedWall websites={websites} onSelect={onSelect} />

      <Sparkles
        count={45}
        scale={14}
        size={2.2}
        speed={0.28}
        opacity={0.35}
        color="#a5b4fc"
      />

      <ContactShadows
        position={[0, -1.18, 0]}
        opacity={0.55}
        scale={22}
        blur={2.6}
        far={7}
      />

      <Environment preset="night" />

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        minPolarAngle={Math.PI / 2.7}
        maxPolarAngle={Math.PI / 1.85}
        minAzimuthAngle={-Math.PI / 3.2}
        maxAzimuthAngle={Math.PI / 3.2}
        target={[0, 0.7, 0]}
        rotateSpeed={0.38}
      />
    </>
  );
}

// ----------------------------------------------------------------------
// Exported Immersive Hero
// ----------------------------------------------------------------------
export function Hero3DImmersive({ onBack }: { onBack?: () => void }) {
  const { websites } = usePublicWebsites(12);
  const [selected, setSelected] = useState<Website | null>(null);

  return (
    <section className="relative w-full h-[90vh] min-h-[680px] overflow-hidden bg-[#05050a]">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[400px] rounded-full bg-indigo-600/15 blur-[140px]" />
        <div className="absolute bottom-0 right-0 w-[400px] h-[400px] rounded-full bg-violet-600/10 blur-[120px]" />
      </div>

      <div className="absolute inset-0 z-10">
        <Canvas
          camera={{ position: [0, 1.9, 9.8], fov: 37 }}
          dpr={[1, 1.5]}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
          }}
        >
          <Suspense fallback={null}>
            <ImmersiveScene websites={websites} onSelect={setSelected} />
          </Suspense>
        </Canvas>
      </div>

      <div className="absolute inset-0 z-20 pointer-events-none flex flex-col justify-between">
        <div className="pt-6 px-4 flex items-center justify-between">
          {onBack && (
            <button
              onClick={onBack}
              className="pointer-events-auto inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-sm text-slate-300 hover:text-white hover:bg-white/10 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to ring
            </button>
          )}
          <div className="pointer-events-auto inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-md text-sm text-indigo-200 ml-auto">
            <span className="w-2 h-2 rounded-full bg-violet-400 animate-pulse" />
            Immersive view
          </div>
        </div>

        <div className="pb-10 px-4 flex flex-col items-center gap-4">
          <p className="text-sm text-slate-400">
            Drag to look around · Click projects on the wall
          </p>
          <div className="pointer-events-auto flex flex-wrap gap-3 justify-center">
            <Link
              href="#websites"
              className="btn-primary text-sm py-2.5 px-5 inline-flex items-center gap-2"
            >
              All projects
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

      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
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
                <button
                  onClick={() => setSelected(null)}
                  className="btn-outline text-xs py-2 px-4"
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
