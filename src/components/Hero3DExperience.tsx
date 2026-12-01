"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles } from "lucide-react";
import { useIsMobile } from "@/hooks/useIsMobile";

// React Three Fiber needs browser/runtime React internals. Do not load its
// renderer during Next.js server prerendering.
const Hero3D = dynamic(
  () => import("./Hero3D").then((module) => module.Hero3D),
  { ssr: false }
);

const Hero3DImmersive = dynamic(
  () => import("./Hero3DImmersive").then((module) => module.Hero3DImmersive),
  { ssr: false }
);

export function Hero3DExperience() {
  const [mode, setMode] = useState<"ring" | "immersive">("ring");
  const isMobile = useIsMobile();

  return (
    <div className="relative">
      <AnimatePresence mode="wait">
        {mode === "ring" ? (
          <motion.div
            key="ring"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{
              opacity: 0,
              scale: 1.04,
              filter: "blur(6px)",
            }}
            transition={{
              duration: 0.65,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <Hero3D />

            {/* Enter immersive CTA */}
            <div className="absolute bottom-32 sm:bottom-36 left-1/2 -translate-x-1/2 z-40 px-4">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => setMode("immersive")}
                className="group inline-flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-indigo-600/90 hover:bg-indigo-500 text-white text-xs sm:text-sm font-medium shadow-lg shadow-indigo-500/30 border border-indigo-400/30 backdrop-blur-sm transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 group-hover:rotate-12 transition-transform" />
                {isMobile ? "Enter space" : "Enter the space"}
              </motion.button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="immersive"
            initial={{
              opacity: 0,
              scale: 0.96,
              filter: "blur(8px)",
            }}
            animate={{
              opacity: 1,
              scale: 1,
              filter: "blur(0px)",
            }}
            exit={{ opacity: 0 }}
            transition={{
              duration: 0.7,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <Hero3DImmersive onBack={() => setMode("ring")} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
