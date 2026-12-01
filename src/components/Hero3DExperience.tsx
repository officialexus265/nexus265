"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Hero3D } from "./Hero3D";
import { Hero3DImmersive } from "./Hero3DImmersive";
import { Sparkles } from "lucide-react";

export function Hero3DExperience() {
  const [mode, setMode] = useState<"ring" | "immersive">("ring");

  return (
    <div className="relative">
      <AnimatePresence mode="wait">
        {mode === "ring" ? (
          <motion.div
            key="ring"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.03 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <Hero3D />

            {/* Enter immersive button */}
            <div className="absolute bottom-36 sm:bottom-40 left-1/2 -translate-x-1/2 z-40 px-4">
              <button
                onClick={() => setMode("immersive")}
                className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-indigo-600/90 hover:bg-indigo-500 text-white text-sm font-medium shadow-lg shadow-indigo-500/30 border border-indigo-400/30 backdrop-blur-sm transition-all hover:scale-105 active:scale-95"
              >
                <Sparkles className="w-4 h-4 group-hover:rotate-12 transition-transform" />
                Enter the space
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="immersive"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <Hero3DImmersive onBack={() => setMode("ring")} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
